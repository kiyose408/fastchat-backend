// src/websocket/handlers.js
const WebSocket = require('ws');
const pool = require('../config/db');

async function handleMessage(data, senderId, clients) {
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

async function handleFileMessage(data, senderId, clients) {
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

async function handleMarkRead(data, recipientId, clients) {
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

async function handleRecallMessage(data, senderId, clients) {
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

module.exports = {
  handleMessage,
  handleFileMessage,
  handleMarkRead,
  handleRecallMessage
};
