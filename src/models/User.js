// src/models/User.js
const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { hashPassword } = require('../utils/helpers');

class User {
  static async create(username, email, password) {
    const hashedPassword = await hashPassword(password);
    const query = `
      INSERT INTO users (username, email, password_hash)
      VALUES ($1, $2, $3)
      RETURNING id, username, email, created_at
    `;
    try {
      const result = await pool.query(query, [username, email, hashedPassword]);
      return result.rows[0];
    } catch (err) {
      console.error('Error creating user:', err);
      throw err;
    }
  }

  static async findByUsername(username) {
    const query = 'SELECT * FROM users WHERE username = $1';
    try {
      const result = await pool.query(query, [username]);
      return result.rows[0]; // 返回第一个匹配的用户
    } catch (err) {
      console.error('Error finding user by username:', err);
      throw err;
    }
  }

  static async findByEmail(email) {
    const query = 'SELECT * FROM users WHERE email = $1';
    try {
      const result = await pool.query(query, [email]);
      return result.rows[0]; // 返回第一个匹配的用户
    } catch (err) {
      console.error('Error finding user by email:', err);
      throw err;
    }
  }

  static async findById(id) {
    const query = 'SELECT id, username, email FROM users WHERE id = $1';
    try {
      const result = await pool.query(query, [id]);
      return result.rows[0]; // 返回第一个匹配的用户
    } catch (err) {
      console.error('Error finding user by id:', err);
      throw err;
    }
  }

  static async comparePassword(inputPassword, storedHash) {
    return await bcrypt.compare(inputPassword, storedHash);
  }
}

module.exports = User;