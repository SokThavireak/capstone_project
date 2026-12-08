import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Sale } from './sale.entity';

@Entity('sale_lines')
export class SaleLine {
  @PrimaryGeneratedColumn()
  id: number; // saleLineId

  @Column({ name: 'sale_id' })
  saleId: number;

  @ManyToOne(() => Sale, (sale) => sale.items, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sale_id' })
  sale: Sale;

  @Column({ name: 'product_id' })
  productId: number;

  @Column({ name: 'product_code' })
  productCode: string;

  @Column()
  name: string;

  @Column({ default: 'm' })
  unit: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  cost: string;

  @Column({ type: 'decimal', precision: 12, scale: 4 })
  price: string;

  @Column({ type: 'decimal', precision: 14, scale: 4 })
  quantity: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  discount: string;

  @Column({ name: 'discount_type', default: 'percent' })
  discountType: string;

  @Column({ name: 'line_discount_amount', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  lineDiscountAmount: string;

  @Column({ name: 'order_discount_allocated', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  orderDiscountAllocated: string;

  @Column({ name: 'net_line_total', type: 'decimal', precision: 12, scale: 4 })
  netLineTotal: string;

  @Column({ name: 'returned_quantity', type: 'decimal', precision: 14, scale: 4, default: '0.0000' })
  returnedQuantity: string;

  @Column({ name: 'refunded_amount', type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  refundedAmount: string;

  @Column({ name: 'color_name', default: '' })
  colorName: string;

  @Column({ name: 'color_code', default: '' })
  colorCode: string;

  @Column({ name: 'is_service', default: false })
  isService: boolean;
}
