// src/models/Message.js
const pool = require('../config/db');

class Message {
  static async create(senderId, recipientId, content) {
    const query = `
      INSERT INTO messages (sender_id, recipient_id, content, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, sender_id, recipient_id, content, created_at
    `;
    try {
      const result = await pool.query(query, [senderId, recipientId, content]);
      return result.rows[0];
    } catch (err) {
      console.error('Error creating message:', err);
      throw err;
    }
  }

  static async findByUserId(userId) {
    const query = `
      SELECT m.id, m.sender_id, m.recipient_id, m.content, m.created_at,
             u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE m.sender_id = $1 OR m.recipient_id = $1
      ORDER BY m.created_at ASC
    `;
    try {
      const result = await pool.query(query, [userId]);
      return result.rows;
    } catch (err) {
      console.error('Error fetching messages:', err);
      throw err;
    }
  }

  static async findConversation(senderId, recipientId) {
    const query = `
      SELECT m.id, m.sender_id, m.recipient_id, m.content, m.created_at,
             u.username as sender_username
      FROM messages m
      JOIN users u ON m.sender_id = u.id
      WHERE (m.sender_id = $1 AND m.recipient_id = $2)
         OR (m.sender_id = $2 AND m.recipient_id = $1)
      ORDER BY m.created_at ASC
    `;
    try {
      const result = await pool.query(query, [senderId, recipientId]);
      return result.rows;
    } catch (err) {
      console.error('Error fetching conversation:', err);
      throw err;
    }
  }
}

module.exports = Message;