import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ObjectLiteral, Repository, SelectQueryBuilder } from 'typeorm';
import Decimal from 'decimal.js';
import { Sale } from '../sales/entities/sale.entity';
import { SaleLine } from '../sales/entities/sale-line.entity';
import { SaleReturn } from '../sales/entities/sale-return.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { ReportExport } from './entities/report-export.entity';
import { User } from '../users/entities/user.entity';
import { businessDateRange } from '../common/business-date-range';

const businessDate = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Phnom_Penh',
});

function dateFilter<T extends ObjectLiteral>(
  query: SelectQueryBuilder<T>,
  range: ReturnType<typeof businessDateRange>,
) {
  if (range.start) query.andWhere(`${query.alias}.createdAt >= :from`, { from: range.start });
  if (range.end) query.andWhere(`${query.alias}.createdAt ${range.endOperator} :to`, { to: range.end });
  return query;
}

function csvText(value?: string | null) {
  const text = value || '';
  const prefix = /^[\t\r\n]|^\s*[=+\-@]/.test(text) ? "'" : '';
  return `"${prefix}${text.replace(/"/g, '""')}"`;
}

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(ReportExport)
    private readonly exportRepo: Repository<ReportExport>,
    @InjectRepository(SaleReturn)
    private readonly returnRepo: Repository<SaleReturn>,
  ) {}

  async getDashboard(from?: string, to?: string, cashierId?: number) {
    const salesQuery = this.saleRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.items', 'items')
      .where("s.invoiceStatus = :activeStatus", { activeStatus: 'NEW' })
      .orderBy('s.createdAt', 'DESC');
    const allCollectionsQuery = this.saleRepo
      .createQueryBuilder('cs')
      .orderBy('cs.createdAt', 'DESC');
    const returnedInvoicesQuery = this.saleRepo
      .createQueryBuilder('rs')
      .where("rs.invoiceStatus = :returnStatus", { returnStatus: 'RETURN' });
    const returnsQuery = this.returnRepo
      .createQueryBuilder('r')
      .leftJoin('r.lines', 'returnLine')
      .leftJoin(
        SaleLine,
        'originalLine',
        'originalLine.id = returnLine.saleLineId',
      )
      .addSelect('returnLine.quantity', 'return_quantity')
      .addSelect('originalLine.cost', 'original_cost');

    if (cashierId !== undefined) {
      salesQuery.andWhere('s.cashierId = :cashierId', { cashierId });
      allCollectionsQuery.andWhere('cs.cashierId = :cashierId', { cashierId });
      returnedInvoicesQuery.andWhere('rs.cashierId = :cashierId', { cashierId });
      returnsQuery
        .innerJoin(Sale, 'origSale', 'origSale.id = r.saleId')
        .andWhere('origSale.cashierId = :cashierId', { cashierId });
    }

    const range = businessDateRange(from, to);
    dateFilter(salesQuery, range);
    dateFilter(allCollectionsQuery, range);
    dateFilter(returnedInvoicesQuery, range);
    dateFilter(returnsQuery, range);

    const [sales, collectedSales, returnedInvoicesCount, { entities: refunds, raw: returnLines }] = await Promise.all([
      salesQuery.getMany(),
      allCollectionsQuery.getMany(),
      returnedInvoicesQuery.getCount(),
      returnsQuery.getRawAndEntities<{
        return_quantity: string | null;
        original_cost: string | null;
      }>(),
    ]);

    let grossRevenue = new Decimal(0);
    let refundsTotal = new Decimal(0);
    let totalCost = new Decimal(0);
    let invoiceRoundingAdjKhr = new Decimal(0);
    let settlementRoundingAdjUsd = new Decimal(0);
    let settlementRoundingAdjKhr = new Decimal(0);
    let refundRoundingAdjUsd = new Decimal(0);
    let refundRoundingAdjKhr = new Decimal(0);
    let usdSettledTotal = new Decimal(0);
    let khrSettledTotal = new Decimal(0);
    let transferredPaymentsTotal = new Decimal(0);
    let additionalPaymentsTotal = new Decimal(0);
    let originalSaleCollectionsUsd = new Decimal(0);
    let exchangeTopupCollectionsUsd = new Decimal(0);
    const dailySales = new Map<string, Decimal>();
    const addDailyRevenue = (createdAt: Date, amount: Decimal) => {
      const day = businessDate.format(createdAt);
      dailySales.set(day, (dailySales.get(day) ?? new Decimal(0)).plus(amount));
    };

    // Active sales accounting: NEW invoices only
    for (const s of sales) {
      grossRevenue = grossRevenue.plus(s.total);
      addDailyRevenue(s.createdAt, new Decimal(s.total));
      transferredPaymentsTotal = transferredPaymentsTotal.plus(s.transferredPaymentUsd || 0);
      for (const l of s.items || []) {
        totalCost = totalCost.plus(new Decimal(l.cost).times(l.quantity));
      }
    }

    // Actual payment reconciliation: ALL invoices (NEW + RETURN) by actual collection timestamp;
    // count each actual payment (original cash or exchange top-up) once, never counting transferred value as new cash.
    for (const cs of collectedSales) {
      const actualCollected = new Decimal(cs.additionalPaymentUsd ?? cs.amountPaid);
      additionalPaymentsTotal = additionalPaymentsTotal.plus(actualCollected);
      if (cs.replacesSaleId) {
        exchangeTopupCollectionsUsd = exchangeTopupCollectionsUsd.plus(actualCollected);
      } else {
        originalSaleCollectionsUsd = originalSaleCollectionsUsd.plus(actualCollected);
      }
      invoiceRoundingAdjKhr = invoiceRoundingAdjKhr.plus(cs.khrRoundingAdjustment || 0);
      if (cs.changeCurrency === 'KHR') {
        settlementRoundingAdjKhr = settlementRoundingAdjKhr.plus(cs.settlementRoundingAdjustment || 0);
      } else {
        settlementRoundingAdjUsd = settlementRoundingAdjUsd.plus(cs.settlementRoundingAdjustment || 0);
      }
      if (actualCollected.gt(0)) {
        if (cs.settlementCurrency === 'KHR') {
          khrSettledTotal = khrSettledTotal.plus(cs.payableAmount ?? cs.totalKHR);
        } else {
          usdSettledTotal = usdSettledTotal.plus(cs.payableAmount ?? actualCollected);
        }
      }
    }
    for (const refund of refunds) {
      refundsTotal = refundsTotal.plus(refund.totalRefund);
      if ((refund.payoutCurrency || 'USD') === 'KHR') {
        refundRoundingAdjKhr = refundRoundingAdjKhr.plus(refund.refundRoundingAdjustment || 0);
      } else {
        refundRoundingAdjUsd = refundRoundingAdjUsd.plus(refund.refundRoundingAdjustment || 0);
      }
      addDailyRevenue(refund.createdAt, new Decimal(refund.totalRefund).negated());
    }
    for (const { return_quantity, original_cost } of returnLines) {
      totalCost = totalCost.minus(
        new Decimal(original_cost ?? 0).times(return_quantity ?? 0),
      );
    }

    const netRevenue = grossRevenue.minus(refundsTotal);
    const margin = netRevenue.minus(totalCost);

    const lowStockProducts = await this.productRepo
      .createQueryBuilder('p')
      .where('p.isActive = true')
      .andWhere('p.isService = false')
      .andWhere('p.stock <= p.alertQuantity')
      .orderBy('p.stock', 'ASC')
      .getMany();

    return {
      revenue: Number(grossRevenue.toFixed(2)),
      refunds: Number(refundsTotal.toFixed(2)),
      net_revenue: Number(netRevenue.toFixed(2)),
      cost: Number(totalCost.toFixed(2)),
      margin: Number(margin.toFixed(2)),
      margin_percentage: netRevenue.gt(0)
        ? margin.div(netRevenue).times(100).toDecimalPlaces(0).toNumber()
        : 0,
      sales_count: sales.length,
      returned_invoices_count: returnedInvoicesCount,
      transferred_payments_total: Number(transferredPaymentsTotal.toFixed(2)),
      additional_payments_total: Number(additionalPaymentsTotal.toFixed(2)),
      actual_collections_usd: Number(additionalPaymentsTotal.toFixed(2)),
      original_sale_collections_usd: Number(originalSaleCollectionsUsd.toFixed(2)),
      exchange_topup_collections_usd: Number(exchangeTopupCollectionsUsd.toFixed(2)),
      khr_invoice_rounding_adjustment: Number(invoiceRoundingAdjKhr.toFixed(2)),
      settlement_rounding_adjustment: Number(settlementRoundingAdjKhr.toFixed(4)),
      settlement_rounding_adjustment_usd: Number(settlementRoundingAdjUsd.toFixed(4)),
      settlement_rounding_adjustment_khr: Number(settlementRoundingAdjKhr.toFixed(4)),
      refund_rounding_adjustment: Number(refundRoundingAdjKhr.toFixed(4)),
      refund_rounding_adjustment_usd: Number(refundRoundingAdjUsd.toFixed(4)),
      refund_rounding_adjustment_khr: Number(refundRoundingAdjKhr.toFixed(4)),
      settlement_summary: {
        usd_settled_total: Number(usdSettledTotal.toFixed(2)),
        khr_settled_total: Number(khrSettledTotal.toFixed(0)),
      },
      daily_sales: [...dailySales]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([date, net]) => ({ date, net_revenue: Number(net.toFixed(2)) })),
      recent_sales: sales.slice(0, 10).map((s) => ({
        id: s.id,
        reference_no: s.referenceNo,
        customer_name: s.customerName,
        total: Number(s.total),
        returned_total: Number(s.returnedTotal),
        settlement_currency: s.settlementCurrency || 'USD',
        payable_amount: s.payableAmount !== null && s.payableAmount !== undefined ? Number(s.payableAmount) : Number(s.total),
        khr_rounding_adjustment: Number(s.khrRoundingAdjustment || 0),
        settlement_rounding_adjustment: Number(s.settlementRoundingAdjustment || 0),
        settlement_rounding_adjustment_currency: s.changeCurrency || 'USD',
        settlement_rounding_adjustment_usd: (s.changeCurrency || 'USD') === 'USD' ? Number(s.settlementRoundingAdjustment || 0) : 0,
        settlement_rounding_adjustment_khr: s.changeCurrency === 'KHR' ? Number(s.settlementRoundingAdjustment || 0) : 0,
        payment_method: s.paymentMethod,
        sale_status: s.saleStatus,
        invoice_status: s.invoiceStatus || 'NEW',
        transferred_payment_usd: Number(s.transferredPaymentUsd || 0),
        additional_payment_usd: Number(s.additionalPaymentUsd ?? s.amountPaid),
        created_at: s.createdAt.toISOString(),
      })),
      low_stock: lowStockProducts.map((p) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        stock: Number(p.stock),
        alert_quantity: Number(p.alertQuantity),
        unit: p.unit,
      })),
    };
  }

  async generateCsvExport(
    type: 'sales' | 'inventory' | 'adjustments',
    actor: User,
    from?: string,
    to?: string,
  ) {
    if (!['sales', 'inventory', 'adjustments'].includes(type)) {
      throw new BadRequestException('Invalid report type');
    }

    let csvContent = '';
    const dateSuffix = new Date().toISOString().split('T')[0];
    const filename = `${type}-report-${dateSuffix}.csv`;

    if (type === 'sales') {
      const range = businessDateRange(from, to);
      const salesQuery = dateFilter(this.saleRepo.createQueryBuilder('s'), range);
      const refundsQuery = dateFilter(this.returnRepo.createQueryBuilder('r')
        .leftJoin(Sale, 's', 's.id = r.saleId')
        .select('r.id', 'id')
        .addSelect('r.referenceNo', 'reference')
        .addSelect('r.createdAt', 'date')
        .addSelect('r.totalRefund', 'amount')
        .addSelect('r.payoutCurrency', 'payoutCurrency')
        .addSelect('r.payoutAmount', 'payoutAmount')
        .addSelect('r.refundRoundingAdjustment', 'refundRoundingAdjustment')
        .addSelect('r.actorName', 'cashier')
        .addSelect('s.customerName', 'customer')
        .addSelect('s.paymentMethod', 'payment')
        .addSelect('s.settlementCurrency', 'settlementCurrency'), range);
      const [sales, refunds] = await Promise.all([
        salesQuery.getMany(),
        refundsQuery.getRawMany<{
          id: number; reference: string; date: Date; amount: string;
          payoutCurrency: string | null; payoutAmount: string | null; refundRoundingAdjustment: string | null;
          cashier: string; customer: string | null; payment: string | null; settlementCurrency: string | null;
        }>(),
      ]);
      const header =
        'Reference,Date,Customer,Payment Method,Invoice Status,Replaces Sale ID,Replaced By Sale ID,Transferred Payment USD,Additional Payment USD,Settlement Currency,Payable Amount,Total USD,Refunded USD,Net USD,Payout Currency,Payout Amount,Invoice Rounding Adj KHR,Settlement Rounding Adj USD,Settlement Rounding Adj KHR,Refund Rounding Adj USD,Refund Rounding Adj KHR,Status,Cashier,Event,Return ID';
      const rows = [
        ...sales.map(sale => {
          const settlementCurrency = sale.settlementCurrency || 'USD';
          const payable = new Decimal(sale.payableAmount ?? sale.total).toFixed(settlementCurrency === 'KHR' ? 0 : 2);
          const settleAdjUsd = (sale.changeCurrency || 'USD') === 'USD'
            ? new Decimal(sale.settlementRoundingAdjustment || 0).toFixed(4)
            : '0.0000';
          const settleAdjKhr = sale.changeCurrency === 'KHR'
            ? new Decimal(sale.settlementRoundingAdjustment || 0).toFixed(4)
            : '0.0000';
          const invStatus = sale.invoiceStatus || 'NEW';
          const activeNet = invStatus === 'RETURN' ? '0.00' : new Decimal(sale.total).toFixed(2);
          return {
            date: sale.createdAt,
            columns: [
              sale.referenceNo, sale.createdAt.toISOString(), csvText(sale.customerName), csvText(sale.paymentMethod),
              invStatus,
              sale.replacesSaleId ? String(sale.replacesSaleId) : '',
              sale.replacedBySaleId ? String(sale.replacedBySaleId) : '',
              new Decimal(sale.transferredPaymentUsd || 0).toFixed(2),
              new Decimal(sale.additionalPaymentUsd ?? sale.amountPaid).toFixed(2),
              settlementCurrency, payable,
              new Decimal(sale.total).toFixed(2), '0.00', activeNet,
              '', '',
              new Decimal(sale.khrRoundingAdjustment || 0).toFixed(2),
              settleAdjUsd,
              settleAdjKhr,
              '0.0000',
              '0.0000',
              sale.saleStatus, csvText(sale.cashierName), invStatus === 'RETURN' ? 'ExchangeReturn' : (sale.replacesSaleId ? 'ExchangeNew' : 'Sale'), '',
            ],
          };
        }),
        ...refunds.map(refund => {
          const payoutCurrency = refund.payoutCurrency || 'USD';
          const payoutAmount = new Decimal(refund.payoutAmount ?? refund.amount).toFixed(payoutCurrency === 'KHR' ? 0 : 2);
          const refundAdjUsd = payoutCurrency === 'USD'
            ? new Decimal(refund.refundRoundingAdjustment || 0).toFixed(4)
            : '0.0000';
          const refundAdjKhr = payoutCurrency === 'KHR'
            ? new Decimal(refund.refundRoundingAdjustment || 0).toFixed(4)
            : '0.0000';
          return {
            date: refund.date,
            columns: [
              refund.reference, refund.date.toISOString(), csvText(refund.customer), csvText(refund.payment),
              'HISTORICAL_REFUND', '', '', '0.00', '0.00',
              refund.settlementCurrency || 'USD', '',
              '0.00', new Decimal(refund.amount).toFixed(2), new Decimal(refund.amount).negated().toFixed(2),
              payoutCurrency, payoutAmount,
              '0.00', '0.0000', '0.0000',
              refundAdjUsd,
              refundAdjKhr,
              'refund', csvText(refund.cashier), 'Refund', String(refund.id),
            ],
          };
        }),
      ].sort((left, right) => right.date.getTime() - left.date.getTime());
      csvContent = [header, ...rows.map(row => row.columns.join(','))].join('\n');
    } else if (type === 'inventory') {
      const products = await this.productRepo.find({
        where: { isActive: true },
        order: { id: 'ASC' },
      });
      const snapshotHeader = `# Inventory Current Snapshot as of ${new Date().toISOString()}`;
      const header = 'SKU,Name,Unit,Price USD,Cost USD,Stock,Alert Quantity,Type';
      const lines = products.map((p) =>
        [
          csvText(p.code),
          csvText(p.name),
          csvText(p.unit),
          Number(p.price).toFixed(2),
          Number(p.cost).toFixed(2),
          new Decimal(p.stock).toFixed(4),
          new Decimal(p.alertQuantity).toFixed(4),
          p.isService ? 'Service' : 'Physical',
        ].join(','),
      );
      csvContent = [snapshotHeader, header, ...lines].join('\n');
    } else {
      const qb = this.movementRepo
        .createQueryBuilder('m')
        .leftJoinAndSelect('m.product', 'product')
        .where('m.movementType LIKE :prefix', { prefix: 'adjustment_%' })
        .orderBy('m.createdAt', 'DESC');
      dateFilter(qb, businessDateRange(from, to));
      const rows = await qb.getMany();
      const header =
        'Reference,Date,SKU,Product,Type,Quantity,Unit,Reason,Actor,Reversed';
      const lines = rows.map((m) =>
        [
          m.referenceNo,
          m.createdAt.toISOString(),
          csvText(m.product?.code),
          csvText(m.product?.name),
          m.movementType.replace('adjustment_', ''),
          new Decimal(m.quantity).toFixed(4),
          csvText(m.unit),
          csvText(m.reason),
          csvText(m.actorName),
          m.isReversed ? 'Yes' : 'No',
        ].join(','),
      );
      csvContent = [header, ...lines].join('\n');
    }

    const saved = await this.exportRepo.save(
      this.exportRepo.create({
        reportType: type,
        filtersJson: JSON.stringify({ from: from || null, to: to || null }),
        filename,
        csvContent,
        actorId: actor.id,
        actorName: actor.name,
      }),
    );

    return {
      id: saved.id,
      report_type: saved.reportType,
      filename: saved.filename,
      created_at: saved.createdAt.toISOString(),
      csv_content: saved.csvContent,
    };
  }

  async listExports() {
    const rows = await this.exportRepo.find({
      order: { createdAt: 'DESC' },
      take: 50,
    });
    return rows.map((e) => ({
      id: e.id,
      report_type: e.reportType,
      filename: e.filename,
      filters: JSON.parse(e.filtersJson || '{}'),
      actor_name: e.actorName,
      created_at: e.createdAt.toISOString(),
    }));
  }

  async downloadExport(id: number) {
    const exp = await this.exportRepo.findOne({ where: { id } });
    if (!exp) throw new NotFoundException('Export not found');
    return exp;
  }
}
