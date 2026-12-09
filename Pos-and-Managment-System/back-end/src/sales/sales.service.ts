import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { createHash } from 'node:crypto';
import { Sale } from './entities/sale.entity';
import { SaleLine } from './entities/sale-line.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnLine } from './entities/sale-return-line.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { FIXED_EXCHANGE_RATE } from '../settings/settings.controller';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';
import { businessDateRange } from '../common/business-date-range';
import {
  CreateReturnDto,
  CreateSaleDto,
  UpdateFulfillmentDto,
} from './dto/sales.dto';

const usd = (amount: Decimal) => amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);

function allocateUSD(total: Decimal, weights: Decimal[]): Decimal[] {
  const weightTotal = weights.reduce((sum, weight) => sum.plus(weight), new Decimal(0));
  let cumulativeWeight = new Decimal(0);
  let allocated = new Decimal(0);
  return weights.map((weight) => {
    if (weightTotal.isZero()) return new Decimal(0);
    cumulativeWeight = cumulativeWeight.plus(weight);
    const cumulativeAmount = usd(total.times(cumulativeWeight).div(weightTotal));
    const share = cumulativeAmount.minus(allocated);
    allocated = cumulativeAmount;
    return share;
  });
}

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
    const paymentMethod = dto.payment_method || 'cash';
    const payloadHash = createHash('sha256')
      .update(
        JSON.stringify({
          items: dto.items.map((i) => ({
            product_id: i.product_id,
            quantity: new Decimal(i.quantity).toFixed(4),
            discount: new Decimal(i.discount ?? 0).toFixed(4),
            discountType: i.discountType || 'percent',
          })),
          global_discount: new Decimal(dto.global_discount ?? 0).toFixed(4),
          global_discount_type: dto.global_discount_type || 'percent',
          customer_name: dto.customer_name?.trim() || '',
          customer_phone: dto.customer_phone?.trim() || '',
          order_type: dto.order_type || 'direct',
          pickup_date: dto.pickup_date || null,
          tailoring_note: dto.tailoring_note || null,
          payment_method: paymentMethod,
          khqr_confirmed: Boolean(dto.khqr_confirmed),
          cash_tendered_usd: dto.cash_tendered_usd ?? null,
          cash_tendered_khr: dto.cash_tendered_khr ?? null,
          expected_total_usd: dto.expected_total_usd ?? null,
          exchange_rate: dto.exchange_rate ?? null,
        }),
      )
      .digest('hex');

    const savedSale = await this.dataSource.transaction(async (manager) => {
      if (idempotencyKey) {
        // Keep the retry lookup and the sale write under the same transaction lock.
        await manager.query(
          'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [`${actor.id}:${idempotencyKey}`],
        );
        const existingInTx = await manager.findOne(Sale, {
          where: { cashierId: actor.id, idempotencyKey },
          relations: ['items'],
        });
        if (existingInTx) {
          if (existingInTx.payloadHash && existingInTx.payloadHash !== payloadHash) {
            throw new ConflictException(
              'Idempotency key has already been used with a different checkout payload',
            );
          }
          return existingInTx;
        }
      }

      const exchangeRate = new Decimal(FIXED_EXCHANGE_RATE);
      if (dto.exchange_rate !== undefined && !new Decimal(dto.exchange_rate).eq(exchangeRate)) {
        throw new ConflictException(
          `Exchange rate is permanently fixed at ${FIXED_EXCHANGE_RATE} KHR/USD.`,
        );
      }

      if (idempotencyKey && idempotencyKey.length > 128) {
        throw new BadRequestException('Checkout retry key cannot exceed 128 characters');
      }
      if (paymentMethod === 'khqr' && (!dto.khqr_confirmed || dto.expected_total_usd === undefined)) {
        throw new BadRequestException('KHQR payment requires cashier confirmation of the quoted amount received');
      }

      const uniqueProductIds = Array.from(
        new Set(dto.items.map((i) => i.product_id)),
      ).sort((a, b) => a - b);

      const products = await manager
        .createQueryBuilder(Product, 'p')
        .leftJoinAndSelect('p.color', 'color')
        .setLock('pessimistic_write', undefined, ['p'])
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
          if (discVal.gt(100)) {
            throw new BadRequestException('Percentage line discount cannot exceed 100%');
          }
          lineDisc = lineGross.times(discVal).div(100);
        }
        lineDisc = Decimal.min(lineGross, usd(lineDisc));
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
        if (globalDiscVal.gt(100)) {
          throw new BadRequestException('Percentage order discount cannot exceed 100%');
        }
        globalDiscAmount = afterItemDiscounts.times(globalDiscVal).div(100);
      }
      globalDiscAmount = usd(globalDiscAmount);

      const grandTotal = usd(Decimal.max(0, afterItemDiscounts.minus(globalDiscAmount)));
      const totalKHR = grandTotal.times(exchangeRate).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);

      if (dto.expected_total_usd !== undefined && !grandTotal.eq(dto.expected_total_usd)) {
        throw new ConflictException('The order total changed. Review the updated prices before recording payment.');
      }

      const lineWeights = preparedLines.map(line => line.afterLineDisc);
      const roundedLines = allocateUSD(usd(afterItemDiscounts), lineWeights);
      const lineAllocations = allocateUSD(globalDiscAmount, roundedLines);
      const netLineTotals = roundedLines.map((line, index) => line.minus(lineAllocations[index]));

      // Validate cash tender (omitted currency amounts default to 0; never fabricate tender)
      const tenderedUsd = new Decimal(dto.cash_tendered_usd ?? 0);
      const tenderedKhr = new Decimal(dto.cash_tendered_khr ?? 0);
      let changeUsd = new Decimal(0);
      let changeKhr = new Decimal(0);

      if (paymentMethod === 'cash') {
        if (
          !tenderedUsd.isFinite() ||
          !tenderedKhr.isFinite() ||
          tenderedUsd.isNegative() ||
          tenderedKhr.isNegative()
        ) {
          throw new BadRequestException('Invalid cash tender amount');
        }
        if (grandTotal.gt(0) && tenderedUsd.isZero() && tenderedKhr.isZero()) {
          throw new BadRequestException('Cash tender is required for cash payment');
        }
        const totalTenderedKhr = tenderedUsd.times(exchangeRate).plus(tenderedKhr);
        if (totalTenderedKhr.lessThan(totalKHR)) {
          throw new BadRequestException(
            `Insufficient cash tender: total is $${grandTotal.toFixed(2)} (៛${totalKHR.toFixed(0)}), tendered ៛${totalTenderedKhr.toFixed(0)}`,
          );
        }
        const excessKhr = Decimal.max(0, totalTenderedKhr.minus(totalKHR));
        changeUsd = excessKhr.div(exchangeRate).toDecimalPlaces(
          2,
          Decimal.ROUND_HALF_UP,
        );
        changeKhr = excessKhr.toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      }

      const [{ next_val }] = await manager.query(
        "SELECT nextval('sales_reference_seq') AS next_val",
      );
      const referenceNo = `PK-${String(next_val).padStart(5, '0')}`;

      const orderType = dto.order_type || 'direct';
      const fulfillmentStatus = orderType === 'tailoring' ? 'pending' : 'completed';

      const sale = manager.create(Sale, {
        referenceNo,
        idempotencyKey,
        payloadHash,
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
        const netLineTotal = netLineTotals[i];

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

    return this.mapSale(savedSale, actor);
  }

  async listSales(params: {
    search?: string;
    status?: string;
    from?: string;
    to?: string;
  }, actor?: User) {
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
    const range = businessDateRange(params.from, params.to);
    if (range.start) qb.andWhere('s.createdAt >= :from', { from: range.start });
    if (range.end) qb.andWhere(`s.createdAt ${range.endOperator} :to`, { to: range.end });

    const sales = await qb.getMany();
    return sales.map((s) => this.mapSale(s, actor));
  }

  async getSale(id: number, actor?: User) {
    const sale = await this.saleRepo.findOne({
      where: { id },
      relations: ['items'],
    });
    if (!sale) throw new NotFoundException('Invoice not found');
    return this.mapSale(sale, actor);
  }

  async lookupSale(ref: string, actor?: User) {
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
    return this.mapSale(sale, actor);
  }

  async updateFulfillment(
    id: number,
    dto: UpdateFulfillmentDto,
    actor: User,
  ) {
    await this.dataSource.transaction(async manager => {
      const sale = await manager.findOne(Sale, { where: { id }, loadEagerRelations: false });
      if (!sale) throw new NotFoundException('Invoice not found');
      const rank: Record<string, number> = {
        pending: 1,
        in_progress: 2,
        ready: 3,
        delivered: 4,
        completed: 4,
      };
      if ((rank[dto.fulfillment_status] ?? 0) < (rank[sale.fulfillmentStatus] ?? 0)) {
        throw new BadRequestException(
          `Cannot transition fulfillment status backward from ${sale.fulfillmentStatus} to ${dto.fulfillment_status}`,
        );
      }
      await manager.update(Sale, id, { fulfillmentStatus: dto.fulfillment_status });
      await this.auditService.log({
        actorId: actor.id,
        userName: actor.name,
        actorRole: actor.group?.code || null,
        action: 'FULFILLMENT_UPDATED',
        entityType: 'sale',
        entityId: sale.referenceNo,
        description: `Updated fulfillment for ${sale.referenceNo} to ${dto.fulfillment_status}`,
        metadata: { fulfillment_status: dto.fulfillment_status },
      }, manager);
    });

    return this.getSale(id);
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

  async createReturn(
    saleId: number,
    dto: CreateReturnDto,
    actor: User,
    headerIdemKey?: string,
  ) {
    const idempotencyKey =
      (dto.idempotency_key || headerIdemKey || '').trim() || null;
    if (!idempotencyKey) {
      throw new BadRequestException('Refund operation key (Idempotency-Key) is required');
    }
    if (idempotencyKey.length > 128) {
      throw new BadRequestException('Refund operation key cannot exceed 128 characters');
    }
    const sortedItems = [...dto.items].sort((a, b) => a.sale_line_id - b.sale_line_id);
    const payloadHash = createHash('sha256')
      .update(
        JSON.stringify({
          saleId,
          items: sortedItems.map((i) => ({
            sale_line_id: i.sale_line_id,
            quantity: new Decimal(i.quantity).toFixed(4),
          })),
          reason: dto.reason?.trim() || '',
        }),
      )
      .digest('hex');

    const result = await this.dataSource.transaction(async (manager) => {
      if (idempotencyKey) {
        await manager.query(
          'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
          [`return:${saleId}:${idempotencyKey}`],
        );
      }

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

      if (idempotencyKey) {
        const existingReturn = await manager.findOne(SaleReturn, {
          where: { saleId, idempotencyKey },
        });
        if (existingReturn) {
          if (existingReturn.payloadHash && existingReturn.payloadHash !== payloadHash) {
            throw new ConflictException(
              'Refund operation key has already been used with a different payload',
            );
          }
          return {
            sale: this.mapSale(sale, actor),
            return_id: existingReturn.id,
            total_refund: Number(new Decimal(existingReturn.totalRefund).toFixed(2)),
          };
        }
      }

      const lineMap = new Map(sale.items.map((l) => [l.id, l]));
      const amountPaid = new Decimal(sale.amountPaid);
      const invoiceRemaining = Decimal.max(0, amountPaid.minus(sale.returnedTotal));
      const budgets = this.refundBudgets(sale);
      let totalRefund = new Decimal(0);
      const returnLines: Array<{
        saleLine: SaleLine;
        qty: Decimal;
        refundAmount: Decimal;
      }> = [];

      for (const reqItem of [...dto.items].sort((a, b) => a.sale_line_id - b.sale_line_id)) {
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

        const alreadyRefunded = new Decimal(line.refundedAmount);
        const cumulativeRefund = usd(budgets.get(line.id)!.times(alreadyReturned.plus(reqQty)).div(origQty));
        const refundAmount = Decimal.min(
          Decimal.max(0, cumulativeRefund.minus(alreadyRefunded)),
          invoiceRemaining.minus(totalRefund),
        );

        totalRefund = totalRefund.plus(refundAmount);
        returnLines.push({ saleLine: line, qty: reqQty, refundAmount });
      }

      const restockIds = [...new Set(returnLines
        .filter(({ saleLine }) => !saleLine.isService)
        .map(({ saleLine }) => saleLine.productId))];
      const restockProducts = restockIds.length
        ? await manager.createQueryBuilder(Product, 'p')
          .where('p.id IN (:...ids)', { ids: restockIds })
          .orderBy('p.id', 'ASC')
          .setLock('pessimistic_write')
          .getMany()
        : [];
      const restockById = new Map(restockProducts.map(product => [product.id, product]));

      const saleReturn = await manager.save(
        SaleReturn,
        manager.create(SaleReturn, {
          saleId: sale.id,
          referenceNo: sale.referenceNo,
          totalRefund: totalRefund.toFixed(4),
          reason: dto.reason?.trim() || 'Customer return',
          actorId: actor.id,
          actorName: actor.name,
          idempotencyKey,
          payloadHash,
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
          const product = restockById.get(rl.saleLine.productId);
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
      const allReturned = sale.items.every((l) =>
        new Decimal(l.returnedQuantity).equals(new Decimal(l.quantity)),
      );

      sale.returnedTotal = newReturnedTotal.toFixed(4);
      sale.paymentStatus =
        allReturned || (amountPaid.gt(0) && newReturnedTotal.greaterThanOrEqualTo(amountPaid))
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
        sale: this.mapSale(sale, actor),
        return_id: saleReturn.id,
        total_refund: Number(totalRefund.toFixed(2)),
      };
    });

    return result;
  }

  private refundBudgets(sale: Sale) {
    const lines = [...(sale.items || [])].sort((left, right) => left.id - right.id);
    const snapshotTotals = lines.map(line => Decimal.max(0, line.netLineTotal));
    // Repair legacy rounding for refunds while preserving the original invoice snapshot.
    const weights = snapshotTotals.some(total => total.gt(0))
      ? snapshotTotals
      : lines.map(line => new Decimal(line.price).times(line.quantity));
    const refundableAmounts = allocateUSD(usd(Decimal.max(0, sale.amountPaid)), weights);
    return new Map(lines.map((line, index) => [line.id, refundableAmounts[index]]));
  }

  private mapSale(s: Sale, actor?: User) {
    const hideCost = actor?.group?.code === 'CASHIER';
    const total = Number(s.total);
    const returnedTotal = Number(s.returnedTotal);
    const budgets = this.refundBudgets(s);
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
      items: (s.items || []).map((l) => {
        const line: Record<string, any> = {
          id: l.id,
          saleLineId: l.id,
          product_id: l.productId,
          product_code: l.productCode,
          name: l.name,
          unit: l.unit,
          price: Number(l.price),
          quantity: Number(l.quantity),
        discount: Number(l.discount),
        discountType: l.discountType,
        line_discount_amount: Number(l.lineDiscountAmount),
        order_discount_allocated: Number(l.orderDiscountAllocated),
        net_line_total: Number(l.netLineTotal),
        refundable_line_total: budgets.get(l.id)?.toNumber() ?? 0,
        returned_quantity: Number(l.returnedQuantity),
        refunded_amount: Number(l.refundedAmount),
          colorName: l.colorName,
          colorCode: l.colorCode,
          is_service: l.isService ? 1 : 0,
        };
        if (!hideCost) {
          line.cost = Number(l.cost);
        }
        return line;
      }),
    };
  }
}
