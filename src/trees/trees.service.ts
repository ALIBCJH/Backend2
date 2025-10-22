import { Injectable, Logger, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Tree } from './tree.entity';
import { CreateTreeDto } from './dto/create-tree.dto';
import { User } from '../users/user.entity';

@Injectable()
export class TreesService {
	private readonly logger = new Logger(TreesService.name);

	constructor(
		@InjectRepository(Tree)
		private readonly treeRepository: Repository<Tree>,
	) {}

	async plantTree(userId: number, dto: CreateTreeDto): Promise<Tree> {
		const { species, latitude, longitude, dateOfPlanting, imageUrl } = dto;

		if (!latitude || !longitude) throw new BadRequestException('Latitude and longitude are required');

		const tree = this.treeRepository.create({
			user: { id: userId } as User,
			latitude: parseFloat(latitude as any),
			longitude: parseFloat(longitude as any),
			species: Array.isArray(species) ? (species as string[]).join(',') : (species as string),
			dateOfPlanting: new Date(dateOfPlanting),
			imageUrl: imageUrl || null,
		});

		this.logger.log(`Planting tree for user ${userId}: ${tree.species}`);
		return this.treeRepository.save(tree);
	}

	async getMyTrees(userId: number): Promise<Tree[]> {
		return this.treeRepository.find({ where: { user: { id: userId } }, order: { dateOfPlanting: 'DESC' } });
	}

	async getLeaderboard(): Promise<Array<{ userId: number; username: string; treeCount: number }>> {
		// Aggregate tree counts per user
		const qb = this.treeRepository.createQueryBuilder('tree')
			.select('tree.user_id', 'userId')
			.addSelect('COUNT(tree.id)', 'treeCount')
			.innerJoin('users', 'u', 'u.id = tree.user_id')
			.addSelect("u.fullname", 'username')
			.groupBy('tree.user_id')
			.addGroupBy('u.fullname')
			.orderBy('treeCount', 'DESC');

		const rows = await qb.getRawMany();

		return rows.map(r => ({ userId: parseInt(r.USERID, 10) || parseInt(r.userId, 10), username: r.USERNAME || r.username, treeCount: parseInt(r.TREECOUNT || r.treeCount, 10) }));
	}
}
