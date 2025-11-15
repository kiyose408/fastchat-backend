
# FastChat Backend

一个基于 Node.js、Express、WebSocket 和 PostgreSQL 的实时聊天应用后端。

## 🚀 特性

- **用户认证**: 使用 JWT (JSON Web Tokens) 实现安全的用户登录和注册。
- **实时通信**: 通过 WebSocket 实现实时消息传递。
- **好友系统**: 支持添加、接受好友请求和管理好友列表。
- **消息管理**: 支持发送文本消息和获取聊天记录。
- **安全**: 包含基本的安全头、速率限制和输入验证。
- **可扩展**: 清晰的项目结构，易于扩展和维护。

## 🛠️ 技术栈

- **后端框架**: [Node.js](https://nodejs.org/) + [Express.js](https://expressjs.com/)
- **实时通信**: [WebSocket (ws)](https://www.npmjs.com/package/ws)
- **数据库**: [PostgreSQL](https://www.postgresql.org/)
- **身份验证**: [JWT (jsonwebtoken)](https://www.npmjs.com/package/jsonwebtoken)
- **密码加密**: [bcryptjs](https://www.npmjs.com/package/bcryptjs)
- **输入验证**: [express-validator](https://www.npmjs.com/package/express-validator)
- **安全**: [Helmet](https://www.npmjs.com/package/helmet), [express-rate-limit](https://www.npmjs.com/package/express-rate-limit)
- **环境变量**: [dotenv](https://www.npmjs.com/package/dotenv)
- **开发工具**: [Nodemon](https://www.npmjs.com/package/nodemon) (开发时使用)

## 📁 项目结构

```text
fastchat-backend/
├── package.json          # 项目元数据和依赖
├── .env                  # 环境变量 (请勿提交到 Git)
├── .gitignore            # Git 忽略文件列表
├── README.md             # 本文档
├── src/
│   ├── config/
│   │   ├── db.js         # 数据库连接配置
│   │   └── websocket.js  # WebSocket 服务器配置
│   ├── middleware/
│   │   └── auth.js       # JWT 认证中间件
│   ├── models/
│   │   ├── User.js       # 用户模型
│   │   ├── Message.js    # 消息模型
│   │   └── Friend.js     # 好友模型
│   ├── routes/
│   │   ├── auth.js       # 认证路由 (登录/注册)
│   │   ├── users.js      # 用户相关路由
│   │   ├── messages.js   # 消息相关路由
│   │   └── friends.js    # 好友相关路由
│   ├── utils/
│   │   └── helpers.js    # 工具函数 (如密码加密)
│   └── server.js         # 应用程序入口点
└── init.sql              # 数据库初始化脚本
```

## 📦 安装

### 1. 克隆仓库

```bash
git clone <你的仓库 URL>
cd fastchat-backend
```

### 2. 安装依赖

```bash
npm install
```

### 3. 配置环境变量

创建一个 `.env` 文件在项目根目录，并填入以下配置：

```env
# 服务器端口
PORT=3000

# 数据库配置
DB_TYPE=postgres
DB_HOST=localhost
DB_PORT=5432
DB_NAME=fastchat_db
DB_USER=fastchat_user
DB_PASSWORD=your_secure_password

# JWT 密钥 (需要足够复杂，生产环境请使用强密钥)
JWT_SECRET=your_super_secret_jwt_key_here_change_this_for_production
```

> ⚠️ **重要:** `.env` 文件不应提交到 Git 仓库。它已被 `.gitignore` 忽略。

### 4. 初始化数据库

#### 使用 `init.sql` 脚本:

1.  确保你已安装并运行 PostgreSQL。
2.  在 PostgreSQL 中创建数据库 `fastchat_db`。
3.  使用 `psql` 命令行工具或其他 GUI 工具 (如 pgAdmin) 执行 `init.sql` 脚本。

    ```bash
    psql -U your_postgres_user -d fastchat_db -f init.sql
    ```

#### 或者使用 ORM (如 Sequelize/Prisma):

如果你计划使用 ORM，可以配置相应的迁移脚本。

## ▶️ 运行

### 开发模式

使用 `nodemon` 自动重启服务：

```bash
npm run dev
```

### 生产模式

启动服务器 (需要先安装 `pm2`):

```bash
# 全局安装 pm2
sudo npm install -g pm2

# 启动应用
pm2 start src/server.js --name "fastchat-server"

# 设置开机自启
pm2 startup
pm2 save
```

## 🔒 API 端点

### 认证

| 方法 | 路径           | 描述           |
| :--- | :------------- | :------------- |
| POST | `/api/auth/register` | 用户注册       |
| POST | `/api/auth/login`    | 用户登录       |

### 用户

| 方法 | 路径           | 描述               |
| :--- | :------------- | :----------------- |
| GET  | `/api/users/me`  | 获取当前用户信息   |
| GET  | `/api/users`     | 获取用户列表 (示例) |

### 消息

| 方法 | 路径                        | 描述                         |
| :--- | :-------------------------- | :--------------------------- |
| GET  | `/api/messages`             | 获取用户的所有消息           |
| GET  | `/api/messages/conversation/:recipientId` | 获取与特定用户的对话记录 |

### 好友

| 方法 | 路径                    | 描述                   |
| :--- | :---------------------- | :--------------------- |
| POST | `/api/friends/request`  | 发送好友请求           |
| GET  | `/api/friends`          | 获取好友列表           |
| GET  | `/api/friends/requests` | 获取待处理的好友请求   |
| POST | `/api/friends/accept`   | 接受好友请求           |

## 🧪 测试

目前项目未包含测试用例。建议使用 `Jest` 或 `Mocha` 等测试框架添加单元测试和集成测试。

## 📝 日志

应用会输出日志到终端。在生产环境中，建议配置日志记录工具 (如 Winston) 来集中管理日志。

## 🛡️ 安全注意事项

- **环境变量:** 确保 `.env` 文件不被提交到版本控制系统。
- **JWT 密钥:** 生产环境中使用强、随机的密钥。
- **输入验证:** 所有 API 端点都包含输入验证。
- **速率限制:** 默认启用了速率限制以防止滥用。
- **安全头:** 使用 Helmet 添加了基本的安全 HTTP 头。

## 📁 数据库设计 (init.sql)

### `users` 表

| 字段名         | 类型         | 描述             |
| :------------- | :----------- | :--------------- |
| id             | SERIAL       | 主键             |
| username       | VARCHAR(50)  | 用户名 (唯一)    |
| email          | VARCHAR(100) | 邮箱 (唯一)      |
| password_hash  | TEXT         | 密码哈希         |
| created_at     | TIMESTAMP    | 创建时间         |

### `messages` 表

| 字段名         | 类型         | 描述                 |
| :------------- | :----------- | :------------------- |
| id             | SERIAL       | 主键                 |
| sender_id      | INTEGER      | 发送者 ID (外键)     |
| recipient_id   | INTEGER      | 接收者 ID (外键)     |
| content        | TEXT         | 消息内容             |
| created_at     | TIMESTAMP    | 创建时间             |

### `friends` 表

| 字段名         | 类型         | 描述                     |
| :------------- | :----------- | :----------------------- |
| id             | SERIAL       | 主键                     |
| user_id        | INTEGER      | 用户 ID (外键)           |
| friend_id      | INTEGER      | 好友 ID (外键)           |
| status         | VARCHAR(20)  | 状态 ('pending', 'accepted') |
| created_at     | TIMESTAMP    | 创建时间                 |

## 🔄 部署到 Ubuntu 服务器

1.  在 Ubuntu 服务器上安装 Git 和 Node.js。
2.  克隆代码仓库。
3.  安装依赖 (`npm install`)。
4.  配置 `.env` 文件 (服务器特定配置)。
5.  初始化数据库 (运行 `init.sql`)。
6.  启动应用 (使用 `pm2` 或其他进程管理器)。
7.  配置防火墙允许端口访问。

## 🤝 贡献

欢迎提出 Issues 和 Pull Requests 来改进此项目。

