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
    const result = await conn.execute('SELECT * FROM "trees" WHERE ROWNUM <= 1', [], opts);
    console.log('Columns:', result.metaData ? result.metaData.map(m => m.name) : []);
    console.log('Row sample:', result.rows && result.rows[0] ? result.rows[0] : null);
  } catch (err) {
    console.error('DB error:', err);
  } finally {
    if (conn) await conn.close();
  }
})();
