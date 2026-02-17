// migrate-add-file-fields.js
// 迁移脚本：为messages表添加文件类型字段

const pool = require('./src/config/db');

async function migrate() {
  try {
    console.log('Checking if message_type column exists...');
    
    const checkType = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name = 'message_type'
    `);
    
    if (checkType.rows.length === 0) {
      console.log('Adding message_type column to messages table...');
      await pool.query('ALTER TABLE messages ADD COLUMN message_type VARCHAR(20) DEFAULT \'text\'');
      console.log('message_type column added successfully!');
    } else {
      console.log('message_type column already exists, skipping.');
    }
    
    console.log('Checking if file_url column exists...');
    const checkUrl = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name = 'file_url'
    `);
    
    if (checkUrl.rows.length === 0) {
      console.log('Adding file_url column to messages table...');
      await pool.query('ALTER TABLE messages ADD COLUMN file_url TEXT');
      console.log('file_url column added successfully!');
    } else {
      console.log('file_url column already exists, skipping.');
    }
    
    console.log('Checking if file_name column exists...');
    const checkName = await pool.query(`
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'messages' AND column_name = 'file_name'
    `);
    
    if (checkName.rows.length === 0) {
      console.log('Adding file_name column to messages table...');
      await pool.query('ALTER TABLE messages ADD COLUMN file_name VARCHAR(255)');
      console.log('file_name column added successfully!');
    } else {
      console.log('file_name column already exists, skipping.');
    }
    
    console.log('Migration completed successfully!');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed:', err);
    process.exit(1);
  }
}

migrate();
