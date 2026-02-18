// src/config/websocket.js
const WebSocket = require('ws');
const jwt = require('jsonwebtoken');
const pool = require('./db');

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
                await handleMessage(data, userId);
                break;
              case 'send_file':
                await handleFileMessage(data, userId);
                break;
              case 'mark_read':
                await handleMarkRead(data, userId);
                break;
              case 'recall_message':
                await handleRecallMessage(data, userId);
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

async function handleMessage(data, senderId) {
  const { recipientId, content } = data;

  if (!recipientId || !content) {
    console.error('Missing recipientId or content in message.');
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_error',
        message: 'Missing recipientId or content.'
      }));
    }
    return;
  }

  try {
    const insertQuery = `
      INSERT INTO messages (sender_id, recipient_id, content, message_type, created_at)
      VALUES ($1, $2, $3, 'text', NOW())
      RETURNING id, sender_id, recipient_id, content, message_type, is_read, created_at
    `;
    const result = await pool.query(insertQuery, [senderId, recipientId, content]);
    const message = result.rows[0];

    const senderQuery = 'SELECT username FROM users WHERE id = $1';
    const senderResult = await pool.query(senderQuery, [senderId]);
    const senderUsername = senderResult.rows[0]?.username || 'Unknown';

    const recipientWs = clients.get(recipientId);
    if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
      recipientWs.send(JSON.stringify({
        type: 'new_message',
        message: {
          ...message,
          sender_username: senderUsername
        }
      }));
      console.log(`Message sent to online user ${recipientId}`);
    } else {
      console.log(`Recipient ${recipientId} is offline, message stored in database.`);
    }

    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_sent',
        message: message
      }));
    }
  } catch (err) {
    console.error('Error handling message:', err);
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_error',
        message: 'Failed to send message.'
      }));
    }
  }
}

async function handleFileMessage(data, senderId) {
  const { recipientId, fileUrl, fileName, messageType } = data;

  if (!recipientId || !fileUrl) {
    console.error('Missing recipientId or fileUrl in file message.');
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_error',
        message: 'Missing recipientId or fileUrl.'
      }));
    }
    return;
  }

  try {
    const insertQuery = `
      INSERT INTO messages (sender_id, recipient_id, content, message_type, file_url, file_name, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, NOW())
      RETURNING id, sender_id, recipient_id, content, message_type, file_url, file_name, is_read, created_at
    `;
    const result = await pool.query(insertQuery, [senderId, recipientId, fileName || '', messageType || 'file', fileUrl, fileName]);
    const message = result.rows[0];

    const senderQuery = 'SELECT username FROM users WHERE id = $1';
    const senderResult = await pool.query(senderQuery, [senderId]);
    const senderUsername = senderResult.rows[0]?.username || 'Unknown';

    const recipientWs = clients.get(recipientId);
    if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
      recipientWs.send(JSON.stringify({
        type: 'new_message',
        message: {
          ...message,
          sender_username: senderUsername
        }
      }));
      console.log(`File message sent to online user ${recipientId}`);
    } else {
      console.log(`Recipient ${recipientId} is offline, file message stored in database.`);
    }

    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_sent',
        message: message
      }));
    }
  } catch (err) {
    console.error('Error handling file message:', err);
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_error',
        message: 'Failed to send file message.'
      }));
    }
  }
}

async function handleMarkRead(data, recipientId) {
  const { senderId } = data;

  if (!senderId) {
    console.error('Missing senderId in mark_read.');
    return;
  }

  try {
    const result = await pool.query(`
      UPDATE messages 
      SET is_read = true, read_at = NOW()
      WHERE sender_id = $1 AND recipient_id = $2 AND is_read = false
      RETURNING id
    `, [senderId, recipientId]);

    const updatedCount = result.rows.length;
    console.log(`Marked ${updatedCount} messages as read from ${senderId} to ${recipientId}`);

    if (updatedCount > 0) {
      const senderWs = clients.get(senderId);
      if (senderWs && senderWs.readyState === WebSocket.OPEN) {
        senderWs.send(JSON.stringify({
          type: 'messages_read',
          recipientId: recipientId,
          readAt: new Date().toISOString()
        }));
        console.log(`Notified sender ${senderId} that messages were read`);
      }
    }
  } catch (err) {
    console.error('Error marking messages as read:', err);
  }
}

async function handleRecallMessage(data, senderId) {
  const { messageId, recipientId } = data;

  if (!messageId) {
    console.error('Missing messageId in recall_message.');
    return;
  }

  try {
    const checkResult = await pool.query(`
      SELECT sender_id, recipient_id FROM messages WHERE id = $1
    `, [messageId]);

    if (checkResult.rows.length === 0) {
      console.error('Message not found for recall.');
      const senderWs = clients.get(senderId);
      if (senderWs && senderWs.readyState === WebSocket.OPEN) {
        senderWs.send(JSON.stringify({
          type: 'error',
          message: 'Message not found.'
        }));
      }
      return;
    }

    const message = checkResult.rows[0];
    if (message.sender_id !== senderId) {
      console.error('User is not the sender of this message.');
      const senderWs = clients.get(senderId);
      if (senderWs && senderWs.readyState === WebSocket.OPEN) {
        senderWs.send(JSON.stringify({
          type: 'error',
          message: 'You can only recall your own messages.'
        }));
      }
      return;
    }

    const result = await pool.query(`
      UPDATE messages 
      SET is_recalled = true, recalled_at = NOW()
      WHERE id = $1 AND sender_id = $2
      RETURNING id
    `, [messageId, senderId]);

    if (result.rows.length > 0) {
      console.log(`Message ${messageId} recalled by user ${senderId}`);

      const senderWs = clients.get(senderId);
      if (senderWs && senderWs.readyState === WebSocket.OPEN) {
        senderWs.send(JSON.stringify({
          type: 'message_recalled',
          messageId: messageId
        }));
      }

      const otherUserId = message.recipient_id;
      const otherWs = clients.get(otherUserId);
      if (otherWs && otherWs.readyState === WebSocket.OPEN) {
        otherWs.send(JSON.stringify({
          type: 'message_recalled',
          messageId: messageId
        }));
        console.log(`Recall notification sent to user ${otherUserId}`);
      }
    }
  } catch (err) {
    console.error('Error recalling message:', err);
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'error',
        message: 'Failed to recall message.'
      }));
    }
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
