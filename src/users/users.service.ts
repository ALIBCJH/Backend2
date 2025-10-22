import { Injectable, Logger, Inject } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as oracledb from 'oracledb';

export type SafeUser = {
  id: string;
  fullName: string; // match frontend naming
  email: string;
  password: string;
};

@Injectable()
export class UsersService {
  constructor(@Inject('ORACLE_POOL') private readonly pool: oracledb.Pool) {}

  /**
   * Create a new user (signup)
   */
  async create(fullName: string, email: string, password: string): Promise<SafeUser> {
    const hashedPassword = await bcrypt.hash(password, 10);
    const connection = await this.pool.getConnection();

    try {
      const result = await connection.execute(
        `INSERT INTO users (fullname, email, password)
         VALUES (:fullname, :email, :password)
         RETURNING id INTO :id`,
        {
          fullname: fullName, // map frontend camelCase to DB column
          email,
          password: hashedPassword,
          id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER },
        },
        { autoCommit: true }
      );

      const id = (result.outBinds as any).id[0].toString();
      Logger.log(`✅ Created user with ID ${id}`);

      return { id, fullName, email, password: hashedPassword };
    } finally {
      await connection.close();
    }
  }

  /**
   * Find a user by email (login)
   */
  async findByEmail(email: string): Promise<SafeUser | null> {
    const connection = await this.pool.getConnection();
    try {
      const result = await connection.execute(
        `SELECT id, fullname, email, password FROM users WHERE email = :email`,
        { email },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!result.rows || result.rows.length === 0) return null;

      const row = result.rows[0] as any;
      return {
        id: row.ID.toString(),
        fullName: row.FULLNAME, // map DB column to frontend camelCase
        email: row.EMAIL,
        password: row.PASSWORD,
      };
    } finally {
      await connection.close();
    }
  }

  /**
   * Fetch all users
   */
  async findAll(): Promise<SafeUser[]> {
    const connection = await this.pool.getConnection();
    try {
      const result = await connection.execute(
        `SELECT id, fullname, email, password FROM users`,
        {},
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      return (result.rows || []).map((row: any) => ({
        id: row.ID.toString(),
        fullName: row.FULLNAME,
        email: row.EMAIL,
        password: row.PASSWORD,
      }));
    } finally {
      await connection.close();
    }
  }
}
