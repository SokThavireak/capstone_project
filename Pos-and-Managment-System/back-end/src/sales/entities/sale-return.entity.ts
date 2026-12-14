import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SaleReturnLine } from './sale-return-line.entity';

@Entity('sale_returns')
export class SaleReturn {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'sale_id' })
  saleId: number;

  @Column({ name: 'reference_no' })
  referenceNo: string;

  @Column({ name: 'total_refund', type: 'decimal', precision: 12, scale: 4 })
  totalRefund: string;

  @Column({ name: 'payout_currency', type: 'varchar', length: 8, default: 'USD' })
  payoutCurrency: 'USD' | 'KHR';

  @Column({ name: 'payout_amount', type: 'decimal', precision: 14, scale: 4, nullable: true })
  payoutAmount: string | null;

  @Column({ name: 'refund_rounding_adjustment', type: 'decimal', precision: 14, scale: 4, default: '0.0000' })
  refundRoundingAdjustment: string;

  @Column({ type: 'text', default: '' })
  reason: string;

  @Column({ name: 'actor_id', type: 'int', nullable: true })
  actorId: number | null;

  @Column({ name: 'actor_name' })
  actorName: string;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 128, nullable: true })
  idempotencyKey: string | null;

  @Column({ name: 'payload_hash', type: 'varchar', length: 64, nullable: true })
  payloadHash: string | null;

  @OneToMany(() => SaleReturnLine, (l) => l.saleReturn, {
    cascade: true,
    eager: true,
  })
  lines: SaleReturnLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
