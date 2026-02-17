// 运行 SQL 初始化脚本
const pool = require('./src/config/db');
const fs = require('fs');
const path = require('path');

// 读取 SQL 文件
const sqlFile = path.join(__dirname, 'init.sql');
const sqlContent = fs.readFileSync(sqlFile, 'utf8');

// 执行 SQL 命令
pool.query(sqlContent)
  .then(() => {
    console.log('数据库初始化成功');
    pool.end();
  })
  .catch(err => {
    console.error('数据库初始化失败:', err);
    pool.end();
  });