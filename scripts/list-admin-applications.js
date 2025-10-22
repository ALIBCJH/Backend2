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

    // First query: Get all applications
    const apps = await conn.execute(
      `SELECT "id", "status", "appliedAt", "reviewedAt", "user_id", "reviewedById" 
       FROM "admin_applications" 
       ORDER BY "id" DESC`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    
    console.log('All applications:', apps.rows);

    await conn.close();
    await pool.close();
  } catch (e) {
    console.error('Error listing applications:', e);
    process.exit(1);
  }
})();