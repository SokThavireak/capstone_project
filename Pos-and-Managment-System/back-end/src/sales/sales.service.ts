import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { createHash } from 'node:crypto';
import { Sale } from './entities/sale.entity';
import { SaleLine } from './entities/sale-line.entity';
import { SaleReturn } from './entities/sale-return.entity';
import { SaleReturnLine } from './entities/sale-return-line.entity';
import { RefundRequest } from './entities/refund-request.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { FIXED_EXCHANGE_RATE } from '../settings/settings.controller';
import { FX_RATE, roundUSD, roundKHR } from '../common/currency-policy';
import { User } from '../users/entities/user.entity';
import { AuditService } from '../audit/audit.service';
import { businessDateRange } from '../common/business-date-range';
import {
  CreateExchangeDto,
  CreateReturnDto,
  CreateSaleDto,
  RejectRefundDto,
  UpdateFulfillmentDto,
} from './dto/sales.dto';

const usd = (amount: Decimal) => roundUSD(amount);
const changeRoundUSD = (amount: Decimal) =>
  amount.toDecimalPlaces(2, Decimal.ROUND_HALF_UP);
const khr100 = (amount: Decimal) =>
  amount.div(100).toDecimalPlaces(0, Decimal.ROUND_HALF_UP).times(100);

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
    @InjectRepository(RefundRequest)
    private readonly refundReqRepo: Repository<RefundRequest>,
    private readonly auditService: AuditService,
  ) {}

  private assertCanAccessSale(sale: Sale, actor?: User) {
    if (actor?.group?.code === 'CASHIER' && sale.cashierId !== actor.id) {
      throw new ForbiddenException('Cashiers can only access their own sales');
    }
  }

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
          change_currency: dto.change_currency || 'USD',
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
      const rawTotalKhr = grandTotal.times(exchangeRate);
      const totalKHR = khr100(rawTotalKhr);
      const khrRoundingAdjustment = totalKHR.minus(rawTotalKhr);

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
      const changeCurrency = dto.change_currency || 'USD';
      let settlementCurrency: 'USD' | 'KHR' = paymentMethod === 'cash' && tenderedKhr.gt(0) ? 'KHR' : 'USD';
      let payableAmount = settlementCurrency === 'KHR' ? totalKHR : grandTotal;
      let settlementRoundingAdjustment = new Decimal(0);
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
        if (!tenderedKhr.mod(100).isZero()) {
          throw new BadRequestException('KHR cash tender must be a whole multiple of 100 riel');
        }
        if (grandTotal.gt(0) && tenderedUsd.isZero() && tenderedKhr.isZero()) {
          throw new BadRequestException('Cash tender is required for cash payment');
        }
        if (tenderedKhr.isZero()) {
          settlementCurrency = 'USD';
          payableAmount = grandTotal;
          if (tenderedUsd.lessThan(grandTotal)) {
            throw new BadRequestException(
              `Insufficient cash tender: total is $${grandTotal.toFixed(2)}, tendered $${tenderedUsd.toFixed(2)}`,
            );
          }
          const excessUsd = Decimal.max(0, tenderedUsd.minus(grandTotal));
          if (excessUsd.gt(0)) {
            if (changeCurrency === 'USD') {
              changeUsd = changeRoundUSD(excessUsd);
              changeKhr = new Decimal(0);
              settlementRoundingAdjustment = changeUsd.minus(excessUsd);
            } else {
              changeUsd = new Decimal(0);
              const rawChangeKhr = excessUsd.times(FX_RATE);
              changeKhr = roundKHR(rawChangeKhr);
              settlementRoundingAdjustment = changeKhr.minus(rawChangeKhr);
            }
          }
        } else {
          if (grandTotal.gt(0) && totalKHR.isZero()) {
            throw new BadRequestException(
              'Positive-value invoices below 50 KHR must be settled in USD',
            );
          }
          settlementCurrency = 'KHR';
          payableAmount = totalKHR;
          const totalTenderedKhr = tenderedUsd.times(FX_RATE).plus(tenderedKhr);
          if (totalTenderedKhr.lessThan(totalKHR)) {
            throw new BadRequestException(
              `Insufficient cash tender: total is $${grandTotal.toFixed(2)} (៛${totalKHR.toFixed(0)}), tendered ៛${totalTenderedKhr.toFixed(0)}`,
            );
          }
          const excessKhr = Decimal.max(0, totalTenderedKhr.minus(totalKHR));
          if (excessKhr.gt(0)) {
            if (changeCurrency === 'USD') {
              const rawChangeUsd = excessKhr.div(FX_RATE);
              changeUsd = changeRoundUSD(rawChangeUsd);
              changeKhr = new Decimal(0);
              settlementRoundingAdjustment = changeUsd.minus(rawChangeUsd);
            } else {
              changeUsd = new Decimal(0);
              changeKhr = roundKHR(excessKhr);
              settlementRoundingAdjustment = changeKhr.minus(excessKhr);
            }
          }
        }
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
        rawTotalKhr: rawTotalKhr.toFixed(2),
        khrRoundingAdjustment: khrRoundingAdjustment.toFixed(2),
        cashTenderedUsd: tenderedUsd.toFixed(4),
        cashTenderedKhr: tenderedKhr.toFixed(2),
        changeUsd: changeUsd.toFixed(4),
        changeKhr: changeKhr.toFixed(2),
        changeCurrency,
        settlementCurrency,
        payableAmount: payableAmount.toFixed(2),
        settlementRoundingAdjustment: settlementRoundingAdjustment.toFixed(4),
        amountPaid: grandTotal.toFixed(4),
        transferredPaymentUsd: '0.0000',
        additionalPaymentUsd: grandTotal.toFixed(4),
        returnedTotal: '0.0000',
        saleStatus: 'completed',
        invoiceStatus: 'NEW',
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
    if (actor?.group?.code === 'CASHIER') {
      qb.andWhere('s.cashierId = :cashierId', { cashierId: actor.id });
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
    this.assertCanAccessSale(sale, actor);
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
    this.assertCanAccessSale(sale, actor);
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
      this.assertCanAccessSale(sale, actor);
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

    return this.getSale(id, actor);
  }

  async recordPrintRequest(id: number, actor: User) {
    const sale = await this.saleRepo.findOne({ where: { id } });
    if (!sale) throw new NotFoundException('Invoice not found');
    this.assertCanAccessSale(sale, actor);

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

  async createExchange(
    originalSaleId: number,
    dto: CreateExchangeDto,
    actor: User,
    headerIdemKey?: string,
  ) {
    const idempotencyKey = (dto.idempotency_key || headerIdemKey || '').trim() || null;
    if (!idempotencyKey) {
      throw new BadRequestException('Exchange operation key (Idempotency-Key) is required');
    }
    if (idempotencyKey.length > 128) {
      throw new BadRequestException('Exchange operation key cannot exceed 128 characters');
    }

    const paymentMethod = dto.payment_method || 'cash';
    const payloadHash = createHash('sha256')
      .update(
        JSON.stringify({
          originalSaleId,
          items: dto.items.map((i) => ({
            product_id: i.product_id,
            quantity: new Decimal(i.quantity).toFixed(4),
            discount: new Decimal(i.discount ?? 0).toFixed(4),
            discountType: i.discountType || 'percent',
          })),
          global_discount: new Decimal(dto.global_discount ?? 0).toFixed(4),
          global_discount_type: dto.global_discount_type || 'percent',
          reason: dto.reason?.trim() || '',
          payment_method: paymentMethod,
          khqr_confirmed: Boolean(dto.khqr_confirmed),
          cash_tendered_usd: dto.cash_tendered_usd ?? null,
          cash_tendered_khr: dto.cash_tendered_khr ?? null,
          change_currency: dto.change_currency || 'USD',
          expected_additional_usd: dto.expected_additional_usd ?? null,
          exchange_rate: dto.exchange_rate ?? null,
        }),
      )
      .digest('hex');

    const result = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`exchange:${actor.id}:${idempotencyKey}`],
      );

      const existingReplacement = await manager.findOne(Sale, {
        where: { cashierId: actor.id, idempotencyKey },
        relations: ['items'],
      });
      if (existingReplacement) {
        if (existingReplacement.payloadHash && existingReplacement.payloadHash !== payloadHash) {
          throw new ConflictException(
            'Exchange operation key has already been used with a different payload',
          );
        }
        const origSale = existingReplacement.replacesSaleId
          ? await manager.findOne(Sale, {
              where: { id: existingReplacement.replacesSaleId },
              relations: ['items'],
            })
          : null;
        return {
          original_sale: origSale ? this.mapSale(origSale, actor) : null,
          replacement_sale: this.mapSale(existingReplacement, actor),
          transferred_payment_usd: Number(new Decimal(existingReplacement.transferredPaymentUsd || 0).toFixed(2)),
          additional_payment_usd: Number(new Decimal(existingReplacement.additionalPaymentUsd || 0).toFixed(2)),
          cash_refund: 0,
        };
      }

      const exchangeRate = new Decimal(FIXED_EXCHANGE_RATE);
      if (dto.exchange_rate !== undefined && !new Decimal(dto.exchange_rate).eq(exchangeRate)) {
        throw new ConflictException(
          `Exchange rate is permanently fixed at ${FIXED_EXCHANGE_RATE} KHR/USD.`,
        );
      }

      const originalSale = await manager
        .createQueryBuilder(Sale, 's')
        .setLock('pessimistic_write')
        .where('s.id = :id', { id: originalSaleId })
        .getOne();
      if (!originalSale) {
        throw new NotFoundException('Original invoice not found');
      }
      this.assertCanAccessSale(originalSale, actor);

      originalSale.items = await manager
        .createQueryBuilder(SaleLine, 'sl')
        .setLock('pessimistic_write')
        .where('sl.saleId = :saleId', { saleId: originalSale.id })
        .orderBy('sl.id', 'ASC')
        .getMany();

      if (originalSale.invoiceStatus === 'RETURN' || originalSale.replacedBySaleId !== null) {
        throw new ConflictException(
          `Invoice ${originalSale.referenceNo} has already been returned/exchanged`,
        );
      }
      if (new Decimal(originalSale.returnedTotal || 0).gt(0)) {
        throw new ConflictException(
          `Invoice ${originalSale.referenceNo} has historical refund records and cannot be exchanged`,
        );
      }

      const allProductIds = Array.from(
        new Set([
          ...originalSale.items.map((l) => l.productId),
          ...dto.items.map((i) => i.product_id),
        ]),
      ).sort((a, b) => a - b);

      const products = allProductIds.length
        ? await manager
            .createQueryBuilder(Product, 'p')
            .leftJoinAndSelect('p.color', 'color')
            .setLock('pessimistic_write', undefined, ['p'])
            .where('p.id IN (:...ids)', { ids: allProductIds })
            .orderBy('p.id', 'ASC')
            .getMany()
        : [];
      const productMap = new Map(products.map((p) => [p.id, p]));

      const restoredQtyByProduct = new Map<number, Decimal>();
      for (const origLine of originalSale.items) {
        if (!origLine.isService) {
          const prev = restoredQtyByProduct.get(origLine.productId) || new Decimal(0);
          restoredQtyByProduct.set(origLine.productId, prev.plus(origLine.quantity));
        }
      }

      const requestedQtyByProduct = new Map<number, Decimal>();
      for (const item of dto.items) {
        const p = productMap.get(item.product_id);
        if (!p || !p.isActive) {
          throw new BadRequestException(`Product #${item.product_id} not found or inactive`);
        }
        if (!p.isService) {
          const prev = requestedQtyByProduct.get(p.id) || new Decimal(0);
          requestedQtyByProduct.set(p.id, prev.plus(item.quantity));
        }
      }

      for (const [productId, reqQty] of requestedQtyByProduct.entries()) {
        const p = productMap.get(productId)!;
        const restoredQty = restoredQtyByProduct.get(productId) || new Decimal(0);
        const availableAfterRestore = new Decimal(p.stock).plus(restoredQty);
        if (availableAfterRestore.lessThan(reqQty)) {
          throw new ConflictException(
            `Insufficient stock for ${p.name} (${p.code}): available ${availableAfterRestore.toFixed(2)} ${p.unit}, requested ${reqQty.toFixed(2)} ${p.unit}`,
          );
        }
      }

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

        return { product: p, qty, price, discVal, discType, lineDisc, afterLineDisc };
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

      const replacementTotal = usd(Decimal.max(0, afterItemDiscounts.minus(globalDiscAmount)));
      const originalValue = usd(new Decimal(originalSale.amountPaid));

      if (replacementTotal.lessThan(originalValue)) {
        throw new BadRequestException(
          `Replacement invoice value ($${replacementTotal.toFixed(2)}) must be equal to or greater than the original invoice value ($${originalValue.toFixed(2)}). Cash refunds are not permitted.`,
        );
      }

      const transferredPaymentUsd = originalValue;
      const additionalPaymentUsd = usd(replacementTotal.minus(originalValue));

      if (
        dto.expected_additional_usd !== undefined &&
        !additionalPaymentUsd.eq(dto.expected_additional_usd)
      ) {
        throw new ConflictException(
          'The additional exchange amount changed. Review updated prices before confirming.',
        );
      }

      const rawTotalKhr = replacementTotal.times(exchangeRate);
      const totalKHR = khr100(rawTotalKhr);
      const khrRoundingAdjustment = totalKHR.minus(rawTotalKhr);

      const additionalRawKhr = additionalPaymentUsd.times(exchangeRate);
      const additionalTotalKhr = khr100(additionalRawKhr);

      const tenderedUsd = new Decimal(dto.cash_tendered_usd ?? 0);
      const tenderedKhr = new Decimal(dto.cash_tendered_khr ?? 0);
      const changeCurrency = dto.change_currency || 'USD';
      let settlementCurrency: 'USD' | 'KHR' = 'USD';
      let payableAmount = additionalPaymentUsd;
      let settlementRoundingAdjustment = new Decimal(0);
      let changeUsd = new Decimal(0);
      let changeKhr = new Decimal(0);

      if (additionalPaymentUsd.gt(0)) {
        if (paymentMethod === 'khqr') {
          if (!dto.khqr_confirmed || dto.expected_additional_usd === undefined) {
            throw new BadRequestException(
              'KHQR payment requires cashier confirmation of the additional amount received',
            );
          }
          settlementCurrency = 'USD';
          payableAmount = additionalPaymentUsd;
        } else if (paymentMethod === 'cash') {
          if (
            !tenderedUsd.isFinite() ||
            !tenderedKhr.isFinite() ||
            tenderedUsd.isNegative() ||
            tenderedKhr.isNegative()
          ) {
            throw new BadRequestException('Invalid cash tender amount');
          }
          if (!tenderedKhr.mod(100).isZero()) {
            throw new BadRequestException('KHR cash tender must be a whole multiple of 100 riel');
          }
          if (tenderedUsd.isZero() && tenderedKhr.isZero()) {
            throw new BadRequestException('Additional cash tender is required for higher-value exchange');
          }
          if (tenderedKhr.isZero()) {
            settlementCurrency = 'USD';
            payableAmount = additionalPaymentUsd;
            if (tenderedUsd.lessThan(additionalPaymentUsd)) {
              throw new BadRequestException(
                `Insufficient additional tender: difference is $${additionalPaymentUsd.toFixed(2)}, tendered $${tenderedUsd.toFixed(2)}`,
              );
            }
            const excessUsd = Decimal.max(0, tenderedUsd.minus(additionalPaymentUsd));
            if (excessUsd.gt(0)) {
              if (changeCurrency === 'USD') {
                changeUsd = changeRoundUSD(excessUsd);
                settlementRoundingAdjustment = changeUsd.minus(excessUsd);
              } else {
                const rawChangeKhr = excessUsd.times(FX_RATE);
                changeKhr = roundKHR(rawChangeKhr);
                settlementRoundingAdjustment = changeKhr.minus(rawChangeKhr);
              }
            }
          } else {
            if (additionalTotalKhr.isZero()) {
              throw new BadRequestException(
                'Positive additional balances below 50 KHR must be settled in USD',
              );
            }
            settlementCurrency = 'KHR';
            payableAmount = additionalTotalKhr;
            const totalTenderedKhr = tenderedUsd.times(FX_RATE).plus(tenderedKhr);
            if (totalTenderedKhr.lessThan(additionalTotalKhr)) {
              throw new BadRequestException(
                `Insufficient additional tender: difference is $${additionalPaymentUsd.toFixed(2)} (៛${additionalTotalKhr.toFixed(0)}), tendered ៛${totalTenderedKhr.toFixed(0)}`,
              );
            }
            const excessKhr = Decimal.max(0, totalTenderedKhr.minus(additionalTotalKhr));
            if (excessKhr.gt(0)) {
              if (changeCurrency === 'USD') {
                const rawChangeUsd = excessKhr.div(FX_RATE);
                changeUsd = changeRoundUSD(rawChangeUsd);
                settlementRoundingAdjustment = changeUsd.minus(rawChangeUsd);
              } else {
                changeKhr = roundKHR(excessKhr);
                settlementRoundingAdjustment = changeKhr.minus(excessKhr);
              }
            }
          }
        }
      }

      const lineWeights = preparedLines.map((line) => line.afterLineDisc);
      const roundedLines = allocateUSD(usd(afterItemDiscounts), lineWeights);
      const lineAllocations = allocateUSD(globalDiscAmount, roundedLines);
      const netLineTotals = roundedLines.map((line, index) => line.minus(lineAllocations[index]));

      const [{ next_val }] = await manager.query(
        "SELECT nextval('sales_reference_seq') AS next_val",
      );
      const referenceNo = `PK-${String(next_val).padStart(5, '0')}`;

      const replacementSale = await manager.save(
        Sale,
        manager.create(Sale, {
          referenceNo,
          idempotencyKey,
          payloadHash,
          orderType: originalSale.orderType,
          pickupDate: originalSale.pickupDate,
          tailoringNote: originalSale.tailoringNote,
          subtotal: subtotal.toFixed(4),
          itemDiscounts: itemDiscountsTotal.toFixed(4),
          globalDiscount: globalDiscVal.toFixed(4),
          globalDiscountType: globalDiscType,
          total: replacementTotal.toFixed(4),
          exchangeRate: exchangeRate.toFixed(4),
          totalKHR: totalKHR.toFixed(0),
          rawTotalKhr: rawTotalKhr.toFixed(2),
          khrRoundingAdjustment: khrRoundingAdjustment.toFixed(2),
          cashTenderedUsd: additionalPaymentUsd.gt(0) ? tenderedUsd.toFixed(4) : '0.0000',
          cashTenderedKhr: additionalPaymentUsd.gt(0) ? tenderedKhr.toFixed(2) : '0.00',
          changeUsd: changeUsd.toFixed(4),
          changeKhr: changeKhr.toFixed(2),
          changeCurrency,
          settlementCurrency,
          payableAmount: payableAmount.toFixed(2),
          settlementRoundingAdjustment: settlementRoundingAdjustment.toFixed(4),
          amountPaid: replacementTotal.toFixed(4),
          transferredPaymentUsd: transferredPaymentUsd.toFixed(4),
          additionalPaymentUsd: additionalPaymentUsd.toFixed(4),
          returnedTotal: '0.0000',
          saleStatus: 'completed',
          invoiceStatus: 'NEW',
          replacesSaleId: originalSale.id,
          fulfillmentStatus: originalSale.orderType === 'tailoring' ? 'pending' : 'completed',
          paymentStatus: 'paid',
          paymentMethod: additionalPaymentUsd.gt(0) ? paymentMethod : originalSale.paymentMethod,
          khqrConfirmed: additionalPaymentUsd.gt(0) && paymentMethod === 'khqr' ? Boolean(dto.khqr_confirmed) : false,
          customerName: originalSale.customerName,
          customerPhone: originalSale.customerPhone,
          cashierId: actor.id,
          cashierName: actor.name,
        }),
      );

      const replacementLines: SaleLine[] = [];
      for (let i = 0; i < preparedLines.length; i++) {
        const l = preparedLines[i];
        const savedLine = await manager.save(
          SaleLine,
          manager.create(SaleLine, {
            saleId: replacementSale.id,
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
            orderDiscountAllocated: lineAllocations[i].toFixed(4),
            netLineTotal: netLineTotals[i].toFixed(4),
            returnedQuantity: '0.0000',
            refundedAmount: '0.0000',
            colorName: l.product.color?.name || '',
            colorCode: l.product.color?.code || '',
            isService: l.product.isService,
          }),
        );
        replacementLines.push(savedLine);
      }
      replacementSale.items = replacementLines;

      // Mark original invoice RETURN and link to replacement invoice
      originalSale.invoiceStatus = 'RETURN';
      originalSale.saleStatus = 'returned';
      originalSale.replacedBySaleId = replacementSale.id;
      originalSale.returnReason = dto.reason?.trim() || 'Item exchange';
      originalSale.returnedById = actor.id;
      originalSale.returnedByName = actor.name;
      originalSale.returnedAt = new Date();
      await manager.save(Sale, originalSale);

      // Restore stock for original physical items
      for (const origLine of originalSale.items) {
        if (!origLine.isService) {
          const p = productMap.get(origLine.productId);
          if (p) {
            p.stock = new Decimal(p.stock).plus(origLine.quantity).toFixed(4);
            await manager.save(Product, p);
            await manager.save(
              StockMovement,
              manager.create(StockMovement, {
                referenceNo: `EXR-${originalSale.referenceNo}`,
                productId: p.id,
                unit: p.unit,
                quantity: new Decimal(origLine.quantity).toFixed(4),
                movementType: 'exchange_return',
                reason: `Exchange return of ${originalSale.referenceNo} -> ${replacementSale.referenceNo}: ${originalSale.returnReason}`,
                actorId: actor.id,
                actorName: actor.name,
              }),
            );
          }
        }
      }

      // Deduct stock for replacement physical items
      for (const l of preparedLines) {
        if (!l.product.isService) {
          l.product.stock = new Decimal(l.product.stock).minus(l.qty).toFixed(4);
          await manager.save(Product, l.product);
          await manager.save(
            StockMovement,
            manager.create(StockMovement, {
              referenceNo: `EXS-${replacementSale.referenceNo}`,
              productId: l.product.id,
              unit: l.product.unit,
              quantity: l.qty.negated().toFixed(4),
              movementType: 'exchange_sale',
              reason: `Exchange replacement ${replacementSale.referenceNo} for ${originalSale.referenceNo}`,
              actorId: actor.id,
              actorName: actor.name,
            }),
          );
        }
      }

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          actorRole: actor.group?.code || null,
          action: 'SALE_EXCHANGED',
          entityType: 'sale',
          entityId: replacementSale.referenceNo,
          description: `Exchanged ${originalSale.referenceNo} ($${originalValue.toFixed(2)}) -> ${replacementSale.referenceNo} ($${replacementTotal.toFixed(2)}; transferred $${transferredPaymentUsd.toFixed(2)}, additional $${additionalPaymentUsd.toFixed(2)}, refund $0.00)`,
          metadata: {
            original_sale_id: originalSale.id,
            original_reference_no: originalSale.referenceNo,
            replacement_sale_id: replacementSale.id,
            replacement_reference_no: replacementSale.referenceNo,
            transferred_payment_usd: Number(transferredPaymentUsd.toFixed(2)),
            additional_payment_usd: Number(additionalPaymentUsd.toFixed(2)),
            cash_refund: 0,
            reason: originalSale.returnReason,
          },
        },
        manager,
      );

      return {
        original_sale: this.mapSale(originalSale, actor),
        replacement_sale: this.mapSale(replacementSale, actor),
        transferred_payment_usd: Number(transferredPaymentUsd.toFixed(2)),
        additional_payment_usd: Number(additionalPaymentUsd.toFixed(2)),
        cash_refund: 0,
      };
    });

    return result;
  }

  private computeReturnTotals(sale: Sale, items: Array<{ sale_line_id: number; quantity: number }>) {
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

    for (const reqItem of [...items].sort((a, b) => a.sale_line_id - b.sale_line_id)) {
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
    return { totalRefund, returnLines };
  }

  private willAllLinesBeReturned(
    sale: Sale,
    returnLines: Array<{ saleLine: SaleLine; qty: Decimal }>,
  ) {
    const qtyByLineId = new Map<number, Decimal>(
      returnLines.map((rl) => [rl.saleLine.id, rl.qty]),
    );
    return (sale.items || []).every((line) => {
      const nextReturned = new Decimal(line.returnedQuantity).plus(
        qtyByLineId.get(line.id) ?? 0,
      );
      return nextReturned.equals(new Decimal(line.quantity));
    });
  }

  private async getAlreadyRefundedTotals(
    manager: EntityManager,
    saleId: number,
    saleRate: Decimal,
  ) {
    const existingReturns = await manager.find(SaleReturn, {
      where: { saleId },
    });
    let nominalUsd = new Decimal(0);
    let paidUsd = new Decimal(0);
    let paidKhr = new Decimal(0);
    for (const ret of existingReturns) {
      nominalUsd = nominalUsd.plus(new Decimal(ret.totalRefund));
      const retCurrency = ret.payoutCurrency || 'USD';
      const retPayout = new Decimal(ret.payoutAmount ?? ret.totalRefund);
      if (retCurrency === 'KHR') {
        paidKhr = paidKhr.plus(retPayout);
      } else {
        paidUsd = paidUsd.plus(retPayout);
      }
    }
    const paidKhrEquivalent = paidUsd.times(saleRate).plus(paidKhr);
    const paidUsdEquivalent = paidUsd.plus(
      saleRate.gt(0) ? paidKhr.div(saleRate) : new Decimal(0),
    );
    return {
      nominalUsd,
      paidUsd,
      paidKhr,
      paidKhrEquivalent,
      paidUsdEquivalent,
    };
  }

  private computeReturnPayout(
    sale: Sale,
    totalRefund: Decimal,
    requestedCurrency: 'USD' | 'KHR' | undefined,
    refundedTotals: {
      nominalUsd: Decimal;
      paidUsd: Decimal;
      paidKhr: Decimal;
      paidKhrEquivalent: Decimal;
      paidUsdEquivalent: Decimal;
    },
    allReturned: boolean,
  ) {
    const payoutCurrency: 'USD' | 'KHR' =
      requestedCurrency || (sale.settlementCurrency === 'KHR' ? 'KHR' : 'USD');
    const saleRate = new Decimal(sale.exchangeRate);

    if (payoutCurrency === 'USD') {
      const remainingUsdNominal = Decimal.max(
        0,
        new Decimal(sale.amountPaid).minus(refundedTotals.nominalUsd),
      );
      const payoutAmount = roundUSD(Decimal.min(totalRefund, remainingUsdNominal));
      return {
        payoutCurrency,
        payoutAmount,
        refundRoundingAdjustment: new Decimal(0),
      };
    }

    const rawKhr = totalRefund.times(saleRate);
    const originalEntitlementKhr =
      sale.settlementCurrency === 'KHR'
        ? new Decimal(sale.payableAmount ?? sale.totalKHR)
        : new Decimal(sale.amountPaid).times(saleRate);
    const remainingEntitlementKhr = Decimal.max(
      0,
      originalEntitlementKhr.minus(refundedTotals.paidKhrEquivalent),
    );
    const remainingRoundedKhr = roundKHR(remainingEntitlementKhr);

    let payoutAmount = roundKHR(rawKhr);
    if (sale.settlementCurrency === 'KHR') {
      payoutAmount = allReturned
        ? remainingRoundedKhr
        : Decimal.min(payoutAmount, remainingRoundedKhr);
    } else {
      payoutAmount = Decimal.min(payoutAmount, remainingRoundedKhr);
    }

    const refundRoundingAdjustment = payoutAmount.minus(rawKhr);
    return {
      payoutCurrency,
      payoutAmount,
      refundRoundingAdjustment,
    };
  }

  private hashReturnPayload(
    saleId: number,
    items: Array<{ sale_line_id: number; quantity: number }>,
    reason?: string,
    payoutCurrency?: 'USD' | 'KHR',
  ) {
    const sortedItems = [...items].sort((a, b) => a.sale_line_id - b.sale_line_id);
    return createHash('sha256')
      .update(
        JSON.stringify({
          saleId,
          items: sortedItems.map((i) => ({
            sale_line_id: i.sale_line_id,
            quantity: new Decimal(i.quantity).toFixed(4),
          })),
          reason: reason?.trim() || '',
          payout_currency: payoutCurrency || null,
        }),
      )
      .digest('hex');
  }

  async requestRefund(
    saleId: number,
    dto: CreateReturnDto,
    actor: User,
    headerIdemKey?: string,
  ) {
    const idempotencyKey = (dto.idempotency_key || headerIdemKey || '').trim() || null;
    if (!idempotencyKey) {
      throw new BadRequestException('Refund request operation key (Idempotency-Key) is required');
    }
    if (idempotencyKey.length > 128) {
      throw new BadRequestException('Refund operation key cannot exceed 128 characters');
    }
    const payloadHash = this.hashReturnPayload(saleId, dto.items, dto.reason, dto.payout_currency);

    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`refund-req:${saleId}:${idempotencyKey}`],
      );
      const sale = await manager.findOne(Sale, { where: { id: saleId }, relations: ['items'] });
      if (!sale) throw new NotFoundException('Invoice not found');
      this.assertCanAccessSale(sale, actor);

      const existing = await manager.findOne(RefundRequest, {
        where: { saleId, idempotencyKey },
      });
      if (existing) {
        if (existing.payloadHash !== payloadHash) {
          throw new ConflictException('Refund request key already used with a different payload');
        }
        return this.mapRefundRequest(existing);
      }

      const { totalRefund, returnLines } = this.computeReturnTotals(sale, dto.items);
      const refundedTotals = await this.getAlreadyRefundedTotals(manager, sale.id, new Decimal(sale.exchangeRate));
      const payout = this.computeReturnPayout(
        sale,
        totalRefund,
        dto.payout_currency,
        refundedTotals,
        this.willAllLinesBeReturned(sale, returnLines),
      );
      const saved = await manager.save(
        RefundRequest,
        manager.create(RefundRequest, {
          saleId: sale.id,
          referenceNo: sale.referenceNo,
          requestedById: actor.id,
          requestedByName: actor.name,
          status: 'PENDING_APPROVAL',
          itemsJson: dto.items.map((i) => ({
            sale_line_id: i.sale_line_id,
            quantity: Number(i.quantity),
          })),
          authorizedAmount: totalRefund.toFixed(4),
          payoutCurrency: payout.payoutCurrency,
          authorizedPayoutAmount: payout.payoutAmount.toFixed(4),
          refundRoundingAdjustment: payout.refundRoundingAdjustment.toFixed(4),
          reason: dto.reason?.trim() || 'Customer return',
          idempotencyKey,
          payloadHash,
        }),
      );

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          actorRole: actor.group?.code || null,
          action: 'REFUND_REQUESTED',
          entityType: 'refund_request',
          entityId: saved.id,
          description: `Requested refund of $${totalRefund.toFixed(2)} (${payout.payoutCurrency} ${payout.payoutAmount.toFixed(payout.payoutCurrency === 'KHR' ? 0 : 2)}) on ${sale.referenceNo}`,
          metadata: {
            saleId: sale.id,
            authorizedAmount: Number(totalRefund.toFixed(2)),
            payoutCurrency: payout.payoutCurrency,
            authorizedPayoutAmount: Number(payout.payoutAmount.toFixed(payout.payoutCurrency === 'KHR' ? 0 : 2)),
            refundRoundingAdjustment: Number(payout.refundRoundingAdjustment.toFixed(4)),
          },
        },
        manager,
      );

      return this.mapRefundRequest(saved);
    });
  }

  async listRefundRequests(saleId: number, actor: User) {
    const sale = await this.saleRepo.findOne({ where: { id: saleId } });
    if (!sale) throw new NotFoundException('Invoice not found');
    this.assertCanAccessSale(sale, actor);
    const rows = await this.refundReqRepo.find({
      where: { saleId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.mapRefundRequest(r));
  }

  async approveRefundRequest(reqId: number, actor: User) {
    return this.dataSource.transaction(async (manager) => {
      const req = await manager
        .createQueryBuilder(RefundRequest, 'rr')
        .setLock('pessimistic_write')
        .where('rr.id = :id', { id: reqId })
        .getOne();
      if (!req) throw new NotFoundException('Refund request not found');
      if (req.status !== 'PENDING_APPROVAL' && req.status !== 'STALE') {
        throw new ConflictException(`Refund request is already ${req.status}`);
      }
      const sale = await manager
        .createQueryBuilder(Sale, 's')
        .setLock('pessimistic_write')
        .where('s.id = :id', { id: req.saleId })
        .getOne();
      if (!sale) throw new NotFoundException('Invoice not found');
      sale.items = await manager
        .createQueryBuilder(SaleLine, 'sl')
        .setLock('pessimistic_write')
        .where('sl.saleId = :saleId', { saleId: sale.id })
        .orderBy('sl.id', 'ASC')
        .getMany();
      const { totalRefund, returnLines } = this.computeReturnTotals(sale, req.itemsJson);
      const refundedTotals = await this.getAlreadyRefundedTotals(manager, sale.id, new Decimal(sale.exchangeRate));
      const payout = this.computeReturnPayout(
        sale,
        totalRefund,
        req.payoutCurrency,
        refundedTotals,
        this.willAllLinesBeReturned(sale, returnLines),
      );
      req.authorizedAmount = totalRefund.toFixed(4);
      req.payoutCurrency = payout.payoutCurrency;
      req.authorizedPayoutAmount = payout.payoutAmount.toFixed(4);
      req.refundRoundingAdjustment = payout.refundRoundingAdjustment.toFixed(4);
      req.status = 'APPROVED';
      req.approvedById = actor.id;
      req.approvedByName = actor.name;
      req.approvedAt = new Date();
      const saved = await manager.save(RefundRequest, req);

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          actorRole: actor.group?.code || null,
          action: 'REFUND_APPROVED',
          entityType: 'refund_request',
          entityId: saved.id,
          description: `Approved refund request #${saved.id} ($${Number(saved.authorizedAmount).toFixed(2)}) on ${saved.referenceNo}`,
        },
        manager,
      );
      return this.mapRefundRequest(saved);
    });
  }

  async rejectRefundRequest(reqId: number, dto: RejectRefundDto, actor: User) {
    return this.dataSource.transaction(async (manager) => {
      const req = await manager
        .createQueryBuilder(RefundRequest, 'rr')
        .setLock('pessimistic_write')
        .where('rr.id = :id', { id: reqId })
        .getOne();
      if (!req) throw new NotFoundException('Refund request not found');
      if (req.status !== 'PENDING_APPROVAL' && req.status !== 'STALE') {
        throw new ConflictException(`Refund request is already ${req.status}`);
      }
      req.status = 'REJECTED';
      req.rejectedById = actor.id;
      req.rejectedByName = actor.name;
      req.rejectedAt = new Date();
      req.rejectionReason = dto.reason?.trim() || 'Rejected by administrator';
      const saved = await manager.save(RefundRequest, req);

      await this.auditService.log(
        {
          actorId: actor.id,
          userName: actor.name,
          actorRole: actor.group?.code || null,
          action: 'REFUND_REJECTED',
          entityType: 'refund_request',
          entityId: saved.id,
          description: `Rejected refund request #${saved.id} on ${saved.referenceNo}`,
        },
        manager,
      );
      return this.mapRefundRequest(saved);
    });
  }

  async executeRefundRequest(reqId: number, actor: User, headerIdemKey?: string) {
    const idempotencyKey = (headerIdemKey || '').trim() || null;
    if (!idempotencyKey) {
      throw new BadRequestException('Refund execution requires an Idempotency-Key header');
    }

    const txOutcome = await this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`refund-exec:${reqId}:${idempotencyKey}`],
      );
      const req = await manager
        .createQueryBuilder(RefundRequest, 'rr')
        .setLock('pessimistic_write')
        .where('rr.id = :id', { id: reqId })
        .getOne();
      if (!req) throw new NotFoundException('Refund request not found');

      const sale = await manager
        .createQueryBuilder(Sale, 's')
        .setLock('pessimistic_write')
        .where('s.id = :id', { id: req.saleId })
        .getOne();
      if (!sale) throw new NotFoundException('Invoice not found');
      this.assertCanAccessSale(sale, actor);
      sale.items = await manager
        .createQueryBuilder(SaleLine, 'sl')
        .setLock('pessimistic_write')
        .where('sl.saleId = :saleId', { saleId: sale.id })
        .orderBy('sl.id', 'ASC')
        .getMany();

      if (req.status === 'COMPLETED' && req.saleReturnId) {
        const existingReturn = await manager.findOne(SaleReturn, {
          where: { id: req.saleReturnId },
        });
        if (existingReturn && existingReturn.idempotencyKey === idempotencyKey) {
          const retCurrency = existingReturn.payoutCurrency || 'USD';
          return {
            stale: false as const,
            payload: {
              sale: this.mapSale(sale, actor),
              return_id: existingReturn.id,
              total_refund: Number(new Decimal(existingReturn.totalRefund).toFixed(2)),
              payout_currency: retCurrency,
              payout_amount: Number(
                new Decimal(existingReturn.payoutAmount ?? existingReturn.totalRefund).toFixed(
                  retCurrency === 'KHR' ? 0 : 2,
                ),
              ),
              refund_rounding_adjustment: Number(new Decimal(existingReturn.refundRoundingAdjustment || 0).toFixed(4)),
              refund_request: this.mapRefundRequest(req),
            },
          };
        }
        throw new ConflictException('Refund approval has already been consumed');
      }

      if (req.status !== 'APPROVED') {
        throw new ConflictException(`Refund request must be APPROVED before execution (current: ${req.status})`);
      }

      const { totalRefund, returnLines } = this.computeReturnTotals(sale, req.itemsJson);
      const refundedTotals = await this.getAlreadyRefundedTotals(manager, sale.id, new Decimal(sale.exchangeRate));
      const payout = this.computeReturnPayout(
        sale,
        totalRefund,
        req.payoutCurrency,
        refundedTotals,
        this.willAllLinesBeReturned(sale, returnLines),
      );
      const expectedPayout = new Decimal(req.authorizedPayoutAmount ?? req.authorizedAmount);
      const expectedAdj = new Decimal(req.refundRoundingAdjustment || 0);
      if (
        !totalRefund.eq(new Decimal(req.authorizedAmount)) ||
        !payout.payoutAmount.eq(expectedPayout) ||
        !payout.refundRoundingAdjustment.eq(expectedAdj) ||
        (req.payoutCurrency || 'USD') !== payout.payoutCurrency
      ) {
        req.status = 'STALE';
        await manager.save(RefundRequest, req);
        return {
          stale: true as const,
          approvedAmount: Number(req.authorizedAmount),
          currentAmount: totalRefund,
        };
      }

      const execResult = await this.executeReturnInTx(
        manager,
        sale,
        { items: req.itemsJson, reason: req.reason, payout_currency: req.payoutCurrency },
        actor,
        idempotencyKey,
        this.hashReturnPayload(sale.id, req.itemsJson, req.reason, req.payoutCurrency),
      );

      req.status = 'COMPLETED';
      req.saleReturnId = execResult.return_id;
      await manager.save(RefundRequest, req);

      return {
        stale: false as const,
        payload: {
          ...execResult,
          refund_request: this.mapRefundRequest(req),
        },
      };
    });

    if (txOutcome.stale) {
      throw new ConflictException(
        `Refund approval #${reqId} is stale: approved $${txOutcome.approvedAmount.toFixed(2)}, current refundable amount is $${txOutcome.currentAmount.toFixed(2)}. Administrator reapproval is required.`,
      );
    }

    return txOutcome.payload;
  }

  private mapRefundRequest(r: RefundRequest) {
    return {
      id: r.id,
      sale_id: r.saleId,
      reference_no: r.referenceNo,
      requested_by_id: r.requestedById,
      requested_by_name: r.requestedByName,
      approved_by_id: r.approvedById,
      approved_by_name: r.approvedByName,
      approved_at: r.approvedAt?.toISOString() || null,
      rejected_by_id: r.rejectedById,
      rejected_by_name: r.rejectedByName,
      rejected_at: r.rejectedAt?.toISOString() || null,
      rejection_reason: r.rejectionReason,
      status: r.status,
      items: r.itemsJson,
      authorized_amount: Number(new Decimal(r.authorizedAmount).toFixed(2)),
      payout_currency: r.payoutCurrency || 'USD',
      authorized_payout_amount: Number(
        new Decimal(r.authorizedPayoutAmount ?? r.authorizedAmount).toFixed(
          (r.payoutCurrency || 'USD') === 'KHR' ? 0 : 2,
        ),
      ),
      refund_rounding_adjustment: Number(new Decimal(r.refundRoundingAdjustment || 0).toFixed(4)),
      reason: r.reason,
      sale_return_id: r.saleReturnId,
      created_at: r.createdAt.toISOString(),
    };
  }

  async createReturn(
    saleId: number,
    dto: CreateReturnDto,
    actor: User,
    headerIdemKey?: string,
  ) {
    if (actor.group?.code === 'CASHIER') {
      throw new ForbiddenException(
        'Cashiers cannot approve refunds independently; submit a refund request for administrator approval.',
      );
    }
    const idempotencyKey =
      (dto.idempotency_key || headerIdemKey || '').trim() || null;
    if (!idempotencyKey) {
      throw new BadRequestException('Refund operation key (Idempotency-Key) is required');
    }
    if (idempotencyKey.length > 128) {
      throw new BadRequestException('Refund operation key cannot exceed 128 characters');
    }
    const payloadHash = this.hashReturnPayload(saleId, dto.items, dto.reason, dto.payout_currency);

    return this.dataSource.transaction(async (manager) => {
      await manager.query(
        'SELECT pg_advisory_xact_lock(hashtextextended($1, 0))',
        [`return:${saleId}:${idempotencyKey}`],
      );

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

      return this.executeReturnInTx(manager, sale, dto, actor, idempotencyKey, payloadHash);
    });
  }

  private async executeReturnInTx(
    manager: EntityManager,
    sale: Sale,
    dto: { items: Array<{ sale_line_id: number; quantity: number }>; reason?: string; payout_currency?: 'USD' | 'KHR' },
    actor: User,
    idempotencyKey: string,
    payloadHash: string,
  ) {
    const existingReturn = await manager.findOne(SaleReturn, {
      where: { saleId: sale.id, idempotencyKey },
    });
    if (existingReturn) {
      if (existingReturn.payloadHash && existingReturn.payloadHash !== payloadHash) {
        throw new ConflictException(
          'Refund operation key has already been used with a different payload',
        );
      }
      const retCurrency = existingReturn.payoutCurrency || 'USD';
      return {
        sale: this.mapSale(sale, actor),
        return_id: existingReturn.id,
        total_refund: Number(new Decimal(existingReturn.totalRefund).toFixed(2)),
        payout_currency: retCurrency,
        payout_amount: Number(
          new Decimal(existingReturn.payoutAmount ?? existingReturn.totalRefund).toFixed(
            retCurrency === 'KHR' ? 0 : 2,
          ),
        ),
        refund_rounding_adjustment: Number(new Decimal(existingReturn.refundRoundingAdjustment || 0).toFixed(4)),
      };
    }

    const { totalRefund, returnLines } = this.computeReturnTotals(sale, dto.items);
    const refundedTotals = await this.getAlreadyRefundedTotals(manager, sale.id, new Decimal(sale.exchangeRate));
    const payout = this.computeReturnPayout(
      sale,
      totalRefund,
      dto.payout_currency,
      refundedTotals,
      this.willAllLinesBeReturned(sale, returnLines),
    );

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
          payoutCurrency: payout.payoutCurrency,
          payoutAmount: payout.payoutAmount.toFixed(4),
          refundRoundingAdjustment: payout.refundRoundingAdjustment.toFixed(4),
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

      const amountPaid = new Decimal(sale.amountPaid);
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
        payout_currency: payout.payoutCurrency,
        payout_amount: Number(
          payout.payoutAmount.toFixed(payout.payoutCurrency === 'KHR' ? 0 : 2),
        ),
        refund_rounding_adjustment: Number(payout.refundRoundingAdjustment.toFixed(4)),
      };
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
      raw_total_khr: s.rawTotalKhr !== null && s.rawTotalKhr !== undefined ? Number(s.rawTotalKhr) : Number(s.totalKHR),
      khr_rounding_adjustment: Number(s.khrRoundingAdjustment || 0),
      cash_tendered_usd: Number(s.cashTenderedUsd),
      cash_tendered_khr: Number(s.cashTenderedKhr),
      change_usd: Number(s.changeUsd),
      change_khr: Number(s.changeKhr),
      change_currency: s.changeCurrency || 'USD',
      settlement_currency: s.settlementCurrency || 'USD',
      payable_amount: s.payableAmount !== null && s.payableAmount !== undefined ? Number(s.payableAmount) : total,
      settlement_rounding_adjustment: Number(s.settlementRoundingAdjustment || 0),
      settlement_rounding_adjustment_currency: s.changeCurrency || 'USD',
      settlement_rounding_adjustment_usd: (s.changeCurrency || 'USD') === 'USD' ? Number(s.settlementRoundingAdjustment || 0) : 0,
      settlement_rounding_adjustment_khr: s.changeCurrency === 'KHR' ? Number(s.settlementRoundingAdjustment || 0) : 0,
      amount_paid: Number(s.amountPaid),
      transferred_payment_usd: Number(s.transferredPaymentUsd || 0),
      additional_payment_usd: Number(s.additionalPaymentUsd ?? s.amountPaid),
      returned_total: returnedTotal,
      net_total: Number(new Decimal(total).minus(returnedTotal).toFixed(2)),
      sale_status: s.saleStatus,
      invoice_status: s.invoiceStatus || 'NEW',
      replaces_sale_id: s.replacesSaleId ?? null,
      replaced_by_sale_id: s.replacedBySaleId ?? null,
      return_reason: s.returnReason ?? null,
      returned_by_id: s.returnedById ?? null,
      returned_by_name: s.returnedByName ?? null,
      returned_at: s.returnedAt ? s.returnedAt.toISOString() : null,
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
