import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn } from 'typeorm';
import { Tree } from '../trees/tree.entity';
import { Group } from '../groups/group.entity';

@Entity({ name: 'users' })
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'varchar', length: 255 })
  fullname: string;

  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @Column({ type: 'varchar', length: 255 })
  password: string;

  @Column({ type: 'varchar', length: 50, default: 'user' })
  role: string; // 'user' | 'admin' | 'superadmin'

  // Oracle does not have boolean, use number: 0 = false, 1 = true
  @Column({ type: 'number', default: 0 })
  isApprovedAdmin: number;

  // Optional relation to a group
  @Column({ name: 'group_id', type: 'number', nullable: true })
  groupId?: number | null;

  @ManyToOne(() => Group, (group) => group.members, { nullable: true })
  @JoinColumn({ name: 'group_id' }) // Ensure JoinColumn references the correct column
  group?: Group | null;

  @OneToMany(() => Tree, (tree) => tree.user)
  trees: Tree[];
}
