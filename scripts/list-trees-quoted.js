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

    const opts = { outFormat: oracledb.OUT_FORMAT_OBJECT };
    const sql = 'SELECT "id","species","latitude","longitude","dateOfPlanting","imageUrl","user_id" FROM "trees" ORDER BY "dateOfPlanting" DESC';
    const result = await conn.execute(sql, [], opts);
    console.log('Rows count:', (result.rows && result.rows.length) || 0);
    console.dir(result.rows, { depth: null });
  } catch (err) {
    console.error('DB error:', err);
  } finally {
    if (conn) await conn.close();
  }
})();
