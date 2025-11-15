// src/middleware/auth.js
const jwt = require('jsonwebtoken');
const pool = require('../config/db');

// JWT 认证中间件
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

  if (!token) {
    return res.status(401).json({ message: 'Access token required.' });
  }

  jwt.verify(token, process.env.JWT_SECRET, (err, user) => {
    if (err) {
      console.error('Token verification error:', err);
      return res.status(403).json({ message: 'Invalid or expired token.' });
    }
    req.user = user; // 将用户信息附加到请求对象
    next();
  });
};

// 验证用户是否存在 (可选中间件)
const validateUserExists = async (req, res, next) => {
  const { userId } = req.user; // 假设在 token 中包含 userId
  try {
    const query = 'SELECT id FROM users WHERE id = $1';
    const result = await pool.query(query, [userId]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found.' });
    }
    next();
  } catch (err) {
    console.error('Error validating user:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
};

module.exports = {
  authenticateToken,
  validateUserExists
};