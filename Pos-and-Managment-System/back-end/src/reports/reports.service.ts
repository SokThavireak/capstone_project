import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import Decimal from 'decimal.js';
import { Sale } from '../sales/entities/sale.entity';
import { Product } from '../catalog/entities/product.entity';
import { StockMovement } from '../adjustments/entities/stock-movement.entity';
import { ReportExport } from './entities/report-export.entity';
import { User } from '../users/entities/user.entity';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Sale) private readonly saleRepo: Repository<Sale>,
    @InjectRepository(Product) private readonly productRepo: Repository<Product>,
    @InjectRepository(StockMovement)
    private readonly movementRepo: Repository<StockMovement>,
    @InjectRepository(ReportExport)
    private readonly exportRepo: Repository<ReportExport>,
  ) {}

  async getDashboard(from?: string, to?: string) {
    const qb = this.saleRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.items', 'items')
      .orderBy('s.createdAt', 'DESC');

    if (from) {
      const fromStr = from.length === 10 ? `${from}T00:00:00+07:00` : from;
      qb.andWhere('s.createdAt >= :from', { from: new Date(fromStr) });
    }
    if (to) {
      const toStr = to.length === 10 ? `${to}T23:59:59.999+07:00` : to;
      qb.andWhere('s.createdAt <= :to', { to: new Date(toStr) });
    }

    const sales = await qb.getMany();

    let grossRevenue = new Decimal(0);
    let refundsTotal = new Decimal(0);
    let totalCost = new Decimal(0);

    for (const s of sales) {
      grossRevenue = grossRevenue.plus(s.total);
      refundsTotal = refundsTotal.plus(s.returnedTotal);
      for (const l of s.items || []) {
        const netQty = new Decimal(l.quantity).minus(l.returnedQuantity);
        totalCost = totalCost.plus(new Decimal(l.cost).times(netQty));
      }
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
      sales_count: sales.length,
      recent_sales: sales.slice(0, 10).map((s) => ({
        id: s.id,
        reference_no: s.referenceNo,
        customer_name: s.customerName,
        total: Number(s.total),
        returned_total: Number(s.returnedTotal),
        payment_method: s.paymentMethod,
        sale_status: s.saleStatus,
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
      const qb = this.saleRepo
        .createQueryBuilder('s')
        .orderBy('s.createdAt', 'DESC');
      if (from) qb.andWhere('s.createdAt >= :from', { from: new Date(from) });
      if (to) {
        const toDate = new Date(to);
        if (to.length === 10) toDate.setUTCHours(23, 59, 59, 999);
        qb.andWhere('s.createdAt <= :to', { to: toDate });
      }
      const rows = await qb.getMany();
      const header =
        'Reference,Date,Customer,Payment Method,Total USD,Refunded USD,Net USD,Status,Cashier';
      const lines = rows.map((s) => {
        const net = new Decimal(s.total).minus(s.returnedTotal).toFixed(2);
        return [
          s.referenceNo,
          s.createdAt.toISOString(),
          `"${(s.customerName || '').replace(/"/g, '""')}"`,
          s.paymentMethod,
          Number(s.total).toFixed(2),
          Number(s.returnedTotal).toFixed(2),
          net,
          s.saleStatus,
          `"${(s.cashierName || '').replace(/"/g, '""')}"`,
        ].join(',');
      });
      csvContent = [header, ...lines].join('\n');
    } else if (type === 'inventory') {
      const products = await this.productRepo.find({
        where: { isActive: true },
        order: { id: 'ASC' },
      });
      const snapshotHeader = `# Inventory Current Snapshot as of ${new Date().toISOString()}`;
      const header = 'SKU,Name,Unit,Price USD,Cost USD,Stock,Alert Quantity,Type';
      const lines = products.map((p) =>
        [
          p.code,
          `"${p.name.replace(/"/g, '""')}"`,
          p.unit,
          Number(p.price).toFixed(2),
          Number(p.cost).toFixed(2),
          Number(p.stock).toFixed(2),
          Number(p.alertQuantity).toFixed(2),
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
      if (from) qb.andWhere('m.createdAt >= :from', { from: new Date(from) });
      if (to) {
        const toDate = new Date(to);
        if (to.length === 10) toDate.setUTCHours(23, 59, 59, 999);
        qb.andWhere('m.createdAt <= :to', { to: toDate });
      }
      const rows = await qb.getMany();
      const header =
        'Reference,Date,SKU,Product,Type,Quantity,Unit,Reason,Actor,Reversed';
      const lines = rows.map((m) =>
        [
          m.referenceNo,
          m.createdAt.toISOString(),
          m.product?.code || '',
          `"${(m.product?.name || '').replace(/"/g, '""')}"`,
          m.movementType.replace('adjustment_', ''),
          Number(m.quantity).toFixed(2),
          m.unit,
          `"${(m.reason || '').replace(/"/g, '""')}"`,
          `"${(m.actorName || '').replace(/"/g, '""')}"`,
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
