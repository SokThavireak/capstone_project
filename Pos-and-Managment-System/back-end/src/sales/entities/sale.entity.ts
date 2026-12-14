import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SaleLine } from './sale-line.entity';

@Entity('sales')
@Index('idx_sales_cashier_idempotency', ['cashierId', 'idempotencyKey'], { unique: true })
export class Sale {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'reference_no', unique: true })
  referenceNo: string;

  @Column({ name: 'idempotency_key', type: 'varchar', nullable: true })
  idempotencyKey: string | null;

  @Column({ name: 'payload_hash', type: 'varchar', length: 64, nullable: true })
  payloadHash: string | null;

  @Column({ name: 'order_type', default: 'direct' })
  orderType: string; // 'direct' | 'tailoring'

  @Column({ name: 'pickup_date', type: 'varchar', nullable: true })
  pickupDate: string | null;

  @Column({ name: 'tailoring_note', type: 'text', nullable: true })
  tailoringNote: string | null;

  @Column({ type: 'decimal', precision: 12, scale: 4 })
  subtotal: string;

  @Column({ name: 'item_discounts', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  itemDiscounts: string;

  @Column({ name: 'global_discount', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  globalDiscount: string;

  @Column({ name: 'global_discount_type', default: 'percent' })
  globalDiscountType: string;

  @Column({ type: 'decimal', precision: 12, scale: 4 })
  total: string;

  @Column({ name: 'exchange_rate', type: 'decimal', precision: 12, scale: 4, default: '4100.0000' })
  exchangeRate: string;

  @Column({ name: 'total_khr', type: 'bigint', default: '0' })
  totalKHR: string;

  @Column({ name: 'raw_total_khr', type: 'decimal', precision: 14, scale: 2, nullable: true })
  rawTotalKhr: string | null;

  @Column({ name: 'khr_rounding_adjustment', type: 'decimal', precision: 10, scale: 2, default: '0.00' })
  khrRoundingAdjustment: string;

  @Column({ name: 'cash_tendered_usd', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  cashTenderedUsd: string;

  @Column({ name: 'cash_tendered_khr', type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  cashTenderedKhr: string;

  @Column({ name: 'change_usd', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  changeUsd: string;

  @Column({ name: 'change_khr', type: 'decimal', precision: 14, scale: 2, default: '0.00' })
  changeKhr: string;

  @Column({ name: 'change_currency', type: 'varchar', length: 8, default: 'USD' })
  changeCurrency: string;

  @Column({ name: 'settlement_currency', type: 'varchar', length: 8, default: 'USD' })
  settlementCurrency: string;

  @Column({ name: 'payable_amount', type: 'decimal', precision: 14, scale: 2, nullable: true })
  payableAmount: string | null;

  @Column({ name: 'settlement_rounding_adjustment', type: 'decimal', precision: 10, scale: 4, default: '0.0000' })
  settlementRoundingAdjustment: string;

  @Column({ name: 'amount_paid', type: 'decimal', precision: 12, scale: 4 })
  amountPaid: string;

  @Column({ name: 'returned_total', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  returnedTotal: string;

  @Column({ name: 'sale_status', default: 'completed' })
  saleStatus: string;

  @Column({ name: 'invoice_status', type: 'varchar', length: 16, default: 'NEW' })
  invoiceStatus: 'NEW' | 'RETURN';

  @Column({ name: 'replaces_sale_id', type: 'int', nullable: true })
  replacesSaleId: number | null;

  @Column({ name: 'replaced_by_sale_id', type: 'int', nullable: true })
  replacedBySaleId: number | null;

  @Column({ name: 'transferred_payment_usd', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  transferredPaymentUsd: string;

  @Column({ name: 'additional_payment_usd', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  additionalPaymentUsd: string;

  @Column({ name: 'return_reason', type: 'text', nullable: true })
  returnReason: string | null;

  @Column({ name: 'returned_by_id', type: 'int', nullable: true })
  returnedById: number | null;

  @Column({ name: 'returned_by_name', type: 'varchar', nullable: true })
  returnedByName: string | null;

  @Column({ name: 'returned_at', type: 'timestamptz', nullable: true })
  returnedAt: Date | null;

  @Column({ name: 'fulfillment_status', default: 'completed' })
  fulfillmentStatus: string;

  @Column({ name: 'payment_status', default: 'paid' })
  paymentStatus: string;

  @Column({ name: 'payment_method', default: 'cash' })
  paymentMethod: string;

  @Column({ name: 'khqr_confirmed', default: false })
  khqrConfirmed: boolean;

  @Column({ name: 'customer_name', default: 'Walk-in Customer' })
  customerName: string;

  @Column({ name: 'customer_phone', default: '' })
  customerPhone: string;

  @Column({ name: 'cashier_id', type: 'int', nullable: true })
  cashierId: number | null;

  @Column({ name: 'cashier_name', default: 'Staff' })
  cashierName: string;

  @OneToMany(() => SaleLine, (line) => line.sale, { cascade: true, eager: true })
  items: SaleLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
