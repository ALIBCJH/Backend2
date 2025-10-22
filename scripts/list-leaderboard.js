require('dotenv').config();
const oracledb = require('oracledb');

(async () => {
  let conn;
  try {
    conn = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
    });
    console.log('Connected to DB');

    const sql = `SELECT u.id AS "userId", u.fullname AS "username", COUNT(t.id) AS "treeCount"
FROM "trees" t
JOIN "users" u ON u.id = t.user_id
GROUP BY u.id, u.fullname
ORDER BY "treeCount" DESC`;

    const opts = { outFormat: oracledb.OUT_FORMAT_OBJECT };
    const result = await conn.execute(sql, [], opts);
    console.log('Rows count:', result.rows.length);
    console.dir(result.rows, { depth: null });
  } catch (err) {
    console.error('DB error:', err);
  } finally {
    if (conn) await conn.close();
  }
})();
