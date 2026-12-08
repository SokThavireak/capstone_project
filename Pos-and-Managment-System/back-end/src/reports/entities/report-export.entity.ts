import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('report_exports')
export class ReportExport {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'report_type' })
  reportType: string; // 'sales' | 'inventory' | 'adjustments'

  @Column({ name: 'filters_json', type: 'text', default: '{}' })
  filtersJson: string;

  @Column()
  filename: string;

  @Column({ name: 'csv_content', type: 'text' })
  csvContent: string;

  @Column({ name: 'actor_id', type: 'int', nullable: true })
  actorId: number | null;

  @Column({ name: 'actor_name' })
  actorName: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
