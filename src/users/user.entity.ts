import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Tree } from '../trees/tree.entity';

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

  @OneToMany(() => Tree, (tree) => tree.user)
  trees: Tree[];
}
