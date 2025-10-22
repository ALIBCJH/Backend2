import oracledb from 'oracledb';
import * as fs from 'fs';
import * as path from 'path';
import * as dotenv from 'dotenv';

dotenv.config();

async function main() {
  let connection;
  try {
    console.log("🚀 Connecting to Oracle...");
    connection = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
    });
    console.log("✅ Connected!");

  // Load schema.sql next to this file (src/db/schema.sql)
  const schemaPath = path.join(__dirname, 'schema.sql');
  console.log('ℹ️ Resolved schema path:', schemaPath);
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log("📥 schema.sql contents:\n", schemaSql);

    // Remove block comments (/* ... */) and line comments (-- ...)
    let cleaned = schemaSql.replace(/\/\*[\s\S]*?\*\//g, '\n');
    cleaned = cleaned.split(/\r?\n/).map(line => line.replace(/--.*$/, '')).join('\n');

    // Split into individual statements by semicolon and filter empty lines
    const statements = cleaned
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const stmt of statements) {
      try {
        console.log(`⚡ Running: ${stmt}`);
        await connection.execute(stmt);
      } catch (err: any) {
        // Ignore "table already exists" (ORA-00955), "column already exists" (ORA-01430),
        // and foreign-key validation failures (ORA-02298) so we can continue applying remaining statements.
        if (err.errorNum === 955 || err.errorNum === 1430 || err.errorNum === 2298) {
          console.warn(`⚠️ Skipping: ${err.message}`);
        } else {
          throw err;
        }
      }
    }

    await connection.commit();
    console.log("✅ Schema executed successfully");
  } catch (err) {
    console.error("❌ Error executing schema.sql:", err);
  } finally {
    if (connection) {
      await connection.close();
      console.log("🔒 Connection closed");
    }
  }
}

main();
