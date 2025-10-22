import { Module, Logger } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as oracledb from 'oracledb';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/user.entity';
import { Tree } from './trees/tree.entity';
import { Group } from './groups/group.entity';
import { GroupMembership } from './groups/group-membership.entity';
import { AdminApplication } from './admins/admin-application.entity';
import { GroupsModule } from './groups/groups.module';
import { AdminsModule } from './admins/admins.module';

// Import your feature modules
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { PasswordResetModule } from './password-reset/password-reset.module'; // ✅ NEW
import { TreesModule } from './trees/trees.module';

@Module({
  imports: [
    // Load environment variables globally
    ConfigModule.forRoot({
      isGlobal: true,
    }),

    // Configure TypeORM (Oracle). This provides DataSource and repositories
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        type: 'oracle' as const,
        username: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWORD'),
        connectString: `${configService.get<string>('DB_HOST')}:${configService.get<string>('DB_PORT')}/${configService.get<string>('DB_SID')}`,
        synchronize: false,
        logging: false,
  entities: [User, Tree, Group, GroupMembership, AdminApplication],
      }),
    }),

  // App feature modules
  AuthModule,
  UsersModule,
  PasswordResetModule,
  TreesModule,
  // New modules
  GroupsModule,
  AdminsModule,
  ],

  providers: [
    {
      provide: 'ORACLE_POOL',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        const user = configService.get<string>('DB_USER');
        const password = configService.get<string>('DB_PASSWORD');
        const host = configService.get<string>('DB_HOST');
        const port = configService.get<string>('DB_PORT');
        const sid = configService.get<string>('DB_SID');

        if (!user || !password || !host || !port || !sid) {
          throw new Error('❌ Oracle DB credentials are missing in environment variables');
        }

        const connectString = `${host}:${port}/${sid}`;

        // Create a connection pool instead of a single connection
        const pool = await oracledb.createPool({
          user,
          password,
          connectString,
          poolMin: 2,      // minimum connections
          poolMax: 10,     // maximum connections
          poolIncrement: 1, // connections to open if more are needed
          poolTimeout: 60,  // seconds a connection can be idle before closing
        });

        Logger.log(`✅ Oracle connection pool created for SID: ${sid}`);
        return pool;
      },
    },
  ],

  exports: ['ORACLE_POOL'],
})
export class AppModule {}
