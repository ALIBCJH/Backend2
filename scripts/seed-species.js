const oracledb = require('oracledb');
require('dotenv').config();

const SPECIES = [
  { commonName: 'Yellowwood' },
  { commonName: 'African Olive' },
  { commonName: 'African Blackwood' },
  { commonName: 'Meru Oak' },
  { commonName: 'Forest Olive' },
  { commonName: 'Red Stinkwood' },
  { commonName: 'Croton' },
  { commonName: 'Waterpear' },
  { commonName: 'Fountain Tree' },
  { commonName: 'Erythrina' },
  { commonName: 'Moringa' },
  { commonName: 'Fever Tree' },
  { commonName: 'Lead Tree' },
  { commonName: 'Gliricidia' },
  { commonName: 'Calliandra' },
  { commonName: 'Sesbania' },
  { commonName: 'Gum Arabic Tree' },
  { commonName: "Woman's Tongue Tree" },
  { commonName: 'Marula' },
  { commonName: 'Jacaranda' },
  { commonName: 'Eucalyptus' },
  { commonName: 'Pine' },
  { commonName: 'Neem' },
  { commonName: 'Casuarina' },
  { commonName: 'Silky Oak' },
  { commonName: 'Peruvian Pepper Tree' },
  { commonName: 'Gmelina' },
  { commonName: 'African Mahogany' },
  { commonName: 'Pod Mahogany' },
  { commonName: 'Pinus patula' },
];

(async () => {
  try {
    const pool = await oracledb.createPool({
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      connectString: `${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_SID}`,
      poolMin: 1,
      poolMax: 2,
    });

    const conn = await pool.getConnection();
    for (const s of SPECIES) {
      try {
        // Use a simple existence check to avoid duplicate unique inserts
        const exists = await conn.execute(
          `SELECT 1 FROM "tree_species" WHERE LOWER("commonName") = LOWER(:c)`,
          { c: s.commonName },
          { outFormat: oracledb.OUT_FORMAT_OBJECT }
        );
        if (exists.rows && exists.rows.length > 0) {
          console.log('Already exists, skipped:', s.commonName);
          continue;
        }

        await conn.execute(
          `INSERT INTO "tree_species" ("commonName","scientificName","description") VALUES (:c,:s,:d)`,
          { c: s.commonName, s: s.scientificName || null, d: s.description || null },
          { autoCommit: true }
        );
        console.log('Inserted species', s.commonName);
      } catch (e) {
        console.error('Error inserting', s.commonName, e.message || e);
      }
    }

    await conn.close();
    await pool.close(0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
