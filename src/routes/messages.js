// src/routes/messages.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Message = require('../models/Message');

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

module.exports = router;
