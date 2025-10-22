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

    // Load schema.sql with absolute path
    const schemaPath = path.join(__dirname, '../src/db/schema.sql');
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    console.log("📥 schema.sql contents:\n", schemaSql);

    // Split into individual statements
    const statements = schemaSql
      .split(";")
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const stmt of statements) {
      try {
        console.log(`⚡ Running: ${stmt}`);
        await connection.execute(stmt);
      } catch (err: any) {
        // Ignore "table already exists" error
        if (err.errorNum === 955) {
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
