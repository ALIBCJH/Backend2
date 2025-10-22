import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { UsersService } from './users.service';
import { UsersController } from './users.controller';
import { OracleModule } from '../db/oracle.module';

@Module({
  imports: [
    ConfigModule,   // ✅ for environment variables
    OracleModule,   // ✅ provides ORACLE_POOL
  ],
  providers: [UsersService],
  controllers: [UsersController],
  exports: [UsersService], // export if needed in other modules
})
export class UsersModule {}
