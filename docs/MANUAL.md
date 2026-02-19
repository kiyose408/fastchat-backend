# FastChat 后端使用说明书

## 文档信息

| 项目 | 内容 |
|------|------|
| 软件名称 | FastChat Backend |
| 版本号 | v0.1.3 |
| 编写日期 | 2026年2月 |
| 适用平台 | Node.js 18+ |

---

## 目录

1. [系统概述](#1-系统概述)
2. [环境要求](#2-环境要求)
3. [安装部署](#3-安装部署)
4. [配置说明](#4-配置说明)
5. [运行管理](#5-运行管理)
6. [API使用指南](#6-api使用指南)
7. [数据库管理](#7-数据库管理)
8. [故障排查](#8-故障排查)

---

## 1. 系统概述

### 1.1 简介

FastChat Backend 是 FastChat 即时通讯应用的后端服务，提供用户认证、好友管理、消息收发、文件上传等功能。

### 1.2 核心功能

| 模块 | 功能 |
|------|------|
| 用户认证 | 注册、登录、JWT认证 |
| 好友管理 | 搜索、添加、删除好友 |
| 消息服务 | 文本/图片/文件消息 |
| 实时通信 | WebSocket 实时推送 |
| 文件服务 | 头像、图片、文件上传 |

---

## 2. 环境要求

### 2.1 软件要求

| 软件 | 版本要求 |
|------|----------|
| Node.js | 18.0.0 及以上 |
| PostgreSQL | 14.0 及以上 |
| npm | 9.0.0 及以上 |

### 2.2 硬件要求

| 项目 | 最低配置 | 推荐配置 |
|------|----------|----------|
| CPU | 2核 | 4核及以上 |
| 内存 | 2GB | 4GB及以上 |
| 磁盘 | 10GB | 50GB及以上 |

### 2.3 网络要求

| 端口 | 用途 |
|------|------|
| 3000 | HTTP + WebSocket 服务 |
| 5432 | PostgreSQL 数据库 |

---

## 3. 安装部署

### 3.1 获取代码

```bash
git clone <repository-url>
cd fastchat-backend
```

### 3.2 安装依赖

```bash
npm install
```

### 3.3 数据库初始化

**步骤1：创建数据库**

```bash
psql -U postgres
```

```sql
CREATE DATABASE fastchat;
```

**步骤2：运行迁移脚本**

```bash
psql -U postgres -d fastchat -f migrations/001-init.sql
psql -U postgres -d fastchat -f migrations/002-add-note.sql
psql -U postgres -d fastchat -f migrations/003-add-recalled.sql
psql -U postgres -d fastchat -f migrations/004-add-file-fields.sql
psql -U postgres -d fastchat -f migrations/005-user-online-status.sql
psql -U postgres -d fastchat -f migrations/006-message-read-status.sql
```

### 3.4 配置环境变量

创建 `.env` 文件：

```env
# 服务端口
PORT=3000

# 数据库配置
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=fastchat

# JWT 配置
JWT_SECRET=your_jwt_secret_key_here
```

### 3.5 启动服务

```bash
# 开发模式（带热重载）
npm run dev

# 生产模式
npm start
```

### 3.6 验证部署

访问健康检查端点：

```bash
curl http://localhost:3000/health
```

预期响应：
```json
{"status":"OK","timestamp":"2026-02-19T..."}
```

---

## 4. 配置说明

### 4.1 环境变量

| 变量名 | 必填 | 说明 | 默认值 |
|--------|------|------|--------|
| PORT | 否 | 服务端口 | 3000 |
| DB_HOST | 是 | 数据库主机 | - |
| DB_PORT | 否 | 数据库端口 | 5432 |
| DB_USER | 是 | 数据库用户 | - |
| DB_PASSWORD | 是 | 数据库密码 | - |
| DB_NAME | 是 | 数据库名称 | - |
| JWT_SECRET | 是 | JWT 密钥 | - |

### 4.2 文件上传配置

上传文件存储在 `uploads/` 目录：

| 目录 | 用途 | 大小限制 |
|------|------|----------|
| uploads/avatars/ | 用户头像 | 5MB |
| uploads/ | 图片和文件 | 10MB |

### 4.3 安全配置

**JWT 密钥要求：**
- 最少 32 个字符
- 包含大小写字母、数字、特殊字符
- 不要使用容易猜测的字符串

**生产环境建议：**
```bash
# 生成随机 JWT 密钥
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

---

## 5. 运行管理

### 5.1 启动服务

```bash
# 前台运行
npm start

# 后台运行 (Linux)
nohup npm start &

# 使用 PM2 (推荐)
pm2 start src/server.js --name fastchat-api
```

### 5.2 停止服务

```bash
# 前台运行
Ctrl + C

# 使用 PM2
pm2 stop fastchat-api
```

### 5.3 查看日志

```bash
# 前台运行 - 直接查看控制台输出

# 使用 PM2
pm2 logs fastchat-api
```

### 5.4 重启服务

```bash
# 使用 PM2
pm2 restart fastchat-api
```

---

## 6. API使用指南

### 6.1 认证接口

**注册用户**

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","email":"test@example.com","password":"password123"}'
```

**用户登录**

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"password123"}'
```

响应示例：
```json
{
  "message": "Login successful.",
  "user": { "id": 1, "username": "testuser", "email": "test@example.com" },
  "token": "eyJhbGciOiJIUzI1NiIs..."
}
```

### 6.2 受保护接口

所有受保护接口需要在请求头携带 Token：

```bash
curl -H "Authorization: Bearer <token>" http://localhost:3000/api/friends
```

### 6.3 文件上传

**上传头像**

```bash
curl -X POST http://localhost:3000/api/upload/avatar \
  -H "Authorization: Bearer <token>" \
  -F "avatar=@/path/to/avatar.jpg"
```

---

## 7. 数据库管理

### 7.1 备份数据库

```bash
pg_dump -U postgres fastchat > backup_$(date +%Y%m%d).sql
```

### 7.2 恢复数据库

```bash
psql -U postgres fastchat < backup_20260219.sql
```

### 7.3 查看数据

```bash
psql -U postgres -d fastchat

# 查看用户
SELECT id, username, email, is_online FROM users;

# 查看消息
SELECT id, sender_id, recipient_id, message_type, created_at FROM messages ORDER BY created_at DESC LIMIT 10;

# 查看好友关系
SELECT * FROM friends;
```

### 7.4 清理测试数据

```sql
-- 删除测试用户的消息
DELETE FROM messages WHERE sender_id IN (SELECT id FROM users WHERE username LIKE 'test%');

-- 删除测试用户
DELETE FROM users WHERE username LIKE 'test%';
```

---

## 8. 故障排查

### 8.1 服务无法启动

**检查端口占用：**
```bash
# Windows
netstat -ano | findstr :3000

# Linux
lsof -i :3000
```

**解决方案：**
1. 停止占用端口的进程
2. 或修改 `.env` 中的 `PORT`

### 8.2 数据库连接失败

**检查项：**
1. PostgreSQL 服务是否运行
2. 数据库是否存在
3. 用户名密码是否正确
4. 网络是否可达

**检查 PostgreSQL 状态：**
```bash
# Windows
sc query postgresql-x64-14

# Linux
systemctl status postgresql
```

### 8.3 WebSocket 连接失败

**检查项：**
1. 服务是否正常启动
2. 防火墙是否开放端口
3. 客户端 Token 是否有效

### 8.4 文件上传失败

**可能原因：**
1. 文件超过大小限制
2. uploads 目录权限不足
3. 磁盘空间不足

**解决方案：**
```bash
# 检查目录权限
ls -la uploads/

# 创建目录
mkdir -p uploads/avatars

# 检查磁盘空间
df -h
```

### 8.5 JWT 验证失败

**可能原因：**
1. Token 过期
2. JWT_SECRET 配置不一致
3. Token 格式错误

**解决方案：**
1. 重新登录获取新 Token
2. 检查 JWT_SECRET 配置
3. 确认请求头格式：`Authorization: Bearer <token>`

---

## 附录

### A. 常用命令

| 命令 | 说明 |
|------|------|
| `npm start` | 启动服务 |
| `npm run dev` | 开发模式启动 |
| `npm install` | 安装依赖 |
| `pm2 start src/server.js` | PM2 启动 |
| `pm2 logs` | 查看日志 |
| `pm2 restart all` | 重启所有服务 |

### B. 日志说明

| 日志内容 | 说明 |
|----------|------|
| `Server is running on port 3000` | 服务启动成功 |
| `Database connected successfully` | 数据库连接成功 |
| `WebSocket authenticated user ID: X` | WebSocket 认证成功 |
| `User X is now online` | 用户上线 |
| `Message sent to online user X` | 消息发送成功 |

### C. 性能监控

```bash
# 使用 PM2 监控
pm2 monit

# 查看进程状态
pm2 status
```

---

*文档版本：v1.0*
*最后更新：2026年2月*
