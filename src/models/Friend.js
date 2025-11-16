// src/models/Friend.js
const pool = require('../config/db');

class Friend {
  static async addFriend(userId, friendId) {
    // 假设有一个 friends 表，结构类似于 (user_id, friend_id, status, created_at)
    const query = `
      INSERT INTO friends (user_id, friend_id, status, created_at)
      VALUES ($1, $2, 'pending', NOW())
      RETURNING user_id, friend_id, status, created_at
    `;
    try {
      const result = await pool.query(query, [userId, friendId]);
      return result.rows[0];
    } catch (err) {
      console.error('Error adding friend:', err);
      throw err;
    }
  }

  static async getFriends(userId) {
    const query = `
      SELECT f.friend_id, u.username, u.email
      FROM friends f
      JOIN users u ON f.friend_id = u.id
      WHERE f.user_id = $1 AND f.status = 'accepted'
    `;
    try {
      const result = await pool.query(query, [userId]);
      return {friends: result.rows };//返回包装后的对象
    } catch (err) {
      console.error('Error fetching friends:', err);
      throw err;
    }
  }

  static async getPendingRequests(userId) {
    const query = `
      SELECT f.user_id, u.username, u.email
      FROM friends f
      JOIN users u ON f.user_id = u.id
      WHERE f.friend_id = $1 AND f.status = 'pending'
    `;
    try {
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (err) {
      console.error('Error fetching pending requests:', err);
      throw err;
    }
  }

  static async acceptRequest(userId, requesterId) {
    const query = `
      UPDATE friends
      SET status = 'accepted'
      WHERE user_id = $1 AND friend_id = $2 AND status = 'pending'
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [requesterId, userId]); // 注意参数顺序
      return result.rows[0];
    } catch (err) {
      console.error('Error accepting friend request:', err);
      throw err;
    }
  }
}

module.exports = Friend;