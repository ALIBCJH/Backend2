require('dotenv').config();
const oracledb = require('oracledb');
const bcrypt = require('bcrypt');

async function seedTestData() {
  let connection;
  try {
    connection = await oracledb.getConnection({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`
    });

    // Create test groups
    const groups = [
      ['Green Warriors', 'A group dedicated to urban forestation'],
      ['Tree Champions', 'Leading the way in environmental conservation'],
      ['Britam', 'Official Britam group for tree planting initiatives']
    ];

    for (const [name, description] of groups) {
      await connection.execute(
        `INSERT INTO "groups" ("name", "description") 
         VALUES (:name, :description)`,
        { name, description },
        { autoCommit: true }
      );
      console.log(`✅ Created group: ${name}`);
    }

    // Create test users with hashed passwords
    const users = [
      ['John Doe', 'john@example.com', 'user'],
      ['Jane Smith', 'jane@example.com', 'user'],
      ['Bob Wilson', 'bob@britam.com', 'user'],
      ['Alice Brown', 'alice@britam.com', 'user']
    ];

    for (const [fullname, email, role] of users) {
      const hashedPassword = await bcrypt.hash('password123', 10);
      await connection.execute(
        `INSERT INTO "users" ("fullname", "email", "password", "role")
         VALUES (:fullname, :email, :password, :role)`,
        { fullname, email, password: hashedPassword, role },
        { autoCommit: true }
      );
      console.log(`✅ Created user: ${email}`);
    }

    // Add some trees for the users
    const getRandomUser = async () => {
      const result = await connection.execute(
        `SELECT "id" FROM "users" WHERE "role" = 'user' ORDER BY dbms_random.value FETCH FIRST 1 ROW ONLY`,
        [],
        { outFormat: oracledb.OUT_FORMAT_OBJECT }
      );
      return result.rows[0].ID;
    };

    const treeSpecies = [23, 24, 25]; // Assuming these IDs exist from previous seeding
    for (let i = 0; i < 10; i++) {
      const userId = await getRandomUser();
      const speciesId = treeSpecies[Math.floor(Math.random() * treeSpecies.length)];
      const latitude = -1.2921 + (Math.random() * 0.1);
      const longitude = 36.8219 + (Math.random() * 0.1);

      await connection.execute(
        `INSERT INTO "trees" ("species", "latitude", "longitude", "dateOfPlanting", "user_id")
         VALUES (:species, :lat, :lng, CURRENT_TIMESTAMP, :userId)`,
        { 
          species: speciesId,
          lat: latitude,
          lng: longitude,
          userId
        },
        { autoCommit: true }
      );
      console.log(`✅ Created tree for user ${userId}`);
    }

    console.log('✅ Test data seeded successfully!');
  } catch (error) {
    console.error('Error seeding test data:', error);
  } finally {
    if (connection) {
      try {
        await connection.close();
      } catch (error) {
        console.error('Error closing connection:', error);
      }
    }
  }
}

seedTestData();