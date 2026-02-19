// src/websocket/index.js
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const pool = require('../config/db');
const { handleMessage, handleFileMessage, handleMarkRead, handleRecallMessage } = require('./handlers');

const clients = new Map();
let wss = null;

function initializeWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/websocket' });

  wss.on('connection', async (ws, req) => {
    console.log('New WebSocket connection attempt.');

    const token = req.url.split('?token=')[1];
    let decodedToken = null;
    
    if (token) {
      try {
        decodedToken = jwt.verify(token, process.env.JWT_SECRET);
        const userId = decodedToken.userId;
        console.log(`WebSocket authenticated user ID: ${userId}`);

        if (clients.has(userId)) {
          const oldWs = clients.get(userId);
          if (oldWs.readyState === WebSocket.OPEN) {
            oldWs.close();
          }
        }
        
        clients.set(userId, ws);
        ws.userId = userId;

        await pool.query('UPDATE users SET is_online = true WHERE id = $1', [userId]);
        console.log(`User ${userId} is now online`);
        
        await broadcastOnlineStatusToFriends(userId, true);

        ws.send(JSON.stringify({
          type: 'connected',
          message: 'WebSocket connected successfully.',
          userId: userId
        }));

        ws.on('message', async (message) => {
          try {
            const data = JSON.parse(message);
            console.log('Received WebSocket message:', data);

            switch (data.type) {
              case 'send_message':
                await handleMessage(data, userId, clients);
                break;
              case 'send_file':
                await handleFileMessage(data, userId, clients);
                break;
              case 'mark_read':
                await handleMarkRead(data, userId, clients);
                break;
              case 'recall_message':
                await handleRecallMessage(data, userId, clients);
                break;
              case 'ping':
                ws.send(JSON.stringify({ type: 'pong' }));
                break;
              default:
                ws.send(JSON.stringify({
                  type: 'error',
                  message: `Unknown message type: ${data.type}`
                }));
            }
          } catch (err) {
            console.error('Error processing WebSocket message:', err);
            ws.send(JSON.stringify({
              type: 'error',
              message: 'Invalid message format.'
            }));
          }
        });

        ws.on('close', async () => {
          console.log(`WebSocket connection closed for user ID: ${userId}`);
          if (clients.get(userId) === ws) {
            clients.delete(userId);
            await pool.query('UPDATE users SET is_online = false, last_seen = NOW() WHERE id = $1', [userId]);
            console.log(`User ${userId} is now offline`);
            await broadcastOnlineStatusToFriends(userId, false);
          }
        });

        ws.on('error', (err) => {
          console.error('WebSocket error:', err);
        });

      } catch (err) {
        console.error('WebSocket authentication failed:', err);
        ws.send(JSON.stringify({
          type: 'auth_error',
          message: 'Authentication failed.'
        }));
        ws.close();
      }
    } else {
      console.warn('No token provided for WebSocket connection.');
      ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Authentication required.'
      }));
      ws.close();
    }
  });
}

async function broadcastOnlineStatusToFriends(userId, isOnline) {
  try {
    const friendsResult = await pool.query(`
      SELECT DISTINCT 
        CASE 
          WHEN user_id = $1 THEN friend_id 
          ELSE user_id 
        END as friend_id
      FROM friends 
      WHERE (user_id = $1 OR friend_id = $1) AND status = 'accepted'
    `, [userId]);
    
    const friends = friendsResult.rows;
    
    for (const friend of friends) {
      const friendWs = clients.get(friend.friend_id);
      if (friendWs && friendWs.readyState === WebSocket.OPEN) {
        friendWs.send(JSON.stringify({
          type: 'user_status',
          userId: userId,
          isOnline: isOnline
        }));
        console.log(`Notified user ${friend.friend_id} about user ${userId}'s status change`);
      }
    }
  } catch (err) {
    console.error('Error broadcasting online status:', err);
  }
}

function notifyFriendRequest(recipientId, requesterId, requesterUsername, note) {
  const recipientWs = clients.get(recipientId);
  if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
    recipientWs.send(JSON.stringify({
      type: 'friend_request',
      data: {
        user_id: requesterId,
        username: requesterUsername,
        note: note
      }
    }));
    console.log(`Friend request notification sent to user ${recipientId}`);
    return true;
  }
  console.log(`User ${recipientId} is offline, friend request stored in database.`);
  return false;
}

function notifyFriendRequestAccepted(userId, friendId, friendUsername) {
  const userWs = clients.get(userId);
  if (userWs && userWs.readyState === WebSocket.OPEN) {
    userWs.send(JSON.stringify({
      type: 'friend_request_accepted',
      data: {
        friend_id: friendId,
        username: friendUsername
      }
    }));
    console.log(`Friend accepted notification sent to user ${userId}`);
    return true;
  }
  return false;
}

function notifyFriendDeleted(userId, friendId) {
  const userWs = clients.get(userId);
  if (userWs && userWs.readyState === WebSocket.OPEN) {
    userWs.send(JSON.stringify({
      type: 'friend_deleted',
      data: {
        friend_id: friendId
      }
    }));
    console.log(`Friend deleted notification sent to user ${userId}`);
    return true;
  }
  return false;
}

function isUserOnline(userId) {
  return clients.has(userId);
}

function getOnlineUsers() {
  return Array.from(clients.keys());
}

module.exports = {
  initializeWebSocket,
  notifyFriendRequest,
  notifyFriendRequestAccepted,
  notifyFriendDeleted,
  isUserOnline,
  getOnlineUsers
};
