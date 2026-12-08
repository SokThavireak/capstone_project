import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { Sale } from './entities/sale.entity';
import { SaleLine } from './entities/sale-line.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnLine } from './entities/sale-return-line.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';
import {
  CreateReturnDto,
  CreateSaleDto,
  UpdateFulfillmentDto,
} from './dto/sales.dto';

@Injectable()
export class SalesService {
  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectRepository(SaleReturn)
    private readonly returnRepo: Repository<SaleReturn>,
    private readonly auditService: AuditService,
  ) {}

  async createSale(dto: CreateSaleDto, actor: User, headerIdemKey?: string) {
    const idempotencyKey = (dto.idempotency_key || headerIdemKey || '').trim() || null;

    if (idempotencyKey) {
      const existing = await this.saleRepo.findOne({
        where: { idempotencyKey },
        relations: ['items'],
      });
      if (existing) {
        return this.mapSale(existing);
      }
    }

    const paymentMethod = dto.payment_method || 'cash';
    if (paymentMethod === 'khqr' && !dto.khqr_confirmed) {
      throw new BadRequestException(
        'KHQR payment requires explicit cashier confirmation that payment was received',
      );
    }

    const exchangeRate = new Decimal(dto.exchange_rate ?? 4050);

    const savedSale = await this.dataSource.transaction(async (manager) => {
      if (idempotencyKey) {
        const existingInTx = await manager.findOne(Sale, {
          where: { idempotencyKey },
          relations: ['items'],
        });
        if (existingInTx) return existingInTx;
      }

      const uniqueProductIds = Array.from(
        new Set(dto.items.map((i) => i.product_id)),
      ).sort((a, b) => a - b);

      const products = await manager
        .createQueryBuilder(Product, 'p')
        .setLock('pessimistic_write')
        .where('p.id IN (:...ids)', { ids: uniqueProductIds })
        .orderBy('p.id', 'ASC')
        .getMany();

      const productMap = new Map(products.map((p) => [p.id, p]));

      // Aggregate requested quantity per product for stock validation
      const requestedQtyByProduct = new Map<number, Decimal>();
      for (const item of dto.items) {
        const p = productMap.get(item.product_id);
        if (!p || !p.isActive) {
          throw new BadRequestException(`Product #${item.product_id} not found or inactive`);
        }
        const prev = requestedQtyByProduct.get(p.id) || new Decimal(0);
        requestedQtyByProduct.set(p.id, prev.plus(item.quantity));
      }

      for (const [productId, reqQty] of requestedQtyByProduct.entries()) {
        const p = productMap.get(productId)!;
        if (!p.isService) {
          const available = new Decimal(p.stock);
          if (available.lessThan(reqQty)) {
            throw new ConflictException(
              `Insufficient stock for ${p.name} (${p.code}): available ${available.toFixed(2)} ${p.unit}, requested ${reqQty.toFixed(2)} ${p.unit}`,
            );
          }
        }
      }

      // Line calculations
      let subtotal = new Decimal(0);
      let itemDiscountsTotal = new Decimal(0);

      const preparedLines = dto.items.map((item) => {
        const p = productMap.get(item.product_id)!;
        const price = new Decimal(p.price);
        const qty = new Decimal(item.quantity);
        const lineGross = price.times(qty);
        const discVal = new Decimal(item.discount ?? 0);
        const discType = item.discountType || 'percent';

        let lineDisc = new Decimal(0);
        if (discType === 'fixed') {
          lineDisc = Decimal.min(discVal, lineGross);
        } else {
          lineDisc = lineGross.times(discVal).div(100);
        }
        lineDisc = lineDisc.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        const afterLineDisc = lineGross.minus(lineDisc);

        subtotal = subtotal.plus(lineGross);
        itemDiscountsTotal = itemDiscountsTotal.plus(lineDisc);

        return {
          product: p,
          qty,
          price,
          discVal,
          discType,
          lineDisc,
          afterLineDisc,
        };
      });

      const afterItemDiscounts = subtotal.minus(itemDiscountsTotal);
      const globalDiscVal = new Decimal(dto.global_discount ?? 0);
      const globalDiscType = dto.global_discount_type || 'percent';

      let globalDiscAmount = new Decimal(0);
      if (globalDiscType === 'fixed') {
        globalDiscAmount = Decimal.min(globalDiscVal, afterItemDiscounts);
      } else {
        globalDiscAmount = afterItemDiscounts.times(globalDiscVal).div(100);
      }
      globalDiscAmount = globalDiscAmount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

      const grandTotal = Decimal.max(0, afterItemDiscounts.minus(globalDiscAmount))
        .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
      const totalKHR = grandTotal.times(exchangeRate).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);

      // Allocate order discount proportionally across lines
      let allocatedSum = new Decimal(0);
      const lineAllocations = preparedLines.map((line, idx) => {
        if (idx === preparedLines.length - 1) {
          return globalDiscAmount.minus(allocatedSum);
        }
        const share = afterItemDiscounts.gt(0)
          ? globalDiscAmount.times(line.afterLineDisc).div(afterItemDiscounts)
          : new Decimal(0);
        const rounded = share.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        allocatedSum = allocatedSum.plus(rounded);
        return rounded;
      });

      // Validate cash tender
      const tenderedUsd = new Decimal(dto.cash_tendered_usd ?? (paymentMethod === 'cash' ? grandTotal : 0));
      const tenderedKhr = new Decimal(dto.cash_tendered_khr ?? 0);
      let changeUsd = new Decimal(0);
      let changeKhr = new Decimal(0);

      if (paymentMethod === 'cash') {
        const totalTenderedUsd = tenderedUsd.plus(tenderedKhr.div(exchangeRate));
        if (totalTenderedUsd.plus('0.005').lessThan(grandTotal)) {
          throw new BadRequestException(
            `Insufficient cash tender: total is $${grandTotal.toFixed(2)}, tendered $${totalTenderedUsd.toFixed(2)}`,
          );
        }
        changeUsd = Decimal.max(0, totalTenderedUsd.minus(grandTotal)).toDecimalPlaces(
          2,
          Decimal.ROUND_HALF_UP,
        );
        changeKhr = changeUsd.times(exchangeRate).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      }

      // Generate unique PK- reference
      const countRes = await manager
        .createQueryBuilder(Sale, 's')
        .select('COALESCE(MAX(s.id), 0)', 'maxId')
        .getRawOne();
      const nextNum = Number(countRes?.maxId || 0) + 1;
      const referenceNo = `PK-${String(nextNum).padStart(5, '0')}`;

      const orderType = dto.order_type || 'direct';
      const fulfillmentStatus = orderType === 'tailoring' ? 'pending' : 'completed';

      const sale = manager.create(Sale, {
        referenceNo,
        idempotencyKey,
        orderType,
        pickupDate: dto.pickup_date || null,
        tailoringNote: dto.tailoring_note || null,
        subtotal: subtotal.toFixed(4),
        itemDiscounts: itemDiscountsTotal.toFixed(4),
        globalDiscount: globalDiscVal.toFixed(4),
        globalDiscountType: globalDiscType,
        total: grandTotal.toFixed(4),
        exchangeRate: exchangeRate.toFixed(4),
        totalKHR: totalKHR.toFixed(0),
        cashTenderedUsd: tenderedUsd.toFixed(4),
        cashTenderedKhr: tenderedKhr.toFixed(2),
        changeUsd: changeUsd.toFixed(4),
        changeKhr: changeKhr.toFixed(2),
        amountPaid: grandTotal.toFixed(4),
        returnedTotal: '0.0000',
        saleStatus: 'completed',
        fulfillmentStatus,
        paymentStatus: 'paid',
        paymentMethod,
        khqrConfirmed: paymentMethod === 'khqr' ? Boolean(dto.khqr_confirmed) : false,
        customerName: dto.customer_name?.trim() || 'Walk-in Customer',
        customerPhone: dto.customer_phone?.trim() || '',
        cashierId: actor.id,
        cashierName: actor.name,
      });

      const persistedSale = await manager.save(Sale, sale);

      const saleLines: SaleLine[] = [];
      for (let i = 0; i < preparedLines.length; i++) {
        const l = preparedLines[i];
        const orderAlloc = lineAllocations[i];
        const netLineTotal = l.afterLineDisc.minus(orderAlloc).toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

        const sl = manager.create(SaleLine, {
          saleId: persistedSale.id,
          productId: l.product.id,
          productCode: l.product.code,
          name: l.product.name,
          unit: l.product.unit,
          cost: l.product.cost,
          price: l.price.toFixed(4),
          quantity: l.qty.toFixed(4),
          discount: l.discVal.toFixed(4),
          discountType: l.discType,
          lineDiscountAmount: l.lineDisc.toFixed(4),
          orderDiscountAllocated: orderAlloc.toFixed(4),
          netLineTotal: netLineTotal.toFixed(4),
          returnedQuantity: '0.0000',
          refundedAmount: '0.0000',
          colorName: l.product.color?.name || 'Standard',
          colorCode: l.product.color?.code || '#2C282C',
          isService: l.product.isService,
        });
        saleLines.push(await manager.save(SaleLine, sl));

        if (!l.product.isService) {
          const newStock = new Decimal(l.product.stock).minus(l.qty);
          l.product.stock = newStock.toFixed(4);
          await manager.save(Product, l.product);

          await manager.save(
            StockMovement,
            manager.create(StockMovement, {
              referenceNo,
              productId: l.product.id,
              unit: l.product.unit,
              quantity: l.qty.negated().toFixed(4),
              movementType: 'sale',
              reason: `Sale ${referenceNo}`,
              actorId: actor.id,
              actorName: actor.name,
            }),
          );
        }
      }

      persistedSale.items = saleLines;

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          action: 'SALE_COMPLETED',
          description: `Completed POS order ${referenceNo} ($${grandTotal.toFixed(2)} via ${paymentMethod.toUpperCase()})`,
          metadata: { saleId: persistedSale.id, referenceNo },
        },
        manager,
      );

      return persistedSale;
    });

    return this.mapSale(savedSale);
  }

  async listSales(params: {
    search?: string;
    status?: string;
    from?: string;
    to?: string;
  }) {
    const qb = this.saleRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.items', 'items')
      .orderBy('s.createdAt', 'DESC');

    if (params.search) {
      const q = `%${params.search.trim().toLowerCase()}%`;
      qb.andWhere(
        '(LOWER(s.referenceNo) LIKE :q OR LOWER(s.customerName) LIKE :q OR LOWER(s.customerPhone) LIKE :q)',
        { q },
      );
    }
    if (params.status) {
      qb.andWhere('s.saleStatus = :status', { status: params.status });
    }
    if (params.from) {
      qb.andWhere('s.createdAt >= :from', { from: new Date(params.from) });
    }
    if (params.to) {
      const toDate = new Date(params.to);
      if (params.to.length === 10) toDate.setUTCHours(23, 59, 59, 999);
      qb.andWhere('s.createdAt <= :to', { to: toDate });
    }

    const sales = await qb.getMany();
    return sales.map((s) => this.mapSale(s));
  }

  async getSale(id: number) {
    const sale = await this.saleRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!sale) throw new NotFoundException('Invoice not found');
    return this.mapSale(sale);
  }

  async lookupSale(ref: string) {
    const trimmed = ref.trim();
    const isNumeric = /^\d+$/.test(trimmed);
    const sale = await this.saleRepo.findOne({
      where: isNumeric
        ? [{ id: Number(trimmed) }, { referenceNo: trimmed }]
        : [{ referenceNo: trimmed }],
      relations: ['items'],
    });
    if (!sale) {
      throw new NotFoundException(`Invoice ${trimmed} not found`);
    }
    return this.mapSale(sale);
  }

  async updateFulfillment(
    id: number,
    dto: UpdateFulfillmentDto,
    actor: User,
  ) {
    const sale = await this.saleRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!sale) throw new NotFoundException('Invoice not found');

    sale.fulfillmentStatus = dto.fulfillment_status;
    await this.saleRepo.save(sale);

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      actorRole: actor.group?.code || null,
      action: 'FULFILLMENT_UPDATED',
      entityType: 'sale',
      entityId: sale.referenceNo,
      description: `Updated fulfillment for ${sale.referenceNo} to ${dto.fulfillment_status}`,
      metadata: { fulfillment_status: dto.fulfillment_status },
    });

    return this.mapSale(sale);
  }

  async recordPrintRequest(id: number, actor: User) {
    const sale = await this.saleRepo.findOne({ where: { id } });
    if (!sale) throw new NotFoundException('Invoice not found');

    await this.auditService.log({
      actorId: actor.id,
      userName: actor.name,
      actorRole: actor.group?.code || null,
      action: 'INVOICE_PRINT_REQUESTED',
      entityType: 'sale',
      entityId: sale.referenceNo,
      description: `Print flow opened for invoice ${sale.referenceNo}`,
      metadata: { sale_id: sale.id, reference_no: sale.referenceNo },
    });

    return { recorded: true, reference_no: sale.referenceNo };
  }

  async createReturn(saleId: number, dto: CreateReturnDto, actor: User) {
    const result = await this.dataSource.transaction(async (manager) => {
      const sale = await manager
        .createQueryBuilder(Sale, 's')
        .setLock('pessimistic_write')
        .where('s.id = :id', { id: saleId })
        .getOne();
      if (!sale) throw new NotFoundException('Invoice not found');

      sale.items = await manager
        .createQueryBuilder(SaleLine, 'sl')
        .setLock('pessimistic_write')
        .where('sl.saleId = :saleId', { saleId })
        .orderBy('sl.id', 'ASC')
        .getMany();

      const lineMap = new Map(sale.items.map((l) => [l.id, l]));
      let totalRefund = new Decimal(0);
      const returnLines: Array<{
        saleLine: SaleLine;
        qty: Decimal;
        refundAmount: Decimal;
      }> = [];

      for (const reqItem of dto.items) {
        const line = lineMap.get(reqItem.sale_line_id);
        if (!line) {
          throw new BadRequestException(
            `Sale line #${reqItem.sale_line_id} does not belong to invoice ${sale.referenceNo}`,
          );
        }

        const reqQty = new Decimal(reqItem.quantity);
        const alreadyReturned = new Decimal(line.returnedQuantity);
        const origQty = new Decimal(line.quantity);
        const remainingQty = origQty.minus(alreadyReturned);

        if (reqQty.greaterThan(remainingQty)) {
          throw new BadRequestException(
            `Cannot return ${reqQty.toFixed(2)} of ${line.name}; only ${remainingQty.toFixed(2)} remaining`,
          );
        }

        const netLineTotal = new Decimal(line.netLineTotal);
        const alreadyRefunded = new Decimal(line.refundedAmount);
        const isFinalReturnForLine = alreadyReturned.plus(reqQty).equals(origQty);

        let refundAmount: Decimal;
        if (isFinalReturnForLine) {
          refundAmount = netLineTotal.minus(alreadyRefunded);
        } else {
          refundAmount = netLineTotal
            .times(reqQty)
            .div(origQty)
            .toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
        }

        totalRefund = totalRefund.plus(refundAmount);
        returnLines.push({ saleLine: line, qty: reqQty, refundAmount });
      }

      const saleReturn = await manager.save(
        SaleReturn,
        manager.create(SaleReturn, {
          saleId: sale.id,
          referenceNo: sale.referenceNo,
          totalRefund: totalRefund.toFixed(4),
          reason: dto.reason?.trim() || 'Customer return',
          actorId: actor.id,
          actorName: actor.name,
        }),
      );

      for (const rl of returnLines) {
        await manager.save(
          SaleReturnLine,
          manager.create(SaleReturnLine, {
            saleReturnId: saleReturn.id,
            saleLineId: rl.saleLine.id,
            productId: rl.saleLine.productId,
            quantity: rl.qty.toFixed(4),
            refundAmount: rl.refundAmount.toFixed(4),
          }),
        );

        rl.saleLine.returnedQuantity = new Decimal(rl.saleLine.returnedQuantity)
          .plus(rl.qty)
          .toFixed(4);
        rl.saleLine.refundedAmount = new Decimal(rl.saleLine.refundedAmount)
          .plus(rl.refundAmount)
          .toFixed(4);
        await manager.save(SaleLine, rl.saleLine);

        if (!rl.saleLine.isService) {
          const product = await manager.findOne(Product, {
            where: { id: rl.saleLine.productId },
            loadEagerRelations: false,
            lock: { mode: 'pessimistic_write' },
          });
          if (product) {
            product.stock = new Decimal(product.stock).plus(rl.qty).toFixed(4);
            await manager.save(Product, product);

            await manager.save(
              StockMovement,
              manager.create(StockMovement, {
                referenceNo: `RET-${sale.referenceNo}`,
                productId: product.id,
                unit: product.unit,
                quantity: rl.qty.toFixed(4),
                movementType: 'return',
                reason: `Return on ${sale.referenceNo}: ${dto.reason || 'Customer return'}`,
                actorId: actor.id,
                actorName: actor.name,
              }),
            );
          }
        }
      }

      const newReturnedTotal = new Decimal(sale.returnedTotal).plus(totalRefund);
      const amountPaid = new Decimal(sale.amountPaid);
      const allReturned = sale.items.every((l) =>
        new Decimal(l.returnedQuantity).equals(new Decimal(l.quantity)),
      );

      sale.returnedTotal = newReturnedTotal.toFixed(4);
      sale.paymentStatus =
        allReturned || newReturnedTotal.greaterThanOrEqualTo(amountPaid)
          ? 'refunded'
          : 'partial_refund';
      sale.saleStatus = allReturned ? 'returned' : 'partial_return';
      await manager.save(Sale, sale);

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          action: 'SALE_RETURN',
          description: `Processed return on ${sale.referenceNo} ($${totalRefund.toFixed(2)})`,
          metadata: { saleId: sale.id, returnId: saleReturn.id },
        },
        manager,
      );

      return {
        sale: this.mapSale(sale),
        return_id: saleReturn.id,
        total_refund: Number(totalRefund.toFixed(2)),
      };
    });

    return result;
  }

  private mapSale(s: Sale) {
    const total = Number(s.total);
    const returnedTotal = Number(s.returnedTotal);
    return {
      id: s.id,
      reference_no: s.referenceNo,
      idempotency_key: s.idempotencyKey,
      order_type: s.orderType,
      pickup_date: s.pickupDate,
      tailoring_note: s.tailoringNote,
      date: s.createdAt.toISOString().split('T')[0],
      createdAt: s.createdAt.toISOString(),
      subtotal: Number(s.subtotal),
      itemDiscounts: Number(s.itemDiscounts),
      globalDiscount: Number(s.globalDiscount),
      globalDiscountType: s.globalDiscountType,
      total,
      grand_total: total,
      exchange_rate: Number(s.exchangeRate),
      totalKHR: Number(s.totalKHR),
      cash_tendered_usd: Number(s.cashTenderedUsd),
      cash_tendered_khr: Number(s.cashTenderedKhr),
      change_usd: Number(s.changeUsd),
      change_khr: Number(s.changeKhr),
      amount_paid: Number(s.amountPaid),
      returned_total: returnedTotal,
      net_total: Number(new Decimal(total).minus(returnedTotal).toFixed(2)),
      sale_status: s.saleStatus,
      fulfillment_status: s.fulfillmentStatus,
      payment_status: s.paymentStatus,
      payment_method: s.paymentMethod,
      khqr_confirmed: s.khqrConfirmed,
      customer_name: s.customerName,
      customer_phone: s.customerPhone,
      created_by: s.cashierName,
      items: (s.items || []).map((l) => ({
        id: l.id,
        saleLineId: l.id,
        product_id: l.productId,
        product_code: l.productCode,
        name: l.name,
        unit: l.unit,
        cost: Number(l.cost),
        price: Number(l.price),
        quantity: Number(l.quantity),
        discount: Number(l.discount),
        discountType: l.discountType,
        line_discount_amount: Number(l.lineDiscountAmount),
        order_discount_allocated: Number(l.orderDiscountAllocated),
        net_line_total: Number(l.netLineTotal),
        returned_quantity: Number(l.returnedQuantity),
        refunded_amount: Number(l.refundedAmount),
        colorName: l.colorName,
        colorCode: l.colorCode,
        is_service: l.isService ? 1 : 0,
      })),
    };
  }
}
