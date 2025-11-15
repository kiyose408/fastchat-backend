// src/routes/users.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const User = require('../models/User');

// 获取当前用户信息 (需要认证)
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found.' });
    }
    res.json(user);
  } catch (err) {
    console.error('Error fetching user info:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 获取用户列表 (例如，用于搜索好友)
router.get('/', authenticateToken, async (req, res) => {
  try {
    // 可以添加分页、搜索等逻辑
    const query = 'SELECT id, username, email FROM users';
    const result = await pool.query(query); // 假设 pool 已导入
    res.json(result.rows);
  } catch (err) {
    console.error('Error fetching users:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;