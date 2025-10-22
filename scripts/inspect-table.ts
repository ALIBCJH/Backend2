import * as oracledb from 'oracledb';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  const table = (process.argv[2] || 'groups').toUpperCase();
  const pool = await oracledb.createPool({
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
    poolMin: 1,
    poolMax: 1,
  });

  const conn = await pool.getConnection();
  try {
    const result = await conn.execute(
      `SELECT owner, table_name, column_name FROM all_tab_columns WHERE UPPER(table_name) = :table ORDER BY column_id`,
      { table },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );

    console.log('Columns for', table);
    console.log(result.rows);
  } catch (err) {
    console.error(err);
  } finally {
    await conn.close();
    await pool.close(0);
  }
}

main();
