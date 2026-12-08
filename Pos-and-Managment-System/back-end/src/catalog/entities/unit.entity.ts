import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('units')
export class Unit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  name: string;

  @Column({ unique: true })
  code: string;

  @Column({ name: 'base_unit_id', type: 'int', nullable: true })
  baseUnitId: number | null;

  @Column({
    name: 'conversion_factor',
    type: 'decimal',
    precision: 12,
    scale: 4,
    default: '1.0000',
  })
  conversionFactor: string;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
