import * as oracledb from 'oracledb';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  const name = process.argv[2] || 'Smoke Test Group';
  const description = process.argv[3] || 'Created by smoke test script';

  const connectString = process.env.DB_CONNECT_STRING || `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`;
  const pool = await oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString,
    poolMin: 1,
    poolMax: 2,
    poolIncrement: 1,
  });

  const conn = await pool.getConnection();
  try {
    const result = await conn.execute(
      `INSERT INTO "groups" ("name", "description", "createdAt", "maxMembers") VALUES (:name, :description, CURRENT_TIMESTAMP, :maxMembers) RETURNING "id" INTO :id`,
      { name, description, maxMembers: 200, id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
      { autoCommit: true }
    );

    const id = (result.outBinds as any).id[0];
    console.log('Inserted group with id', id);
  } catch (err) {
    console.error(err);
    process.exitCode = 2;
  } finally {
    try {
      await conn.close();
      await pool.close(0);
    } catch (e) {
      // ignore
    }
  }
}

main();
