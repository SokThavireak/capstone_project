import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { Category } from './category.entity';
import { Color } from './color.entity';

@Entity('products')
export class Product {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  code: string;

  @Column()
  name: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  price: string;

  @Column({ type: 'decimal', precision: 12, scale: 4, default: '0.0000' })
  cost: string;

  @Column({ default: 'm' })
  unit: string;

  @Column({ name: 'purchase_unit_id', type: 'int', nullable: true })
  purchaseUnitId: number | null;

  @Column({ name: 'sale_unit_id', type: 'int', nullable: true })
  saleUnitId: number | null;

  @Column({ name: 'category_id', type: 'int', nullable: true })
  categoryId: number | null;

  @ManyToOne(() => Category, { nullable: true, eager: true })
  @JoinColumn({ name: 'category_id' })
  category: Category | null;

  @Column({ name: 'color_id', type: 'int', nullable: true })
  colorId: number | null;

  @ManyToOne(() => Color, { nullable: true, eager: true })
  @JoinColumn({ name: 'color_id' })
  color: Color | null;

  @Column({ type: 'text', default: '' })
  image: string;

  @Column({ name: 'is_pinned', default: false })
  isPinned: boolean;

  @Column({ name: 'is_service', default: false })
  isService: boolean;

  @Column({ type: 'decimal', precision: 14, scale: 4, default: '0.0000' })
  stock: string;

  @Column({
    name: 'alert_quantity',
    type: 'decimal',
    precision: 14,
    scale: 4,
    default: '0.0000',
  })
  alertQuantity: string;

  @Column({ name: 'barcode_type_id', type: 'int', nullable: true })
  barcodeTypeId: number | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
