# FastChat Backend

基于 Node.js、Express、WebSocket 和 PostgreSQL 的实时聊天应用后端服务。

## 特性

- **用户认证**: JWT (JSON Web Tokens) 安全登录注册
- **实时通信**: WebSocket 实时消息传递
- **好友系统**: 搜索、添加、删除好友，修改备注
- **消息管理**: 文本/图片/文件消息，已读状态，消息撤回
- **文件上传**: 头像、图片、文件上传支持
- **消息搜索**: 全文搜索历史消息
- **在线状态**: 用户在线状态实时广播

## 技术栈

| 技术 | 说明 |
|------|------|
| Node.js | 运行环境 |
| Express.js | Web 框架 |
| WebSocket (ws) | 实时通信 |
| PostgreSQL | 数据库 |
| JWT | 身份认证 |
| bcryptjs | 密码加密 |
| multer | 文件上传 |

## 项目结构

```
fastchat-backend/
├── src/
│   ├── config/              # 配置
│   │   └── db.js            # 数据库连接池
│   ├── middleware/          # 中间件
│   │   └── auth.js          # JWT 认证中间件
│   ├── models/              # 数据模型
│   │   ├── User.js          # 用户模型
│   │   ├── Friend.js        # 好友模型
│   │   └── Message.js       # 消息模型
│   ├── routes/              # API 路由
│   │   ├── auth.js          # 认证路由
│   │   ├── friends.js       # 好友路由
│   │   ├── messages.js      # 消息路由
│   │   └── upload.js        # 上传路由
│   ├── websocket/           # WebSocket 模块
│   │   ├── index.js         # 服务器初始化
│   │   └── handlers.js      # 消息处理器
│   ├── utils/
│   │   └── helpers.js       # 工具函数
│   └── server.js            # 应用入口
├── migrations/              # 数据库迁移脚本
│   ├── 001-init.sql
│   ├── 002-add-note.sql
│   ├── 003-add-recalled.sql
│   ├── 004-add-file-fields.sql
│   ├── 005-user-online-status.sql
│   └── 006-message-read-status.sql
├── scripts/                 # 工具脚本
├── tests/                   # 测试文件
├── uploads/                 # 上传文件目录
│   └── avatars/             # 头像存储
├── .env                     # 环境变量
└── package.json             # 项目配置
```

## 安装部署

### 1. 安装依赖

```bash
npm install
```

### 2. 配置环境变量

创建 `.env` 文件：

```env
PORT=3000
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=fastchat
JWT_SECRET=your_jwt_secret_key
```

### 3. 初始化数据库

```bash
# 创建数据库
psql -U postgres -c "CREATE DATABASE fastchat;"

# 运行迁移脚本
psql -U postgres -d fastchat -f migrations/001-init.sql
psql -U postgres -d fastchat -f migrations/002-add-note.sql
psql -U postgres -d fastchat -f migrations/003-add-recalled.sql
psql -U postgres -d fastchat -f migrations/004-add-file-fields.sql
psql -U postgres -d fastchat -f migrations/005-user-online-status.sql
psql -U postgres -d fastchat -f migrations/006-message-read-status.sql
```

### 4. 启动服务

```bash
# 开发模式
npm run dev

# 生产模式
npm start
```

## API 接口

### 认证接口 `/api/auth`

| 方法 | 路径 | 说明 |
|------|------|------|
| POST | /register | 用户注册 |
| POST | /login | 用户登录 |

**注册请求：**
```json
{
  "username": "string",
  "email": "string",
  "password": "string"
}
```

**登录请求：**
```json
{
  "username": "string",
  "password": "string"
}
```

### 用户接口 `/api/users`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /me | 获取当前用户信息 |
| GET | / | 获取用户列表 |

### 好友接口 `/api/friends`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | / | 获取好友列表 |
| GET | /requests | 获取好友请求 |
| GET | /search?q=xxx | 搜索用户 |
| GET | /:friendId | 获取好友详情 |
| POST | /request | 发送好友请求 |
| POST | /accept | 接受好友请求 |
| POST | /reject | 拒绝好友请求 |
| DELETE | /:friendId | 删除好友 |
| PUT | /:friendId/note | 修改好友备注 |

### 消息接口 `/api/messages`

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | / | 获取所有消息 |
| GET | /conversation/:id | 获取对话记录 |
| GET | /unread-count | 获取未读消息数 |
| GET | /search?q=xxx | 搜索消息 |
| POST | /send | 发送消息 |
| POST | /mark-read | 标记已读 |

### 上传接口 `/api/upload`

| 方法 | 路径 | 说明 | 限制 |
|------|------|------|------|
| POST | /avatar | 上传头像 | 5MB, 图片格式 |
| POST | /image | 上传图片 | 10MB |
| POST | /file | 上传文件 | 10MB |

## WebSocket 消息类型

### 客户端 → 服务器

| 类型 | 说明 |
|------|------|
| send_message | 发送文本消息 |
| send_file | 发送文件消息 |
| mark_read | 标记消息已读 |
| recall_message | 撤回消息 |
| ping | 心跳检测 |

### 服务器 → 客户端

| 类型 | 说明 |
|------|------|
| connected | 连接成功 |
| new_message | 收到新消息 |
| message_sent | 消息发送成功 |
| message_recalled | 消息撤回通知 |
| messages_read | 已读回执 |
| friend_request | 好友请求通知 |
| friend_request_accepted | 好友请求被接受 |
| friend_deleted | 被好友删除 |
| user_status | 用户状态变化 |
| pong | 心跳响应 |

## 数据库设计

### users 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | SERIAL | 主键 |
| username | VARCHAR(50) | 用户名(唯一) |
| email | VARCHAR(100) | 邮箱(唯一) |
| password_hash | TEXT | 密码哈希 |
| avatar_url | TEXT | 头像URL |
| is_online | BOOLEAN | 在线状态 |
| last_seen | TIMESTAMP | 最后在线时间 |
| created_at | TIMESTAMP | 创建时间 |

### friends 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | SERIAL | 主键 |
| user_id | INTEGER | 用户ID |
| friend_id | INTEGER | 好友ID |
| status | VARCHAR(20) | 状态 (pending/accepted) |
| note | TEXT | 好友备注 |
| created_at | TIMESTAMP | 创建时间 |

### messages 表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | SERIAL | 主键 |
| sender_id | INTEGER | 发送者ID |
| recipient_id | INTEGER | 接收者ID |
| content | TEXT | 消息内容 |
| message_type | VARCHAR(20) | 消息类型 (text/image/file) |
| file_url | TEXT | 文件URL |
| file_name | VARCHAR(255) | 文件名 |
| is_read | BOOLEAN | 已读状态 |
| read_at | TIMESTAMP | 已读时间 |
| is_recalled | BOOLEAN | 是否撤回 |
| recalled_at | TIMESTAMP | 撤回时间 |
| created_at | TIMESTAMP | 创建时间 |

## 安全注意事项

- `.env` 文件不要提交到版本控制
- 生产环境使用强随机 JWT 密钥
- 所有 API 端点包含输入验证
- 启用速率限制防止滥用
- 使用 Helmet 添加安全 HTTP 头

## 开发命令

```bash
# 安装依赖
npm install

# 启动开发服务器
npm run dev

# 启动生产服务器
npm start

# 创建测试用户
node scripts/create-test-user.js

# 运行测试
node tests/test-login.js
```

## 文档

- [架构说明](docs/ARCHITECTURE.md) - 系统架构设计
- [API文档](docs/API.md) - 详细API文档

## 许可证

MIT License
