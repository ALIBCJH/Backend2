import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity('groups')
export class Group {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar2', length: 255, unique: true })
  name: string;

  @Column({ type: 'varchar2', length: 1000, nullable: true })
  description?: string;

  // The user who created this group (nullable for legacy data)
  @ManyToOne(() => User, { nullable: true })
  @JoinColumn({ name: 'createdById' })
  createdBy?: User;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  createdAt: Date;

  @Column({ type: 'number', name: '"maxMembers"', default: 200 })
  maxMembers: number;

  // Users who belong to this group
  @OneToMany(() => User, (user) => user.group)
  members: User[];
}
