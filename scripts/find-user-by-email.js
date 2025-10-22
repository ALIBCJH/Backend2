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
    const email = process.argv[2];
    if (!email) {
      console.error('Usage: node scripts/find-user-by-email.js <email>');
      process.exit(2);
    }
    const r = await conn.execute(
      `SELECT "id","email","fullname","role","isApprovedAdmin","group_id","password" FROM "users" WHERE LOWER("email") = LOWER(:email)`,
      { email },
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    console.log(JSON.stringify(r.rows, null, 2));
    await conn.close();
    await pool.close(0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
