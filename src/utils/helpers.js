// src/utils/helpers.js
const bcrypt = require('bcryptjs');

// 密码加密辅助函数
const hashPassword = async (password) => {
  const saltRounds = 10;
  try {
    const salt = await bcrypt.genSalt(saltRounds);
    const hashedPassword = await bcrypt.hash(password, salt);
    return hashedPassword;
  } catch (err) {
    console.error('Error hashing password:', err);
    throw err;
  }
};

// 验证密码辅助函数
const verifyPassword = async (inputPassword, storedHash) => {
  try {
    return await bcrypt.compare(inputPassword, storedHash);
  } catch (err) {
    console.error('Error verifying password:', err);
    throw err;
  }
};

module.exports = {
  hashPassword,
  verifyPassword
};