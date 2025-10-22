import { Injectable, Logger, BadRequestException } from '@nestjs/common';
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
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  /**
   * 🌱 Plant a new tree for a user
   */
  async plantTree(userId: number, dto: CreateTreeDto): Promise<Tree> {
    const { species, latitude, longitude, dateOfPlanting, imageUrl } = dto;

    if (!latitude || !longitude) {
      throw new BadRequestException('Latitude and longitude are required');
    }

    const tree = this.treeRepository.create({
      user: { id: userId } as User,
      species: Array.isArray(species) ? (species as string[]).join(',') : species,
      latitude: parseFloat(latitude as any),
      longitude: parseFloat(longitude as any),
      dateOfPlanting: new Date(dateOfPlanting),
      imageUrl: imageUrl || null,
    });

    this.logger.log(`🌳 Planting tree for user ${userId}: ${tree.species}`);
    return await this.treeRepository.save(tree);
  }

  /**
   * 🌲 Get all trees planted by a specific user
   */
  async getMyTrees(userId: number): Promise<Tree[]> {
    this.logger.log(`Fetching trees for user ${userId}`);

    return await this.treeRepository
      .createQueryBuilder('tree')
      .where('tree.user_id = :userId', { userId })
      .orderBy('tree.dateOfPlanting', 'DESC')
      .getMany();
  }

  /**
   * 🏆 Get leaderboard ranked by number of trees planted (Oracle-safe)
   */
  async getLeaderboard(): Promise<
    Array<{ rank: number; userId: number; username: string; treeCount: number }>
  > {
    this.logger.log('Generating tree planting leaderboard...');
    // Aggregate counts directly from the physical "trees" table to avoid
    // Oracle identifier quoting/name mismatches which can make joins fail.
    const countsSql = `
      SELECT "user_id" AS "userId", COUNT("id") AS "treeCount"
      FROM "trees"
      WHERE "user_id" IS NOT NULL
      GROUP BY "user_id"
      ORDER BY "treeCount" DESC
    `;

    const counts: Array<{ userId: number; treeCount: number }> = await this.treeRepository.query(countsSql);

    this.logger.debug(`Leaderboard counts: ${JSON.stringify(counts)}`);

    const results = [] as Array<{ rank: number; userId: number; username: string; treeCount: number }>;
    for (let i = 0; i < counts.length; i++) {
      const row = counts[i];
      const userId = parseInt(row.userId as any, 10);
      // load user via repository (respects TypeORM mapping)
      const user = await this.userRepository.findOne({ where: { id: userId } });
      results.push({
        rank: i + 1,
        userId,
        username: user ? (user.fullname || user.email) : `user_${userId}`,
        treeCount: parseInt((row.treeCount as any) || '0', 10),
      });
    }

    return results;
  }
}
