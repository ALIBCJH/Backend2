import { Injectable, BadRequestException, NotFoundException, ForbiddenException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Group } from './group.entity';
import { GroupMembership } from './group-membership.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class GroupsService {
  private readonly logger = new Logger(GroupsService.name);

  constructor(
    @InjectRepository(Group)
    private readonly groupRepository: Repository<Group>,
    @InjectRepository(GroupMembership)
    private readonly membershipRepository: Repository<GroupMembership>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly usersService: UsersService,
  ) {}

  async createGroup(creatorId: number, name: string, description?: string) {
    const creator = await this.userRepository.findOne({ where: { id: creatorId } });
    if (!creator) throw new NotFoundException('Creator not found');

    // Only approved admins can create groups
    // isApprovedAdmin is numeric (1 = approved) for Oracle compatibility
    if (creator.isApprovedAdmin !== 1 && creator.role !== 'superadmin') {
      throw new ForbiddenException('Only approved admins can create groups');
    }

    const existing = await this.groupRepository.findOne({ where: { name } });
    if (existing) throw new BadRequestException('Group name already exists');

    const group = this.groupRepository.create({ name, description, createdBy: creator });
    const saved = await this.groupRepository.save(group);
    this.logger.log(`Group ${saved.id} (${saved.name}) created by user ${creator.id} (${creator.email})`);
    return saved;
  }

  async joinGroup(userId: number, groupId: number) {
    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    // Check if group exists using raw query with exact column names from schema
    // First, get table info
    const tableInfo = await this.groupRepository.query(
      'SELECT column_name FROM user_tab_columns WHERE table_name = \'GROUPS\' ORDER BY column_name'
    );
    this.logger.debug('Groups table columns:', tableInfo);

    // Then try the simplified group query
    const groupCheck = await this.groupRepository.query(
      'SELECT * FROM "groups" WHERE "id" = :id',
      [groupId]
    );

    if (!groupCheck || groupCheck.length === 0) {
      // Add debug logging
      this.logger.debug(`Group not found with ID ${groupId}`);
      
      // Query to check if groups table exists and has the expected structure
      const tableInfo = await this.groupRepository.query(
        'SELECT column_name FROM user_tab_columns WHERE table_name = \'groups\' ORDER BY column_name'
      );
      this.logger.debug('Groups table columns:', tableInfo);
      
      throw new NotFoundException('Group not found');
    }

    const group = groupCheck[0];
    this.logger.debug('Found group:', group);

    // Start transaction
    const connection = await this.groupRepository.manager.connection.createQueryRunner();
    await connection.connect();
    await connection.startTransaction();

    try {
      // Check existing membership with lock
      const existingMembership = await connection.query(
        'SELECT "id" FROM "group_memberships" WHERE "user_id" = :userId FOR UPDATE',
        [userId]
      );

      if (existingMembership && existingMembership.length > 0) {
        throw new BadRequestException('User already belongs to a group');
      }

      // britam.com restrictions
      const email = (user.email || '').toLowerCase();
      const isBritam = email.endsWith('@britam.com');
      const groupNameLower = (group.NAME || '').toLowerCase();
      if (isBritam && groupNameLower !== 'britam') {
        throw new ForbiddenException('Users with @britam.com emails can only join the Britam group');
      }
      if (!isBritam && groupNameLower === 'britam') {
        throw new ForbiddenException('Only users with @britam.com emails can join the Britam group');
      }

      // Check member count with explicit alias for Oracle's uppercase convention
      const memberCountResult = await connection.query(
        'SELECT COUNT(*) as "COUNT" FROM "group_memberships" WHERE "group_id" = :groupId',
        [groupId]
      );
      
      const memberCount = parseInt(memberCountResult[0].COUNT);
      const maxMembers = parseInt(group.MAXMEMBERS) || 200;
      
      if (memberCount >= maxMembers) {
        throw new BadRequestException(`Group is full (${maxMembers} members max)`);
      }

      // Insert membership
      await connection.query(
        `INSERT INTO "group_memberships" ("user_id", "group_id", "joinedAt") 
         VALUES (:userId, :groupId, CURRENT_TIMESTAMP)`,
        [userId, groupId]
      );

      // Update user's group reference
      await connection.query(
        'UPDATE "users" SET "group_id" = :groupId WHERE "id" = :userId',
        [groupId, userId]
      );

      await connection.commitTransaction();
      
      this.logger.log(`User ${user.id} (${user.email}) joined group ${group.ID}`);
      return { joined: true };

    } catch (error) {
      await connection.rollbackTransaction();
      this.logger.error(`Failed to join group: ${error.message}`, error.stack);
      throw error;
    } finally {
      await connection.release();
    }
  }

  async removeUserFromGroup(requesterId: number, groupId: number, userIdToRemove: number) {
    const queryRunner = this.groupRepository.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Lock the group row for the duration of this operation
      const group = await queryRunner.manager.findOne(Group, {
        where: { id: groupId },
        relations: ['createdBy'],
        lock: { mode: 'pessimistic_write' }
      });
      if (!group) throw new NotFoundException('Group not found');

      const requester = await this.usersService.findById(requesterId);
      if (!requester) throw new NotFoundException('Requester not found');

      // Check permissions
      const isCreator = group.createdBy && group.createdBy.id === requesterId;
      const isApprovedAdmin = requester.isApprovedAdmin === 1;
      const isSuperAdmin = requester.role === 'superadmin';
      
      if (!isCreator && !isSuperAdmin && !isApprovedAdmin) {
        throw new ForbiddenException('Only group creator, approved admins, or superadmin can remove members');
      }

      // Lock the membership row
      const membership = await queryRunner.manager.findOne(GroupMembership, {
        where: { 
          user: { id: userIdToRemove },
          group: { id: groupId }
        },
        lock: { mode: 'pessimistic_write' }
      });
      
      if (!membership) {
        throw new NotFoundException('User is not a member of this group');
      }

      // Remove membership and update user's group reference
      await queryRunner.manager.remove(GroupMembership, membership);
      await queryRunner.manager.update(User, userIdToRemove, { group: null });

      await queryRunner.commitTransaction();
      
      this.logger.log(`User ${userIdToRemove} removed from group ${groupId} by user ${requesterId}`);
      return { removed: true };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Failed to remove user from group: ${error.message}`, error.stack);
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async listMembers(groupId: number) {
    const group = await this.groupRepository.findOne({ 
      where: { id: groupId },
      relations: ['members']
    });

    if (!group) {
      throw new NotFoundException('Group not found');
    }

    // Get member details with their tree counts using raw SQL for Oracle compatibility
    const sql = `
      SELECT 
        u.id,
        u.fullname,
        u.email,
        COUNT(t.id) as tree_count
      FROM "users" u
      JOIN "group_memberships" gm ON gm.user_id = u.id
      LEFT JOIN "trees" t ON t.user_id = u.id
      WHERE gm.group_id = :groupId
      GROUP BY u.id, u.fullname, u.email
    `;

    const members = await this.userRepository.query(sql, [groupId]);
    
    return members.map(m => ({
      id: m.ID,
      fullName: m.FULLNAME,
      email: m.EMAIL,
      treeCount: parseInt(m.TREE_COUNT) || 0
    }));
  }

  async getGroupLeaderboard() {
    // Use raw SQL for Oracle compatibility with proper quoted identifiers
    const sql = `
      SELECT 
        g."id",
        g."name",
        g."description",
        COUNT(DISTINCT gm.user_id) as member_count,
        COUNT(DISTINCT t.id) as tree_count
      FROM "groups" g
      LEFT JOIN "group_memberships" gm ON gm.group_id = g.id
      LEFT JOIN "trees" t ON t.user_id = gm.user_id
      GROUP BY g.id, g.name, g.description
      ORDER BY COUNT(DISTINCT t.id) DESC,
               COUNT(DISTINCT gm.user_id) DESC
    `;

    const results = await this.groupRepository.query(sql);
    
    return results.map(r => ({
      id: r.ID,
      name: r.NAME,
      description: r.DESCRIPTION,
      memberCount: parseInt(r.MEMBER_COUNT) || 0,
      treeCount: parseInt(r.TREE_COUNT) || 0
    }));
  }

  async checkGroupMembership(userId: number): Promise<any> {
    const sql = `
      SELECT 
        gm."id",
        gm."joinedAt",
        g."id" as group_id,
        g."name" as group_name
      FROM "group_memberships" gm
      JOIN "groups" g ON g."id" = gm."group_id"
      WHERE gm."user_id" = :userId
    `;
    
    const result = await this.membershipRepository.query(sql, [userId]);
    
    if (result.length === 0) {
      return null;
    }

    return {
      id: result[0].ID,
      groupId: result[0].GROUP_ID,
      groupName: result[0].GROUP_NAME,
      joinedAt: result[0].JOINEDAT
    };
  }
}
