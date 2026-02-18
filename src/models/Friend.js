// src/models/Friend.js
const pool = require('../config/db');

class Friend {
  static async addFriend(userId, friendId, note = '') {
    const query = `
      INSERT INTO friends (user_id, friend_id, status, note, created_at)
      VALUES ($1, $2, 'pending', $3, NOW())
      RETURNING user_id, friend_id, status, note, created_at
    `;
    try {
      const result = await pool.query(query, [userId, friendId, note]);
      return result.rows[0];
    } catch (err) {
      console.error('Error adding friend:', err);
      throw err;
    }
  }

  static async getFriends(userId) {
    const query = `
      SELECT f.friend_id, u.username, u.email, u.is_online, u.last_seen, u.avatar_url
      FROM friends f
      JOIN users u ON f.friend_id = u.id
      WHERE f.user_id = $1 AND f.status = 'accepted'
    `;
    try {
      const result = await pool.query(query, [userId]);
      return {friends: result.rows };
    } catch (err) {
      console.error('Error fetching friends:', err);
      throw err;
    }
  }

  static async getPendingRequests(userId) {
    const query = `
      SELECT f.user_id, f.note, u.username, u.email, u.avatar_url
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
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      
      const updateQuery = `
        UPDATE friends
        SET status = 'accepted'
        WHERE user_id = $1 AND friend_id = $2 AND status = 'pending'
        RETURNING *
      `;
      const updateResult = await client.query(updateQuery, [requesterId, userId]);
      
      if (updateResult.rows.length === 0) {
        await client.query('ROLLBACK');
        return null;
      }
      
      const insertQuery = `
        INSERT INTO friends (user_id, friend_id, status, created_at)
        VALUES ($1, $2, 'accepted', NOW())
        ON CONFLICT (user_id, friend_id) DO NOTHING
        RETURNING *
      `;
      await client.query(insertQuery, [userId, requesterId]);
      
      await client.query('COMMIT');
      return updateResult.rows[0];
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error accepting friend request:', err);
      throw err;
    } finally {
      client.release();
    }
  }
  
  static async rejectRequest(userId, requesterId) {
    const query = `
      DELETE FROM friends
      WHERE user_id = $1 AND friend_id = $2 AND status = 'pending'
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [requesterId, userId]);
      return result.rows[0] || null;
    } catch (err) {
      console.error('Error rejecting friend request:', err);
      throw err;
    }
  }
  
  static async checkFriendship(userId, friendId) {
    const query = `
      SELECT status FROM friends
      WHERE (user_id = $1 AND friend_id = $2)
         OR (user_id = $2 AND friend_id = $1)
    `;
    try {
      const result = await pool.query(query, [userId, friendId]);
      return result.rows[0] || null;
    } catch (err) {
      console.error('Error checking friendship:', err);
      throw err;
    }
  }
  
  static async checkPendingRequest(userId, friendId) {
    const query = `
      SELECT * FROM friends
      WHERE user_id = $1 AND friend_id = $2 AND status = 'pending'
    `;
    try {
      const result = await pool.query(query, [userId, friendId]);
      return result.rows[0] || null;
    } catch (err) {
      console.error('Error checking pending request:', err);
      throw err;
    }
  }
  
  static async deleteFriend(userId, friendId) {
    const query = `
      DELETE FROM friends
      WHERE ((user_id = $1 AND friend_id = $2)
         OR (user_id = $2 AND friend_id = $1))
         AND status = 'accepted'
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [userId, friendId]);
      return result.rows.length > 0;
    } catch (err) {
      console.error('Error deleting friend:', err);
      throw err;
    }
  }
  
  static async updateFriendNote(userId, friendId, note) {
    const query = `
      UPDATE friends
      SET note = $3
      WHERE user_id = $1 AND friend_id = $2 AND status = 'accepted'
      RETURNING *
    `;
    try {
      const result = await pool.query(query, [userId, friendId, note]);
      return result.rows[0] || null;
    } catch (err) {
      console.error('Error updating friend note:', err);
      throw err;
    }
  }
  
  static async getFriendInfo(userId, friendId) {
    const query = `
      SELECT f.friend_id, f.note, u.username, u.email, u.is_online, u.last_seen, u.created_at, u.avatar_url
      FROM friends f
      JOIN users u ON f.friend_id = u.id
      WHERE f.user_id = $1 AND f.friend_id = $2 AND f.status = 'accepted'
    `;
    try {
      const result = await pool.query(query, [userId, friendId]);
      return result.rows[0] || null;
    } catch (err) {
      console.error('Error getting friend info:', err);
      throw err;
    }
  }
}

module.exports = Friend;
