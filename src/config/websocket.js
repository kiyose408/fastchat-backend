// src/config/websocket.js
const WebSocket = require('ws');
const http = require('http');
const jwt = require('jsonwebtoken');
const pool = require('./db');

// 存储活跃的 WebSocket 连接
const clients = new Map(); // key: userId, value: ws connection

let wss = null;

// 初始化 WebSocket 服务器
function initializeWebSocket(server) {
  wss = new WebSocket.Server({ server, path: '/websocket' }); // 注意路径与 .env 中的一致

  wss.on('connection', async (ws, req) => {
    console.log('New WebSocket connection established.');

    // 1. 验证 JWT token (如果客户端发送了)
    const token = req.url.split('?token=')[1]; // 简单方式，实际项目中可能更复杂
    let decodedToken = null;
    if (token) {
      try {
        decodedToken = jwt.verify(token, process.env.JWT_SECRET); // 使用环境变量中的密钥
        const userId = decodedToken.userId;
        console.log(`WebSocket authenticated user ID: ${userId}`);

        // 2. 将连接与用户 ID 关联
        // (注意：这里只是简单关联，实际应用中可能需要更复杂的逻辑)
        clients.set(userId, ws);

        // 3. 发送欢迎消息给客户端
        ws.send(JSON.stringify({
          type: 'welcome',
          message: 'Connected to WebSocket server.',
          userId: userId
        }));

        // 4. 监听客户端消息
        ws.on('message', async (message) => {
          try {
            const data = JSON.parse(message);
            console.log('Received WebSocket message:', data);

            // 根据消息类型处理
            switch (data.type) {
              case 'send_message':
                await handleMessage(data, userId);
                break;
              case 'get_friends':
                await handleGetFriends(ws, userId);
                break;
              case 'send_file':
                // TODO: 实现文件发送逻辑
                ws.send(JSON.stringify({
                  type: 'file_error',
                  message: 'File sending not implemented yet.'
                }));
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

        // 5. 处理连接关闭
        ws.on('close', () => {
          console.log(`WebSocket connection closed for user ID: ${userId}`);
          clients.delete(userId); // 移除用户连接
        });

        // 6. 处理错误
        ws.on('error', (err) => {
          console.error('WebSocket error:', err);
          // 可以选择在此处断开连接
        });

      } catch (err) {
        console.error('WebSocket authentication failed:', err);
        ws.send(JSON.stringify({
          type: 'auth_error',
          message: 'Authentication failed.'
        }));
        ws.close(); // 关闭连接
      }
    } else {
      console.warn('No token provided for WebSocket connection.');
      ws.send(JSON.stringify({
        type: 'auth_error',
        message: 'Authentication required.'
      }));
      ws.close(); // 关闭连接
    }
  });
}

// 处理发送消息
async function handleMessage(data, senderId) {
  const { recipientId, content } = data;

  if (!recipientId || !content) {
    console.error('Missing recipientId or content in message.');
    return;
  }

  try {
    // 1. 保存消息到数据库
    const insertQuery = `
      INSERT INTO messages (sender_id, recipient_id, content, created_at)
      VALUES ($1, $2, $3, NOW())
      RETURNING id, sender_id, recipient_id, content, created_at
    `;
    const result = await pool.query(insertQuery, [senderId, recipientId, content]);
    const message = result.rows[0];

    // 2. 获取接收者 WebSocket 连接
    const recipientWs = clients.get(recipientId);
    if (recipientWs && recipientWs.readyState === WebSocket.OPEN) {
      // 3. 发送消息给接收者
      recipientWs.send(JSON.stringify({
        type: 'new_message',
        message: message
      }));
    } else {
      console.log(`Recipient ${recipientId} is offline.`);
      // 可以考虑存储离线消息
    }

    // 4. 发送确认回执给发送者 (可选)
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_sent',
        message: message
      }));
    }
  } catch (err) {
    console.error('Error handling message:', err);
    // 发送错误通知给发送者
    const senderWs = clients.get(senderId);
    if (senderWs && senderWs.readyState === WebSocket.OPEN) {
      senderWs.send(JSON.stringify({
        type: 'message_error',
        message: 'Failed to send message.'
      }));
    }
  }
}

// 处理获取好友列表
async function handleGetFriends(ws, userId) {
  try {
    // 获取用户的好友列表 (假设有一个 friends 表)
    // 这里简化为获取所有用户，实际应查询好友关系表
    const query = `
      SELECT id, username, email FROM users WHERE id != $1
    `;
    const result = await pool.query(query, [userId]);

    ws.send(JSON.stringify({
      type: 'friends_list',
      friends: result.rows
    }));
  } catch (err) {
    console.error('Error fetching friends:', err);
    ws.send(JSON.stringify({
      type: 'friends_error',
      message: 'Failed to fetch friends.'
    }));
  }
}

// 通过用户 ID 获取 WebSocket 连接
function getUserConnection(userId) {
  return clients.get(userId);
}

module.exports = {
  initializeWebSocket,
  getUserConnection
};