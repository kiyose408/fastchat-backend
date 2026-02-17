// src/routes/friends.js
const express = require('express');
const router = express.Router();
const { authenticateToken } = require('../middleware/auth');
const Friend = require('../models/Friend');
const { notifyFriendRequest, notifyFriendRequestAccepted, notifyFriendDeleted } = require('../config/websocket');

router.post('/request', authenticateToken, async (req, res) => {
  console.log('=== Send Friend Request ===');
  console.log('User ID:', req.user.userId);
  console.log('Request body:', req.body);
  
  const { friendId, note } = req.body;
  try {
    if (friendId === req.user.userId) {
      return res.status(400).json({ message: 'Cannot add yourself as a friend.' });
    }
    
    const existingRelation = await Friend.checkFriendship(req.user.userId, friendId);
    console.log('Existing relation:', existingRelation);
    
    if (existingRelation) {
      if (existingRelation.status === 'accepted') {
        return res.status(400).json({ message: 'Already friends with this user.' });
      } else if (existingRelation.status === 'pending') {
        return res.status(400).json({ message: 'A friend request is already pending.' });
      }
    }

    const result = await Friend.addFriend(req.user.userId, friendId, note || '');
    console.log('Friend request sent successfully:', result);
    
    const User = require('../models/User');
    const requester = await User.findById(req.user.userId);
    
    notifyFriendRequest(friendId, req.user.userId, requester.username, note || '');
    
    res.status(201).json({ message: 'Friend request sent.', request: result });
  } catch (err) {
    console.error('Error sending friend request:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/', authenticateToken, async (req, res) => {
  console.log('=== Get Friends List ===');
  console.log('User ID:', req.user.userId);
  
  try {
    const friends = await Friend.getFriends(req.user.userId);
    console.log('Friends found:', friends);
    res.json(friends);
  } catch (err) {
    console.error('Error fetching friends:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/requests', authenticateToken, async (req, res) => {
  console.log('=== Get Friend Requests ===');
  console.log('User ID:', req.user.userId);
  
  try {
    const requests = await Friend.getPendingRequests(req.user.userId);
    console.log('Pending requests:', requests);
    res.json(requests);
  } catch (err) {
    console.error('Error fetching friend requests:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.post('/accept', authenticateToken, async (req, res) => {
  console.log('=== Accept Friend Request ===');
  console.log('User ID:', req.user.userId);
  console.log('Request body:', req.body);
  
  const { requesterId } = req.body;
  try {
    const result = await Friend.acceptRequest(req.user.userId, requesterId);
    console.log('Accept result:', result);
    if (!result) {
      return res.status(400).json({ message: 'Friend request not found or already accepted.' });
    }
    
    const User = require('../models/User');
    const accepter = await User.findById(req.user.userId);
    
    notifyFriendRequestAccepted(requesterId, req.user.userId, accepter.username);
    
    res.json({ message: 'Friend request accepted.', request: result });
  } catch (err) {
    console.error('Error accepting friend request:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.post('/reject', authenticateToken, async (req, res) => {
  const { requesterId } = req.body;
  try {
    const result = await Friend.rejectRequest(req.user.userId, requesterId);
    if (!result) {
      return res.status(400).json({ message: 'Friend request not found.' });
    }
    res.json({ message: 'Friend request rejected.' });
  } catch (err) {
    console.error('Error rejecting friend request:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/search', authenticateToken, async (req, res) => {
  console.log('=== Search Users Route Hit ===');
  console.log('Incoming request query:', req.query);
  console.log('Current user ID:', req.user.userId);
  
  const { q } = req.query;
  try {
    if (!q || q.trim().length < 2) {
      console.log('Search query too short:', q);
      return res.status(400).json({ message: 'Search query must be at least 2 characters long.' });
    }
    
    console.log('Searching for users with query:', q);
    const User = require('../models/User');
    const users = await User.search(q);
    
    console.log('Raw search results:', users);
    
    const filteredUsers = users.filter(user => user.id !== req.user.userId);
    
    console.log('Filtered search results:', filteredUsers);
    
    res.json(filteredUsers);
  } catch (err) {
    console.error('Error searching users:', err);
    console.error('Error stack:', err.stack);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.get('/:friendId', authenticateToken, async (req, res) => {
  const { friendId } = req.params;
  try {
    const friendInfo = await Friend.getFriendInfo(req.user.userId, friendId);
    if (!friendInfo) {
      return res.status(404).json({ message: 'Friend not found.' });
    }
    res.json(friendInfo);
  } catch (err) {
    console.error('Error getting friend info:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.delete('/:friendId', authenticateToken, async (req, res) => {
  console.log('=== Delete Friend ===');
  console.log('User ID:', req.user.userId);
  console.log('Friend ID:', req.params.friendId);
  
  const { friendId } = req.params;
  try {
    const deleted = await Friend.deleteFriend(req.user.userId, friendId);
    if (!deleted) {
      return res.status(404).json({ message: 'Friend relationship not found.' });
    }
    
    notifyFriendDeleted(parseInt(friendId), req.user.userId);
    
    res.json({ message: 'Friend deleted successfully.' });
  } catch (err) {
    console.error('Error deleting friend:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

router.put('/:friendId/note', authenticateToken, async (req, res) => {
  const { friendId } = req.params;
  const { note } = req.body;
  try {
    const result = await Friend.updateFriendNote(req.user.userId, friendId, note || '');
    if (!result) {
      return res.status(404).json({ message: 'Friend relationship not found.' });
    }
    res.json({ message: 'Friend note updated successfully.', note: result.note });
  } catch (err) {
    console.error('Error updating friend note:', err);
    res.status(500).json({ message: 'Internal server error.' });
  }
});

module.exports = router;
