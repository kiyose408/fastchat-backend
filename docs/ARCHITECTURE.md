# FastChat 后端架构说明

## 文档信息

| 项目 | 内容 |
|------|------|
| 版本 | v1.0 |
| 日期 | 2026年2月 |
| 适用版本 | FastChat Backend v0.1.3 |

---

## 一、架构概览

### 1.1 整体架构

FastChat 后端采用 **分层架构** 设计：

```
┌─────────────────────────────────────────────────────────────┐
│                      路由层 (Routes)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │  auth.js    │  │ friends.js  │  │    messages.js      │  │
│  │  认证路由   │  │  好友路由   │  │     消息路由        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                      中间件层 (Middleware)                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   auth.js   │  │  validate   │  │    rate-limit       │  │
│  │  JWT认证    │  │   验证器    │  │     速率限制        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                      模型层 (Models)                         │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────┐  │
│  │   User.js   │  │  Friend.js  │  │    Message.js       │  │
│  │   用户模型  │  │   好友模型  │  │     消息模型        │  │
│  └─────────────┘  └─────────────┘  └─────────────────────┘  │
├─────────────────────────────────────────────────────────────┤
│                      数据层 (Data)                           │
│  ┌─────────────────────────────────────────────────────────┐│
│  │                    PostgreSQL                           ││
│  └─────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────┘
```

### 1.2 WebSocket 架构

```
┌─────────────────────────────────────────────────────────────┐
│                   WebSocket Server                           │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   index.js                           │    │
│  │  - 连接管理                                          │    │
│  │  - 认证验证                                          │    │
│  │  - 在线状态广播                                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                          ↓                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                  handlers.js                         │    │
│  │  - handleMessage        处理文本消息                 │    │
│  │  - handleFileMessage    处理文件消息                 │    │
│  │  - handleMarkRead       处理已读标记                 │    │
│  │  - handleRecallMessage  处理消息撤回                 │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

---

## 二、模块详解

### 2.1 路由层

#### 2.1.1 auth.js - 认证路由

```javascript
// 路由定义
POST /api/auth/register  // 用户注册
POST /api/auth/login     // 用户登录
```

**注册流程：**
```
请求 → 验证输入 → 检查用户是否存在 → 密码加密 → 创建用户 → 生成JWT → 返回响应
```

**登录流程：**
```
请求 → 验证输入 → 查找用户 → 验证密码 → 生成JWT → 返回响应
```

#### 2.1.2 friends.js - 好友路由

```javascript
// 路由定义
GET    /api/friends           // 获取好友列表
GET    /api/friends/requests  // 获取好友请求
GET    /api/friends/search    // 搜索用户
POST   /api/friends/request   // 发送好友请求
POST   /api/friends/accept    // 接受好友请求
POST   /api/friends/reject    // 拒绝好友请求
DELETE /api/friends/:id       // 删除好友
PUT    /api/friends/:id/note  // 修改好友备注
```

#### 2.1.3 messages.js - 消息路由

```javascript
// 路由定义
GET  /api/messages/conversation/:id  // 获取对话记录
GET  /api/messages/search            // 搜索消息
POST /api/messages/send              // 发送消息
POST /api/messages/mark-read         // 标记已读
```

#### 2.1.4 upload.js - 上传路由

```javascript
// 路由定义
POST /api/upload/avatar  // 上传头像 (5MB限制)
POST /api/upload/image   // 上传图片 (10MB限制)
POST /api/upload/file    // 上传文件 (10MB限制)
```

### 2.2 中间件层

#### 2.2.1 auth.js - JWT 认证中间件

```javascript
function authenticateToken(req, res, next) {
    // 1. 从请求头获取 token
    // 2. 验证 token 有效性
    // 3. 解码用户信息
    // 4. 注入到 req.user
    // 5. 调用 next()
}
```

**使用方式：**
```javascript
router.get('/protected', authenticateToken, (req, res) => {
    // req.user 包含用户信息
});
```

### 2.3 模型层

#### 2.3.1 User.js - 用户模型

```javascript
class User {
    // 创建用户
    static async create(username, email, passwordHash)
    
    // 查找用户
    static async findById(id)
    static async findByUsername(username)
    static async findByEmail(email)
    
    // 搜索用户
    static async search(query)
    
    // 更新
    static async updateAvatar(userId, avatarUrl)
    static async updateOnlineStatus(userId, isOnline)
    
    // 密码验证
    static async comparePassword(inputPassword, storedHash)
}
```

#### 2.3.2 Friend.js - 好友模型

```javascript
class Friend {
    // 好友请求
    static async sendRequest(userId, friendId, note)
    static async getRequests(userId)
    static async acceptRequest(userId, requesterId)
    static async rejectRequest(userId, requesterId)
    
    // 好友管理
    static async getFriends(userId)
    static async deleteFriend(userId, friendId)
    static async updateNote(userId, friendId, note)
    
    // 检查
    static async isFriend(userId, friendId)
    static async hasPendingRequest(userId, friendId)
}
```

#### 2.3.3 Message.js - 消息模型

```javascript
class Message {
    // 消息操作
    static async create(senderId, recipientId, content, type)
    static async getConversation(userId, friendId)
    static async markAsRead(senderId, recipientId)
    static async recall(messageId, senderId)
    
    // 搜索
    static async search(userId, query)
    
    // 统计
    static async getUnreadCount(userId)
}
```

### 2.4 WebSocket 模块

#### 2.4.1 index.js - 服务器初始化

```javascript
// 连接管理
const clients = new Map();  // userId -> WebSocket

function initializeWebSocket(server) {
    // 1. 创建 WebSocket 服务器
    // 2. 处理连接请求
    // 3. 验证 JWT token
    // 4. 管理客户端连接
    // 5. 广播在线状态
}

// 通知函数
function notifyFriendRequest(recipientId, requesterId, username, note)
function notifyFriendRequestAccepted(userId, friendId, username)
function notifyFriendDeleted(userId, friendId)
```

#### 2.4.2 handlers.js - 消息处理器

```javascript
// 处理文本消息
async function handleMessage(data, senderId, clients)

// 处理文件消息
async function handleFileMessage(data, senderId, clients)

// 处理已读标记
async function handleMarkRead(data, recipientId, clients)

// 处理消息撤回
async function handleRecallMessage(data, senderId, clients)
```

---

## 三、数据流

### 3.1 用户登录流程

```
客户端 → POST /api/auth/login
              ↓
         验证输入
              ↓
         查询用户 (User.findByUsername)
              ↓
         验证密码 (bcrypt.compare)
              ↓
         生成 JWT (jsonwebtoken.sign)
              ↓
         返回 { user, token }
              ↓
客户端 ← 存储 token
```

### 3.2 发送消息流程

```
客户端 → WebSocket send_message
              ↓
         handlers.handleMessage
              ↓
         验证数据
              ↓
         存储消息 (INSERT INTO messages)
              ↓
         获取发送者信息
              ↓
    ┌────────┴────────┐
    ↓                 ↓
接收者在线?         接收者离线?
    ↓                 ↓
推送 new_message   仅存储数据库
    ↓
发送 message_sent 给发送者
```

### 3.3 好友请求流程

```
客户端 → POST /api/friends/request
              ↓
         验证认证 (authenticateToken)
              ↓
         检查是否已是好友
              ↓
         创建好友请求 (Friend.sendRequest)
              ↓
         接收者在线?
         ┌────┴────┐
         ↓         ↓
        是        否
         ↓         ↓
   WebSocket推送   仅存储数据库
   friend_request
```

---

## 四、安全设计

### 4.1 认证机制

```
┌─────────────────────────────────────────────────────────────┐
│                      JWT 认证流程                            │
├─────────────────────────────────────────────────────────────┤
│  1. 用户登录 → 生成 JWT (包含 userId, 过期时间)              │
│  2. 客户端存储 JWT                                          │
│  3. 后续请求携带 Authorization: Bearer <token>              │
│  4. 服务端验证 JWT 签名和有效期                              │
│  5. 解码用户信息注入到请求对象                               │
└─────────────────────────────────────────────────────────────┘
```

### 4.2 密码安全

- 使用 bcryptjs 加密
- 盐值自动生成
- 比较使用恒定时间算法

### 4.3 安全中间件

```javascript
// Helmet - 安全 HTTP 头
app.use(helmet());

// CORS - 跨域控制
app.use(cors());

// Rate Limit - 速率限制
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));
```

---

## 五、扩展性设计

### 5.1 添加新的 API 接口

1. 在 `models/` 创建或扩展模型
2. 在 `routes/` 添加路由
3. 在 `server.js` 注册路由

### 5.2 添加新的 WebSocket 消息类型

1. 在 `handlers.js` 添加处理函数
2. 在 `index.js` 的 switch 中添加 case

### 5.3 添加数据库迁移

1. 在 `migrations/` 创建新 SQL 文件
2. 按序号命名 (007-xxx.sql)

---

## 六、性能优化

### 6.1 数据库优化

| 优化项 | 说明 |
|--------|------|
| 连接池 | 使用 pg 连接池 |
| 索引 | 关键字段建立索引 |
| 参数化查询 | 防止 SQL 注入 |

### 6.2 WebSocket 优化

| 优化项 | 说明 |
|--------|------|
| 心跳检测 | 检测连接存活 |
| 连接复用 | 单用户单连接 |
| 消息压缩 | 可选 gzip |

---

## 七、部署架构

### 7.1 单机部署

```
┌─────────────────────────────────────────────────────────────┐
│                        服务器                                │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                    Node.js                          │    │
│  │  - Express (HTTP :3000)                             │    │
│  │  - WebSocket (:3000/websocket)                      │    │
│  └─────────────────────────────────────────────────────┘    │
│                          ↓                                   │
│  ┌─────────────────────────────────────────────────────┐    │
│  │                   PostgreSQL                        │    │
│  │                   (:5432)                           │    │
│  └─────────────────────────────────────────────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 7.2 生产环境建议

- 使用 PM2 进程管理
- 使用 Nginx 反向代理
- 启用 HTTPS
- 配置日志收集
- 设置数据库备份

---

*文档版本：v1.0*
*最后更新：2026年2月*
