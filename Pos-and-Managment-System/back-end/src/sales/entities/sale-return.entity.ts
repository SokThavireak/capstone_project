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

  @Column({ type: 'text', default: '' })
  reason: string;

  @Column({ name: 'actor_id', type: 'int', nullable: true })
  actorId: number | null;

  @Column({ name: 'actor_name' })
  actorName: string;

  @OneToMany(() => SaleReturnLine, (l) => l.saleReturn, {
    cascade: true,
    eager: true,
  })
  lines: SaleReturnLine[];

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
