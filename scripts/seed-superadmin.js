const oracledb = require('oracledb');
const bcrypt = require('bcrypt');
require('dotenv').config();

(async () => {
  const passwordPlain = process.argv[2] || 'SuperPass123!';
  const email = process.argv[3] || 'superadmin@example.com';
  const fullname = process.argv[4] || 'Super Admin';

  try {
    const pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
      poolMin: 1,
      poolMax: 1,
    });

    const conn = await pool.getConnection();
    const hashed = await bcrypt.hash(passwordPlain, 10);

    const result = await conn.execute(
      `INSERT INTO "users" ("fullname","email","password","role","isApprovedAdmin") VALUES (:fullname, :email, :password, :role, :isApprovedAdmin) RETURNING "id" INTO :id`,
      { fullname, email, password: hashed, role: 'superadmin', isApprovedAdmin: 1, id: { dir: oracledb.BIND_OUT, type: oracledb.NUMBER } },
      { autoCommit: true }
    );
    const id = result.outBinds.id[0];
    console.log('Inserted superadmin id', id);
    await conn.close();
    await pool.close(0);
  } catch (e) {
    console.error('error seeding superadmin', e);
    process.exit(2);
  }
})();
