import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('activity_logs')
@Index('idx_activity_logs_created_at', ['createdAt'])
@Index('idx_activity_logs_action', ['action'])
@Index('idx_activity_logs_outcome', ['outcome'])
@Index('idx_activity_logs_entity', ['entityType', 'entityId'])
@Index('idx_activity_logs_actor_id', ['actorId'])
export class ActivityLog {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'event_id', type: 'uuid', unique: true, nullable: true })
  eventId: string | null;

  @Column({ name: 'actor_id', type: 'int', nullable: true })
  actorId: number | null;

  @Column({ name: 'user_name' })
  userName: string;

  @Column({ name: 'actor_role', type: 'varchar', length: 32, nullable: true })
  actorRole: string | null;

  @Column()
  action: string;

  @Column({ name: 'entity_type', type: 'varchar', length: 64, nullable: true })
  entityType: string | null;

  @Column({ name: 'entity_id', type: 'varchar', length: 128, nullable: true })
  entityId: string | null;

  @Column({ type: 'varchar', length: 32, default: 'success' })
  outcome: string; // 'success' | 'denied' | 'failed'

  @Column({ name: 'reason_code', type: 'varchar', length: 64, nullable: true })
  reasonCode: string | null;

  @Column({ name: 'request_id', type: 'varchar', length: 64, nullable: true })
  requestId: string | null;

  @Column({ type: 'text' })
  description: string;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, any> | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
