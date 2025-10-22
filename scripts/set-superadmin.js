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
      `UPDATE "users" 
       SET "role" = 'superadmin', 
           "isApprovedAdmin" = 1 
       WHERE "email" = 'admin@example.com'`,
      [],
      { autoCommit: true }
    );
    
    console.log('Updated rows:', result.rowsAffected);

    // Verify the update
    const check = await conn.execute(
      `SELECT "id", "email", "role", "isApprovedAdmin" 
       FROM "users" 
       WHERE "email" = 'admin@example.com'`,
      [],
      { outFormat: oracledb.OUT_FORMAT_OBJECT }
    );
    
    console.log('Updated user:', check.rows[0]);

    await conn.close();
    await pool.close();
  } catch (e) {
    console.error('Error updating user role:', e);
    process.exit(1);
  }
})();