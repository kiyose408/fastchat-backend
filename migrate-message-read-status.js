// migrate-message-read-status.js
// 迁移脚本：添加消息已读状态字段

const pool = require('./src/config/db');

async function migrate() {
  try {
    console.log('Checking if is_read column exists...');
    
    const checkIsRead = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name = 'is_read'
    `);
    
    if (checkIsRead.rows.length === 0) {
      console.log('Adding is_read column to messages table...');
      await pool.query('ALTER TABLE messages ADD COLUMN is_read BOOLEAN DEFAULT FALSE');
      console.log('is_read column added successfully!');
    } else {
      console.log('is_read column already exists, skipping.');
    }
    
    console.log('Checking if read_at column exists...');
    const checkReadAt = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name = 'read_at'
    `);
    
    if (checkReadAt.rows.length === 0) {
      console.log('Adding read_at column to messages table...');
      await pool.query('ALTER TABLE messages ADD COLUMN read_at TIMESTAMP');
      console.log('read_at column added successfully!');
    } else {
      console.log('read_at column already exists, skipping.');
    }
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
