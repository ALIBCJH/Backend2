import { Entity, PrimaryGeneratedColumn, ManyToOne, Column } from 'typeorm';
import { User } from '../users/user.entity';

export type AdminApplicationStatus = 'pending' | 'approved' | 'rejected';

@Entity({ name: 'admin_applications' })
export class AdminApplication {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { eager: true })
  user: User;

  @Column({ type: 'varchar', length: 20, default: 'pending' })
  status: AdminApplicationStatus;

  @ManyToOne(() => User, { nullable: true, eager: true })
  reviewedBy?: User;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt?: Date;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  appliedAt: Date;
}
