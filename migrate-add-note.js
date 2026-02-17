// migrate-add-note.js
// 迁移脚本：为friends表添加note列

const pool = require('./src/config/db');

async function migrate() {
  try {
    console.log('Checking if note column exists...');
    
    const checkResult = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'friends' AND column_name = 'note'
    `);
    
    if (checkResult.rows.length === 0) {
      console.log('Adding note column to friends table...');
      await pool.query('ALTER TABLE friends ADD COLUMN note TEXT');
      console.log('Migration completed successfully!');
    } else {
      console.log('note column already exists, skipping migration.');
    }
    
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
