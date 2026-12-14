import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';

export type RefundRequestStatus =
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'STALE'
  | 'REJECTED'
  | 'COMPLETED'
  | 'CANCELLED';

@Entity('refund_requests')
export class RefundRequest {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'sale_id' })
  saleId: number;

  @Column({ name: 'reference_no' })
  referenceNo: string;

  @Column({ name: 'requested_by_id' })
  requestedById: number;

  @Column({ name: 'requested_by_name' })
  requestedByName: string;

  @Column({ name: 'approved_by_id', type: 'int', nullable: true })
  approvedById: number | null;

  @Column({ name: 'approved_by_name', type: 'varchar', nullable: true })
  approvedByName: string | null;

  @Column({ name: 'approved_at', type: 'timestamptz', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'rejected_by_id', type: 'int', nullable: true })
  rejectedById: number | null;

  @Column({ name: 'rejected_by_name', type: 'varchar', nullable: true })
  rejectedByName: string | null;

  @Column({ name: 'rejected_at', type: 'timestamptz', nullable: true })
  rejectedAt: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  @Column({ type: 'varchar', length: 32, default: 'PENDING_APPROVAL' })
  status: RefundRequestStatus;

  @Column({ name: 'items_json', type: 'jsonb' })
  itemsJson: Array<{ sale_line_id: number; quantity: number }>;

  @Column({ name: 'authorized_amount', type: 'decimal', precision: 12, scale: 4 })
  authorizedAmount: string;

  @Column({ name: 'payout_currency', type: 'varchar', length: 8, default: 'USD' })
  payoutCurrency: 'USD' | 'KHR';

  @Column({ name: 'authorized_payout_amount', type: 'decimal', precision: 14, scale: 4, nullable: true })
  authorizedPayoutAmount: string | null;

  @Column({ name: 'refund_rounding_adjustment', type: 'decimal', precision: 14, scale: 4, default: '0.0000' })
  refundRoundingAdjustment: string;

  @Column({ type: 'text', default: '' })
  reason: string;

  @Column({ name: 'idempotency_key', type: 'varchar', length: 128 })
  idempotencyKey: string;

  @Column({ name: 'payload_hash', type: 'varchar', length: 64 })
  payloadHash: string;

  @Column({ name: 'sale_return_id', type: 'int', nullable: true })
  saleReturnId: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
