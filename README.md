# 💬 RealTime Chat App — Enterprise Backend

> A production-ready, scalable real-time chat backend built with **Node.js**, **Express**, **Socket.IO**, and **MySQL** — designed as a portfolio project demonstrating enterprise-grade architecture.

[![Node.js](https://img.shields.io/badge/Node.js-20.x-green)](https://nodejs.org)
[![Express](https://img.shields.io/badge/Express-4.x-lightgrey)](https://expressjs.com)
[![Socket.IO](https://img.shields.io/badge/Socket.IO-4.x-black)](https://socket.io)
[![MySQL](https://img.shields.io/badge/MySQL-8.0-blue)](https://mysql.com)
[![Sequelize](https://img.shields.io/badge/Sequelize-6.x-purple)](https://sequelize.org)
[![License](https://img.shields.io/badge/License-MIT-yellow)](LICENSE)

---

## 📐 Architecture Overview

```
┌─────────────────────────────────────────────────────────────┐
│                        NGINX (Reverse Proxy)                 │
│          Rate Limiting · SSL/TLS · WebSocket Upgrade         │
└─────────────────────────────┬───────────────────────────────┘
                               │
              ┌────────────────▼────────────────┐
              │        Node.js / Express         │
              │   REST API  ·  Socket.IO Server  │
              └────┬──────────────────┬──────────┘
                   │                  │
          ┌────────▼──────┐  ┌────────▼──────────┐
          │    MySQL 8.0  │  │   Redis (optional) │
          │  Sequelize ORM│  │  Presence / Cache  │
          └───────────────┘  └────────────────────┘
```

### Pattern: **MVC + Service + Repository**

```
Controller → Service → Repository → Sequelize ORM → MySQL
     ↕
Socket.IO (real-time layer runs alongside REST)
```

---

## ✨ Features

### Authentication
- [x] Register / Login / Logout
- [x] JWT Access Token (15m) + Refresh Token rotation (7d)
- [x] Logout from all devices
- [x] Change Password
- [x] Forgot / Reset Password (email token)
- [x] Role-based authorization — `USER` · `MODERATOR` · `ADMIN`

### One-to-One Chat
- [x] Create / find direct chat
- [x] Send, edit, delete messages
- [x] Message pagination
- [x] Read receipts (`SENT` → `DELIVERED` → `READ`)
- [x] Full-text message search
- [x] Reply to messages
- [x] Archive chat

### Group Chat
- [x] Create group with initial members
- [x] Add / remove members
- [x] Leave group with ownership transfer
- [x] Assign admin
- [x] Group invite link (generate / join)
- [x] Group avatar upload
- [x] Max 256 members per group

### Real-Time (Socket.IO)
- [x] Typing indicators
- [x] Online / offline presence
- [x] Last seen timestamps
- [x] Real-time message delivery
- [x] Read receipt sync
- [x] Room-based broadcasting
- [x] Multi-device support

### Media Uploads
- [x] Images, Videos, Audio, Documents via Multer
- [x] Local storage (S3-ready architecture)
- [x] File type & size validation

### Notifications
- [x] In-app notifications (new message, group invite, mention, system)
- [x] Unread count
- [x] Mark individual / all as read
- [x] Real-time push via Socket.IO

### Admin Panel
- [x] Dashboard statistics
- [x] User management (list, filter, search)
- [x] Ban / unban users
- [x] Change user roles
- [x] Remove messages

### Security
- [x] Helmet.js (15+ HTTP security headers)
- [x] CORS with allowlist
- [x] Rate limiting (general + auth-specific)
- [x] bcrypt password hashing (12 rounds)
- [x] JWT with rotation & revocation
- [x] SQL injection prevention (Sequelize parameterized queries)
- [x] XSS prevention
- [x] Input sanitization via Joi

---

## 🗂 Project Structure

```
chatapp/
├── src/
│   ├── config/
│   │   ├── index.js              # Centralized env config
│   │   └── database.js           # Sequelize CLI config
│   ├── database/
│   │   ├── models/               # Sequelize models + associations
│   │   ├── migrations/           # Schema migrations
│   │   └── seeders/              # Demo data
│   ├── modules/
│   │   ├── auth/                 # Register, login, JWT, password
│   │   ├── users/                # Profile, search, block
│   │   ├── chats/                # One-to-one conversations
│   │   ├── messages/             # Send, edit, delete, search
│   │   ├── groups/               # Group CRUD + membership
│   │   ├── notifications/        # In-app notifications
│   │   ├── media/                # File upload (Multer)
│   │   └── admin/                # Admin management
│   ├── middlewares/
│   │   ├── auth.middleware.js    # JWT verify + role auth
│   │   ├── validate.middleware.js# Joi validation
│   │   ├── error.middleware.js   # Global error handler
│   │   └── rateLimiter.middleware.js
│   ├── sockets/
│   │   ├── socket.js             # Main Socket.IO init + JWT auth
│   │   ├── chat.socket.js        # One-to-one events
│   │   ├── group.socket.js       # Group events
│   │   ├── presence.socket.js    # Online / last-seen
│   │   └── notification.socket.js# Real-time notifications
│   ├── utils/
│   │   ├── ApiError.js           # Custom error class
│   │   ├── ApiResponse.js        # Standardized responses
│   │   ├── logger.js             # Winston rotating logs
│   │   └── helpers.js            # Misc utilities
│   ├── docs/
│   │   ├── swagger.js            # OpenAPI 3.0 spec
│   │   └── swagger.paths.js      # JSDoc route annotations
│   ├── app.js                    # Express app setup
│   └── server.js                 # HTTP + Socket.IO bootstrap
├── tests/
│   ├── unit/                     # Jest unit tests
│   └── integration/              # Supertest integration tests
├── nginx/
│   └── nginx.conf                # Production Nginx config
├── Dockerfile
├── docker-compose.yml
├── ecosystem.config.js           # PM2 config
├── .sequelizerc                  # Sequelize CLI paths
├── .env.example
└── README.md
```

---

## 🗃 Database Schema (ER Overview)

```
users ────────────────────────────────────────────────────────
  id (PK, UUID)
  username (UNIQUE), email (UNIQUE), password
  full_name, avatar, bio, phone
  role: USER | MODERATOR | ADMIN
  status: ACTIVE | INACTIVE | BANNED | DELETED
  is_online, last_seen, socket_id

refresh_tokens ──────── user_id → users.id
  token (UNIQUE), expires_at, is_revoked, device_info, ip_address

blocked_users ─────────  blocker_id → users.id, blocked_id → users.id
  UNIQUE (blocker_id, blocked_id)

chats ───────────────────────────────────────────────────────
  id, type: ONE_TO_ONE | GROUP, last_message_id, last_message_at

chat_members ────────── chat_id → chats.id, user_id → users.id
  UNIQUE (chat_id, user_id), last_read_at, is_muted, is_archived

groups ──────────────── created_by → users.id
  name, description, avatar, max_members, is_public, invite_link (UNIQUE)

group_members ────────── group_id → groups.id, user_id → users.id
  role: MEMBER | ADMIN | SUPER_ADMIN, joined_at, last_read_at

messages ────────────── sender_id → users.id
  chat_id → chats.id (nullable), group_id → groups.id (nullable)
  reply_to_id (self-ref), type: TEXT|IMAGE|VIDEO|AUDIO|DOCUMENT|SYSTEM
  content, media_url, media_name, media_size, media_mime_type
  is_edited, edited_at, is_deleted, deleted_for_everyone

message_statuses ─────── message_id → messages.id, recipient_id → users.id
  status: SENT | DELIVERED | READ
  UNIQUE (message_id, recipient_id)

notifications ─────────  recipient_id → users.id, sender_id → users.id
  type: NEW_MESSAGE | GROUP_INVITE | MENTION | ADDED_TO_GROUP | SYSTEM
  title, body, data (JSON), is_read, read_at
```

---

## ⚡ Quick Start

### Prerequisites
- Node.js 18+
- MySQL 8.0
- npm 9+

### 1. Clone & Install

```bash
git clone https://github.com/arulpatron/chatapp.git
cd chatapp
npm install
```

### 2. Environment Setup

```bash
cp .env.example .env
# Edit .env with your values — especially DB credentials and JWT secrets
```

**Minimum required variables:**
```env
DB_HOST=localhost
DB_NAME=chatapp_db
DB_USER=root
DB_PASSWORD=yourpassword
JWT_ACCESS_SECRET=at_least_32_chars_long_random_string
JWT_REFRESH_SECRET=another_32_chars_long_random_string
```

### 3. Database Setup

```bash
# Create database
mysql -u root -p -e "CREATE DATABASE chatapp_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"

# Run migrations
npm run migrate

# Seed demo data
npm run seed
```

### 4. Start Development Server

```bash
npm run dev
```

Server starts at: `http://localhost:5000`

---

## 🌐 API Reference

### Base URL
```
http://localhost:5000/api/v1
```

### Swagger UI
```
http://localhost:5000/api-docs
```

Click **Authorize** → paste your JWT access token → test all endpoints interactively.

### Authentication Flow

```
1. POST /auth/register  →  { accessToken, refreshToken, user }
2. Use accessToken in header: Authorization: Bearer <token>
3. POST /auth/refresh-token  →  rotate tokens when access expires
4. POST /auth/logout  →  revoke refresh token
```

### Demo Accounts (after seeding)

| Role      | Email                | Password     |
|-----------|----------------------|--------------|
| ADMIN     | admin@chatapp.com    | Admin@1234   |
| USER      | arul@chatapp.com     | User@1234    |
| USER      | alice@chatapp.com    | User@1234    |
| MODERATOR | bob@chatapp.com      | User@1234    |

---

## 🔌 WebSocket Guide

### Connect

```javascript
import { io } from 'socket.io-client';

const socket = io('http://localhost:5000', {
  auth: { token: 'your_jwt_access_token' },
  transports: ['websocket'],
});

socket.on('connect', () => console.log('Connected:', socket.id));
socket.on('connect_error', (err) => console.error(err.message));
```

### One-to-One Chat

```javascript
// Join a chat room
socket.emit('chat:join', { chatId: 'uuid-of-chat' });

// Send a message
socket.emit('chat:send_message', {
  chatId: 'uuid-of-chat',
  content: 'Hello!',
  type: 'TEXT',
}, (response) => {
  console.log(response.message); // saved message
});

// Receive messages
socket.on('chat:new_message', (message) => {
  console.log('New message:', message);
});

// Typing indicators
socket.emit('chat:typing', { chatId });
socket.on('chat:typing', ({ userId, username }) => {
  console.log(`${username} is typing...`);
});

// Mark as read
socket.emit('chat:read_messages', { chatId, messageIds: ['msg-id-1'] });
socket.on('chat:message_read', ({ messageId, readBy, readAt }) => { /* update UI */ });
```

### Group Chat

```javascript
socket.emit('group:join', { groupId: 'uuid' });
socket.emit('group:send_message', { groupId, content: 'Hey team!', type: 'TEXT' });
socket.on('group:new_message', (message) => { /* handle */ });
socket.on('group:typing', ({ groupId, userId, username }) => { /* handle */ });
```

### Presence

```javascript
socket.on('user:online',  ({ userId }) => { /* update contact list */ });
socket.on('user:offline', ({ userId, last_seen }) => { /* show last seen */ });

socket.emit('presence:get_online_users');
socket.on('presence:online_users', ({ onlineUserIds }) => { /* render */ });
```

### Notifications

```javascript
socket.on('notification:new', (notification) => {
  showToast(notification.title, notification.body);
});

socket.emit('notification:get_unread_count');
socket.on('notification:unread_count', ({ count }) => { /* update badge */ });
```

---

## 🐳 Docker Deployment

```bash
# Copy and configure environment
cp .env.example .env
# Edit .env with production values

# Build and start all services
docker-compose up -d --build

# Run migrations inside container
docker-compose exec app npm run migrate
docker-compose exec app npm run seed

# View logs
docker-compose logs -f app

# Stop
docker-compose down
```

**Services:**
| Service | Internal Port | External Port |
|---------|--------------|---------------|
| App     | 5000         | 5000          |
| MySQL   | 3306         | 3307          |
| Redis   | 6379         | 6380          |
| Nginx   | 80/443       | 80/443        |

---

## ⚙️ PM2 Production

```bash
# Install PM2 globally
npm install -g pm2

# Start in production cluster mode
pm2 start ecosystem.config.js --env production

# Monitor
pm2 monit

# View logs
pm2 logs chatapp-api

# Reload (zero-downtime)
pm2 reload chatapp-api

# Save process list and enable startup
pm2 save
pm2 startup
```

---

## 🧪 Testing

```bash
# All tests
npm test

# Unit tests only
npm run test:unit

# Integration tests only
npm run test:integration

# Coverage report
npm run test:coverage
```

**Test Coverage Targets:**

| Module         | Coverage |
|----------------|----------|
| Auth Service   | 90%+     |
| Message Service| 85%+     |
| Group Service  | 80%+     |
| Middleware     | 85%+     |

---

## 📋 Available Scripts

| Command               | Description                          |
|-----------------------|--------------------------------------|
| `npm run dev`         | Start with nodemon (hot-reload)      |
| `npm start`           | Start production server              |
| `npm run migrate`     | Run all pending migrations           |
| `npm run migrate:undo`| Rollback all migrations              |
| `npm run seed`        | Insert demo data                     |
| `npm run seed:undo`   | Remove seeded data                   |
| `npm test`            | Run full test suite                  |
| `npm run test:coverage`| Generate coverage report            |

---

## 🔐 Response Format

**Success:**
```json
{
  "success": true,
  "message": "Message sent successfully",
  "data": { "id": "uuid", "content": "Hello!" },
  "meta": {
    "pagination": { "page": 1, "limit": 30, "total": 120, "totalPages": 4 }
  }
}
```

**Error:**
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    { "field": "email", "message": "must be a valid email" },
    { "field": "password", "message": "must contain uppercase, lowercase, number, and special character" }
  ]
}
```

---

## 🔧 Environment Variables Reference

| Variable                | Required | Default   | Description                      |
|-------------------------|----------|-----------|----------------------------------|
| `NODE_ENV`              | No       | development| Runtime environment             |
| `PORT`                  | No       | 5000      | Server port                      |
| `DB_HOST`               | Yes      | localhost | MySQL host                       |
| `DB_NAME`               | Yes      | —         | Database name                    |
| `DB_USER`               | Yes      | —         | DB username                      |
| `DB_PASSWORD`           | Yes      | —         | DB password                      |
| `JWT_ACCESS_SECRET`     | Yes      | —         | Min 32 chars                     |
| `JWT_REFRESH_SECRET`    | Yes      | —         | Min 32 chars, different from above|
| `JWT_ACCESS_EXPIRES_IN` | No       | 15m       | Access token TTL                 |
| `JWT_REFRESH_EXPIRES_IN`| No       | 7d        | Refresh token TTL                |
| `REDIS_HOST`            | No       | localhost | Redis host (optional feature)    |
| `CORS_ORIGIN`           | No       | localhost:3000 | Allowed frontend origin     |
| `SMTP_HOST`             | No       | —         | Email provider host              |
| `SMTP_USER`             | No       | —         | Email sender address             |
| `SMTP_PASS`             | No       | —         | Email app password               |
| `MAX_FILE_SIZE`         | No       | 10485760  | Max upload size (bytes)          |

---

## 🚀 Production Checklist

- [ ] Set strong `JWT_ACCESS_SECRET` and `JWT_REFRESH_SECRET` (32+ chars)
- [ ] Enable HTTPS with Let's Encrypt / ACM
- [ ] Set `NODE_ENV=production`
- [ ] Configure SMTP for password reset emails
- [ ] Set up log rotation (Winston handles this automatically)
- [ ] Configure MySQL backups
- [ ] Enable Redis for multi-instance presence tracking
- [ ] Configure AWS S3 credentials for media storage
- [ ] Set `CORS_ORIGIN` to your production frontend URL
- [ ] Review rate limit values for your traffic expectations

---

## 👨‍💻 Author

**Arul Kumar** — Junior Backend Developer  
📍 Chennai, India  
🔗 GitHub: [@arulpatron](https://github.com/arulpatron)  
🏢 Efficient Works

---

## 📄 License

MIT © 2024 Arul Kumar
