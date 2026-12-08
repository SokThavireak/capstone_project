import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SaleReturn } from './sale-return.entity';

@Entity('sale_return_lines')
export class SaleReturnLine {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'sale_return_id' })
  saleReturnId: number;

  @ManyToOne(() => SaleReturn, (r) => r.lines, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sale_return_id' })
  saleReturn: SaleReturn;

  @Column({ name: 'sale_line_id' })
  saleLineId: number;

  @Column({ name: 'product_id' })
  productId: number;

  @Column({ type: 'decimal', precision: 14, scale: 4 })
  quantity: string;

  @Column({ name: 'refund_amount', type: 'decimal', precision: 12, scale: 4 })
  refundAmount: string;
}
