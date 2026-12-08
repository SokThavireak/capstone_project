import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('user_groups')
export class UserGroup {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ unique: true })
  code: string; // 'ADMIN' | 'CASHIER' | 'AUDITOR'

  @Column({ default: '' })
  description: string;

  @Column({ default: 1 })
  status: number; // 1 = active, 0 = inactive
}
