// src/routes/messages.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Message = require('../models/Message');
const pool = require('../config/db');

// 获取用户的所有消息 (最近的对话)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const messages = await Message.findByUserId(req.user.userId);
    res.json(messages);
  } catch (err) {
    console.error('Error fetching messages:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 获取与特定用户的对话记录
router.get('/conversation/:recipientId', authenticateToken, async (req, res) => {
  const { recipientId } = req.params;
  try {
    const conversation = await Message.findConversation(req.user.userId, recipientId);
    res.json(conversation);
  } catch (err) {
    console.error('Error fetching conversation:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 发送消息
router.post('/send', authenticateToken, async (req, res) => {
  const { recipientId, content } = req.body;
  
  if (!recipientId || !content || content.trim().length === 0) {
    return res.status(400).json({ message: 'Recipient ID and content are required.' });
  }
  
  try {
    const message = await Message.create(req.user.userId, recipientId, content.trim());
    res.status(201).json({ 
      message: 'Message sent successfully.',
      data: message 
    });
  } catch (err) {
    console.error('Error sending message:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 标记消息已读
router.post('/mark-read', authenticateToken, async (req, res) => {
  const { senderId } = req.body;
  const recipientId = req.user.userId;
  
  console.log('=== Mark Messages Read ===');
  console.log('Recipient ID:', recipientId);
  console.log('Sender ID:', senderId);
  
  if (!senderId) {
    return res.status(400).json({ message: 'Sender ID is required.' });
  }
  
  try {
    const result = await pool.query(`
      UPDATE messages 
      SET is_read = true, read_at = NOW()
      WHERE sender_id = $1 AND recipient_id = $2 AND is_read = false
      RETURNING id
    `, [senderId, recipientId]);
    
    const updatedCount = result.rows.length;
    console.log(`Marked ${updatedCount} messages as read`);
    
    res.json({
      message: 'Messages marked as read.',
      updatedCount: updatedCount,
      senderId: senderId
    });
  } catch (err) {
    console.error('Error marking messages as read:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 获取未读消息数量
router.get('/unread-count', authenticateToken, async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT sender_id, COUNT(*) as count
      FROM messages
      WHERE recipient_id = $1 AND is_read = false
      GROUP BY sender_id
    `, [req.user.userId]);
    
    const unreadCounts = {};
    result.rows.forEach(row => {
      unreadCounts[row.sender_id] = parseInt(row.count);
    });
    
    res.json({
      totalUnread: result.rows.reduce((sum, row) => sum + parseInt(row.count), 0),
      bySender: unreadCounts
    });
  } catch (err) {
    console.error('Error fetching unread count:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 搜索消息
router.get('/search', authenticateToken, async (req, res) => {
  const { q } = req.query;
  const userId = req.user.userId;
  
  console.log('=== Search Messages ===');
  console.log('User ID:', userId);
  console.log('Query:', q);
  
  if (!q || q.trim().length < 1) {
    return res.status(400).json({ message: 'Search query is required.' });
  }
  
  try {
    const result = await pool.query(`
      SELECT 
        m.id,
        m.sender_id,
        m.recipient_id,
        m.content,
        m.message_type,
        m.file_url,
        m.file_name,
        m.is_recalled,
        m.created_at,
        CASE 
          WHEN m.sender_id = $1 THEN m.recipient_id 
          ELSE m.sender_id 
        END as friend_id,
        u.username as friend_username,
        u.avatar_url as friend_avatar_url
      FROM messages m
      JOIN users u ON (
        CASE 
          WHEN m.sender_id = $1 THEN m.recipient_id 
          ELSE m.sender_id 
        END = u.id
      )
      WHERE (m.sender_id = $1 OR m.recipient_id = $1)
        AND m.content ILIKE $2
        AND m.is_recalled = false
      ORDER BY m.created_at DESC
      LIMIT 50
    `, [userId, `%${q.trim()}%`]);
    
    console.log(`Found ${result.rows.length} messages`);
    
    res.json({
      query: q,
      results: result.rows
    });
  } catch (err) {
    console.error('Error searching messages:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
