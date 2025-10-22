import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn } from 'typeorm';
import { User } from '../users/user.entity';

@Entity({ name: 'trees' })
export class Tree {
	@PrimaryGeneratedColumn()
	id: number;

	@Column({ type: 'varchar', length: 500 })
	species: string;

	@Column({ type: 'number' })
	latitude: number;

	@Column({ type: 'number' })
	longitude: number;

	@Column({ type: 'timestamp' })
	dateOfPlanting: Date;

	@Column({ type: 'varchar', length: 1000, nullable: true })
	imageUrl: string | null;

	// Link to the users table (assumes a `users` table exists)
	@ManyToOne(() => User, (user) => user.trees, { nullable: false, onDelete: 'CASCADE' })
	@JoinColumn({ name: 'user_id' })
	user: User;
}
