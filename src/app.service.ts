import { Injectable, Inject } from '@nestjs/common';
import * as oracledb from 'oracledb';

@Injectable()
export class AppService {
  constructor(
    @Inject('ORACLE_POOL') private readonly pool: oracledb.Pool
  ) {}

  async getHello(): Promise<string> {
    const connection = await this.pool.getConnection();
    try {
      const result = await connection.execute(`SELECT 'Hello World!' AS GREETING FROM dual`);
      return result.rows?.[0]?.GREETING || 'Hello World!';
    } finally {
      await connection.close(); // return connection to pool
    }
  }
}
