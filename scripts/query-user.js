const oracledb = require('oracledb');
require('dotenv').config();

(async () => {
  try {
    const pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
      poolMin: 1,
      poolMax: 1,
    });

    const conn = await pool.getConnection();
    const id = process.argv[2] ? Number(process.argv[2]) : 49;
    const r = await conn.execute(
      `SELECT "id","email","fullname","role","isApprovedAdmin","group_id" FROM "users" WHERE "id" = :id`,
      { id },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    console.log('QUERY ID =', id);
    console.log(JSON.stringify(r.rows, null, 2));
    await conn.close();
    await pool.close(0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
