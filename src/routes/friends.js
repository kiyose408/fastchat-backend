// src/routes/friends.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Friend = require('../models/Friend');

// 添加好友 (发送好友请求)
router.post('/request', authenticateToken, async (req, res) => {
  const { friendId } = req.body;
  try {
    // 简单检查是否是自己
    if (friendId === req.user.userId) {
      return res.status(400).json({ message: 'Cannot add yourself as a friend.' });
    }

    const result = await Friend.addFriend(req.user.userId, friendId);
    res.status(201).json({ message: 'Friend request sent.', request: result });
  } catch (err) {
    console.error('Error sending friend request:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 获取好友列表
router.get('/', authenticateToken, async (req, res) => {
  try {
    const friends = await Friend.getFriends(req.user.userId);
    res.json(friends);
  } catch (err) {
    console.error('Error fetching friends:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 获取待处理的好友请求
router.get('/requests', authenticateToken, async (req, res) => {
  try {
    const requests = await Friend.getPendingRequests(req.user.userId);
    res.json(requests);
  } catch (err) {
    console.error('Error fetching friend requests:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

// 接受好友请求
router.post('/accept', authenticateToken, async (req, res) => {
  const { requesterId } = req.body;
  try {
    const result = await Friend.acceptRequest(req.user.userId, requesterId);
    if (!result) {
      return res.status(400).json({ message: 'Friend request not found or already accepted.' });
    }
    res.json({ message: 'Friend request accepted.', request: result });
  } catch (err) {
    console.error('Error accepting friend request:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;