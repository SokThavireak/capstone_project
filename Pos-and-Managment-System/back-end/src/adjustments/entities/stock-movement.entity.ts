import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Product } from '../../catalog/entities/product.entity';

@Entity('stock_movements')
export class StockMovement {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'reference_no' })
  referenceNo: string;

  @Column({ name: 'product_id' })
  productId: number;

  @ManyToOne(() => Product, { eager: true })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @Column({ default: 'm' })
  unit: string;

  @Column({ type: 'decimal', precision: 14, scale: 4 })
  quantity: string; // signed: positive for addition/return, negative for sale/damage/loss

  @Column({ name: 'movement_type' })
  movementType: string; // 'sale' | 'return' | 'adjustment_addition' | 'adjustment_damage' | 'adjustment_loss' | 'adjustment_reversal'

  @Column({ type: 'text', default: '' })
  reason: string;

  @Column({ name: 'actor_id', type: 'int', nullable: true })
  actorId: number | null;

  @Column({ name: 'actor_name' })
  actorName: string;

  @Column({ name: 'reversed_movement_id', type: 'int', nullable: true, unique: true })
  reversedMovementId: number | null;

  @Column({ name: 'is_reversed', default: false })
  isReversed: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
