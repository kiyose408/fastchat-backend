// src/routes/auth.js
const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const User = require('../models/User');
const { hashPassword, verifyPassword } = require('../utils/helpers');
// 注册路由
router.post('/register', [
  body('username').isLength({ min: 3 }).withMessage('Username must be at least 3 characters long.'),
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters long.')
], async (req, res) => {
  console.log('=== Registration Route Hit ===');
  console.log('Incoming request body:', req.body); // 输出接收到的请求体

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log('Validation errors found:', errors.array()); // 输出验证错误
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, email, password } = req.body;
  console.log('Extracted fields - Username:', username, 'Email:', email); // 输出提取的字段

  try {
    // 检查用户是否已存在
    console.log('Checking for existing user with username:', username);
    const existingUser = await User.findByUsername(username);
    console.log('Existing user check result:', existingUser ? 'Found' : 'Not found'); // 输出检查结果
    if (existingUser) {
      console.log('Username already exists:', username); // 日志记录重复用户名
      return res.status(400).json({ message: 'Username already exists.' });
    }

    console.log('Checking for existing user with email:', email);
    const existingEmail = await User.findByEmail(email);
    console.log('Existing email check result:', existingEmail ? 'Found' : 'Not found'); // 输出检查结果
    if (existingEmail) {
      console.log('Email already registered:', email); // 日志记录重复邮箱
      return res.status(400).json({ message: 'Email already registered.' });
    }

    // 创建新用户
    console.log('Creating new user with username:', username, 'and email:', email); // 输出创建用户开始
    const newUser = await User.create(username, email, password);
    console.log('New user created successfully:', newUser); // 输出创建成功的用户对象（注意：不包含密码哈希）

    // 不返回密码哈希
    const { password_hash, ...userWithoutPassword } = newUser;
    console.log('User object without password hash:', userWithoutPassword); // 输出去除密码后的用户信息

    // 生成 JWT token
    console.log('Generating JWT token for user ID:', newUser.id, 'Username:', newUser.username); // 输出生成 token 的信息
    const token = jwt.sign(
      { userId: newUser.id, username: newUser.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    console.log('JWT token generated successfully'); // 输出 token 生成成功

    console.log('Sending successful registration response'); // 输出准备发送成功响应
    res.status(201).json({
      message: 'User registered successfully.',
      user: userWithoutPassword,
      token
    });
  } catch (err) {
    console.error('Error during registration:', err); // 输出详细的错误信息
    console.error('Error stack:', err.stack); // 输出错误堆栈，便于定位问题
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 登录路由
router.post('/login', [
  body('username').notEmpty().withMessage('Username is required.'),
  body('password').notEmpty().withMessage('Password is required.')
], async (req, res) => {
  console.log('--- Login Endpoint Hit ---');
  console.log('Request Headers:', req.headers); // 日志：查看请求头
  console.log('Request Body (raw):', req.body); // 日志：查看原始请求体

  //验证输入
  const errors = validationResult(req);
  console.log('Validation Errors (if any):', errors.array()); // 日志：验证结果
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }

  const { username, password } = req.body;
  console.log('Extracted username:', username); // 日志：确认提取的用户名
  console.log('Extracted password (length):', password ? password.length : 'undefined'); // 日志：确认提取的密码长度（注意：不应打印密码本身）
  try {
    // 查找用户
    console.log(`Attempting to find user with username: '${username}'`);
    const user = await User.findByUsername(username);
    console.log('User found (or not):', user); // 日志：查找结果

    if (!user) {
      console.log('User not found. Sending 400 Bad Request.');
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 验证密码
    console.log('Verifying password for user ID:', user.id); // 日志：开始密码验证
    const isValidPassword = await User.comparePassword(password, user.password_hash);
    console.log('Password verification result:', isValidPassword); // 日志：验证结果

    if (!isValidPassword) {
      console.log('Password invalid. Sending 400 Bad Request.');
      return res.status(400).json({ message: 'Invalid credentials.' });
    }

    // 生成 JWT token
    console.log('Generating JWT token for user ID:', user.id);
    const token = jwt.sign(
      { userId: user.id, username: user.username },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );
    console.log('JWT Token generated successfully.');

    // 不返回密码哈希
    const { password_hash, ...userWithoutPassword } = user;
    console.log('Sending successful login response with user data (excluding password_hash):', userWithoutPassword);

    res.json({
      message: 'Login successful.',
      user: userWithoutPassword,
      token
    });

  } catch (err) {
    console.error('Error during login:', err); // 日志：捕获并记录任何异常
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;