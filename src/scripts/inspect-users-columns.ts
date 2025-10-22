import oracledb from 'oracledb';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  let conn;
  try {
    conn = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
    });
    const sql = `SELECT owner, table_name, column_name FROM all_tab_columns WHERE LOWER(table_name) = 'users' ORDER BY column_id`;
    const res = await conn.execute(sql, [], { outFormat: oracledb.OUT_FORMAT_OBJECT });
    console.log('Columns for tables named (case-insensitive) users:');
    console.log(JSON.stringify(res.rows, null, 2));
  } catch (err) {
    console.error(err);
  } finally {
    if (conn) await conn.close();
  }
}

main();
