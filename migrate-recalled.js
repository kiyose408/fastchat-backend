const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT || 5432,
});

async function migrate() {
  try {
    console.log('Running migration: add is_recalled column...');
    
    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS is_recalled BOOLEAN DEFAULT FALSE
    `);
    console.log('Added is_recalled column');
    
    await pool.query(`
      ALTER TABLE messages ADD COLUMN IF NOT EXISTS recalled_at TIMESTAMP
    `);
    console.log('Added recalled_at column');
    
    await pool.query(`
      CREATE INDEX IF NOT EXISTS idx_messages_is_recalled ON messages(is_recalled)
    `);
    console.log('Created index');
    
    console.log('Migration completed successfully!');
  } catch (err) {
    console.error('Migration error:', err);
  } finally {
    await pool.end();
  }
}

migrate();
