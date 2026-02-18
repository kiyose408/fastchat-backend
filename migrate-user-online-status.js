// migrate-user-online-status.js
// 迁移脚本：添加用户在线状态字段

const pool = require('./src/config/db');

async function migrate() {
  try {
    console.log('Checking if is_online column exists...');
    
    const checkOnline = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'is_online'
    `);
    
    if (checkOnline.rows.length === 0) {
      console.log('Adding is_online column to users table...');
      await pool.query('ALTER TABLE users ADD COLUMN is_online BOOLEAN DEFAULT FALSE');
      console.log('is_online column added successfully!');
    } else {
      console.log('is_online column already exists, skipping.');
    }
    
    console.log('Checking if last_seen column exists...');
    const checkLastSeen = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'users' AND column_name = 'last_seen'
    `);
    
    if (checkLastSeen.rows.length === 0) {
      console.log('Adding last_seen column to users table...');
      await pool.query('ALTER TABLE users ADD COLUMN last_seen TIMESTAMP');
      console.log('last_seen column added successfully!');
    } else {
      console.log('last_seen column already exists, skipping.');
    }
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
