import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import * as oracledb from 'oracledb';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AdminApplication } from './admin-application.entity';
import { User } from '../users/user.entity';
import { UsersService } from '../users/users.service';

@Injectable()
export class AdminsService {
  constructor(
    @InjectRepository(AdminApplication)
    private readonly appRepo: Repository<AdminApplication>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    private readonly usersService: UsersService,
  ) {}

  async applyForAdmin(userId: number) {
    // Check if user exists using usersService
    const user = await this.usersService.findById(userId);
    if (!user) throw new NotFoundException('User not found');

    // Start transaction
    const queryRunner = this.appRepo.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Check for existing pending application
      const existing = await queryRunner.query(
        `SELECT "id", "status", "appliedAt" 
         FROM "admin_applications" 
         WHERE "user_id" = :1 
         AND "status" = 'pending'
         FOR UPDATE`,
        [userId]
      );

      if (existing && existing.length > 0) {
        return existing[0];
      }

      // Insert new application using simpler query without RETURNING
      const result = await queryRunner.query(
        `INSERT INTO "admin_applications" ("user_id", "status", "appliedAt") 
         VALUES (:1, 'pending', CURRENT_TIMESTAMP)`,
        [userId]
      );

      // Get the inserted application
      const newApp = await queryRunner.query(
        `SELECT "id", "status", "appliedAt" 
         FROM "admin_applications" 
         WHERE "user_id" = :1 
         AND "status" = 'pending'
         ORDER BY "appliedAt" DESC`,
        [userId]
      );

      await queryRunner.commitTransaction();

      if (!newApp || newApp.length === 0) {
        throw new Error('Failed to retrieve newly created application');
      }

      return {
        id: newApp[0].ID,
        userId: userId,
        status: newApp[0].STATUS,
        appliedAt: newApp[0].APPLIEDAT
      };

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async listApplications(requesterId: number) {
    const requester = await this.usersService.findById(requesterId);
    if (!requester) throw new NotFoundException('Requester not found');
    if (requester.role !== 'superadmin') throw new ForbiddenException('Only superadmin can list applications');

    // Use raw query to get applications with user and reviewer details
    const applications = await this.appRepo.query(
      `SELECT 
        a."id",
        a."status",
        a."appliedAt",
        a."reviewedAt",
        u."id" as "userId",
        u."fullname" as "userName",
        u."email" as "userEmail",
        r."id" as "reviewerId",
        r."fullname" as "reviewerName"
       FROM "admin_applications" a
       JOIN "users" u ON u."id" = a."user_id"
       LEFT JOIN "users" r ON r."id" = a."reviewedById"
       ORDER BY a."appliedAt" DESC`
    );

    return applications.map(app => ({
      id: app.ID,
      status: app.STATUS,
      appliedAt: app.APPLIEDAT,
      reviewedAt: app.REVIEWEDAT,
      user: {
        id: app.USERID,
        fullName: app.USERNAME,
        email: app.USEREMAIL
      },
      reviewedBy: app.REVIEWERID ? {
        id: app.REVIEWERID,
        fullName: app.REVIEWERNAME
      } : null
    }));
  }

  async reviewApplication(superAdminId: number, appId: number, approve: boolean) {
    console.log('Reviewing application - superAdminId:', superAdminId);
    const reviewer = await this.usersService.findById(superAdminId);
    console.log('Found reviewer:', reviewer);
    if (!reviewer) throw new NotFoundException('Reviewer not found');
    console.log('Checking reviewer role:', reviewer.role);
    if (reviewer.role !== 'superadmin') throw new ForbiddenException('Only superadmin can review applications');

    // Start transaction
    const queryRunner = this.appRepo.manager.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Lock the application row
      const appResult = await queryRunner.query(
        `SELECT a."id", a."user_id", a."status" 
         FROM "admin_applications" a 
         WHERE a."id" = :appId
         FOR UPDATE`,
        [appId]
      );

      if (!appResult || appResult.length === 0) {
        throw new NotFoundException('Application not found');
      }

      const app = appResult[0];

      // Check if application is already reviewed
      console.log('Application status:', app);
      const status = app.STATUS || app.status;
      if (status !== 'pending') {
        throw new BadRequestException('Application has already been reviewed');
      }

      const now = new Date();
      
      // Update application status using array binding
      await queryRunner.query(
        `UPDATE "admin_applications" 
         SET "status" = :1,
             "reviewedById" = :2,
             "reviewedAt" = :3
         WHERE "id" = :4`,
        [approve ? 'approved' : 'rejected', superAdminId, now, appId]
      );

      if (approve) {
        // Mark user as approved admin with proper parameter binding
        await queryRunner.query(
          `UPDATE "users" 
           SET "isApprovedAdmin" = 1, 
               "role" = 'admin' 
           WHERE "id" = :1`,
          [app.USER_ID]
        );
      }

      await queryRunner.commitTransaction();

      // Return updated application info
      const updatedApp = await queryRunner.query(
        `SELECT 
           a."id",
           a."status",
           a."reviewedAt",
           u."fullname" as "userName",
           r."fullname" as "reviewerName"
         FROM "admin_applications" a
         JOIN "users" u ON u."id" = a."user_id"
         LEFT JOIN "users" r ON r."id" = a."reviewedById"
         WHERE a."id" = :appId`,
        [appId]
      );

      return updatedApp[0];

    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
