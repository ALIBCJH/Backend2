import { Injectable, Logger, Inject } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import * as oracledb from 'oracledb';

export type SafeUser = {
  id: string;
  fullName: string; // match frontend naming
  email: string;
  password: string;
  role: string;
  isApprovedAdmin?: number;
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
        `INSERT INTO "users" ("fullname", "email", "password")
         VALUES (:fullname, :email, :password)
         RETURNING "id" INTO :id`,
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

      return { id, fullName, email, password: hashedPassword, role: 'user', isApprovedAdmin: 0 };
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
        `SELECT "id", "fullname", "email", "password", "role", "isApprovedAdmin" FROM "users" WHERE "email" = :email`,
        { email },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );

      if (!result.rows || result.rows.length === 0) return null;

      const row = result.rows[0] as any;
      // Oracle returns uppercase column names
      Logger.log(`Found user row:`, row);
      return {
        id: (row.ID || row.id || '0').toString(),
        fullName: row.FULLNAME || row.fullname || '', // map DB column to frontend camelCase
        email: row.EMAIL || row.email || '',
        password: row.PASSWORD || row.password || '',
        role: row.ROLE || row.role || 'user',
        isApprovedAdmin: row.ISAPPROVEDADMIN || row.isapprovedadmin || 0,
      };
    } finally {
      await connection.close();
    }
  }

  /**
   * Find a user by id using raw Oracle query against the quoted "users" table.
   * This avoids TypeORM/quoting mismatches when the DB contains mixed quoted identifiers.
   */
  async findById(id: number | string): Promise<any | null> {
    console.log('Finding user by ID:', id);
    const numericId = Number(id);
    const connection = await this.pool.getConnection();
    try {
      const result = await connection.execute(
        `SELECT "id", "fullname", "email", "password", "role", "isApprovedAdmin", "group_id" FROM "users" WHERE "id" = :id`,
        { id: numericId },
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      console.log('Database result:', result.rows[0]);

      if (!result.rows || result.rows.length === 0) return null;
      const row = result.rows[0] as any;
      const mappedUser = {
        id: Number(row.ID || row.id),
        fullName: row.FULLNAME || row.fullname,
        email: row.EMAIL || row.email,
        password: row.PASSWORD || row.password,
        role: row.ROLE || row.role,
        isApprovedAdmin: row.ISAPPROVEDADMIN || row.isapprovedadmin,
        groupId: row.GROUP_ID || row.group_id,
      };
      console.log('Mapped user:', mappedUser);
      return mappedUser;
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
        `SELECT "id", "fullname", "email", "password" FROM "users"`,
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
