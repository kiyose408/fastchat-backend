// src/models/Message.js
const pool = require('../config/db');

class Message {
  static async create(senderId, recipientId, content, messageType = 'text', fileUrl = null, fileName = null) {
    const query = `
      INSERT INTO messages (sender_id, recipient_id, content, message_type, file_url, file_name, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING id, sender_id, recipient_id, content, message_type, file_url, file_name, is_read, created_at
    `;
    try {
      const result = await pool.query(query, [senderId, recipientId, content, messageType, fileUrl, fileName]);
      return result.rows[0];
    } catch (err) {
      console.error('Error creating message:', err);
      throw err;
    }
  }

  static async findByUserId(userId) {
    const query = `
      SELECT DISTINCT ON (LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id))
        id, sender_id, recipient_id, content, message_type, file_url, file_name, is_read, read_at, created_at
      FROM messages
      WHERE sender_id = $1 OR recipient_id = $1
      ORDER BY LEAST(sender_id, recipient_id), GREATEST(sender_id, recipient_id), created_at DESC
    `;
    try {
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (err) {
      console.error('Error finding messages:', err);
      throw err;
    }
  }

  static async findConversation(userId1, userId2) {
    const query = `
      SELECT id, sender_id, recipient_id, content, message_type, file_url, file_name, is_read, read_at, created_at
      FROM messages
      WHERE (sender_id = $1 AND recipient_id = $2)
         OR (sender_id = $2 AND recipient_id = $1)
      ORDER BY created_at ASC
    `;
    try {
      const result = await pool.query(query, [userId1, userId2]);
      return result.rows;
    } catch (err) {
      console.error('Error finding conversation:', err);
      throw err;
    }
  }
}

module.exports = Message;
