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

    const result = await conn.execute(
      `SELECT 
         a."id",
         a."status",
         a."appliedAt",
         a."reviewedAt",
         a."reviewedById",
         u."email" as "applicant_email",
         r."email" as "reviewer_email"
       FROM "admin_applications" a
       JOIN "users" u ON u."id" = a."user_id"
       LEFT JOIN "users" r ON r."id" = a."reviewedById"
       WHERE a."id" = :1`,
      [2],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    
    console.log('Application:', result.rows[0]);

    await conn.close();
    await pool.close();
  } catch (e) {
    console.error('Error checking application:', e);
    process.exit(1);
  }
})();