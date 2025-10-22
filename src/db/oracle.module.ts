import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import * as oracledb from 'oracledb';

@Module({
  imports: [ConfigModule],
  providers: [
    {
      provide: 'ORACLE_POOL',
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => {
        return await oracledb.createPool({
          user: configService.get<string>('DB_USER'),
          password: configService.get<string>('DB_PASSWORD'),
          connectString: `${configService.get<string>('DB_HOST')}:${configService.get<string>('DB_PORT')}/${configService.get<string>('DB_SID')}`,
          poolMin: 1,
          poolMax: 5,
          poolIncrement: 1,
          connectTimeout: 60000,
          retryCount: 3,
          retryDelay: 5000,
        });
      },
    },
  ],
  exports: ['ORACLE_POOL'],
})
export class OracleModule {}
