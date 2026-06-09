'use strict';

const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const morgan = require('morgan');
const compression = require('compression');
const path = require('path');
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const logger = require('./utils/logger');
const swaggerSpec = require('./docs/swagger');
const { apiLimiter } = require('./middlewares/rateLimiter.middleware');
const { errorHandler, notFound } = require('./middlewares/error.middleware');

// Route imports
const authRoutes         = require('./modules/auth/routes/auth.routes');
const userRoutes         = require('./modules/users/routes/user.routes');
const chatRoutes         = require('./modules/chats/routes/chat.routes');
const messageRoutes      = require('./modules/messages/routes/message.routes');
const groupRoutes        = require('./modules/groups/routes/group.routes');
const notificationRoutes = require('./modules/notifications/routes/notification.routes');
const adminRoutes        = require('./modules/admin/routes/admin.routes');

const app = express();

// ── Security ─────────────────────────────────────────────────────
app.use(helmet({
  crossOriginResourcePolicy: { policy: 'cross-origin' }, // allow media files
}));

app.use(cors({
  origin: config.cors.origin,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
  credentials: true,
}));

// ── Body Parsing ─────────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// ── Compression ──────────────────────────────────────────────────
app.use(compression());

// ── Request Logging ──────────────────────────────────────────────
if (config.env !== 'test') {
  app.use(morgan('combined', {
    stream: { write: (msg) => logger.http(msg.trim()) },
    skip: (req) => req.url === '/health',
  }));
}

// ── Static Files (uploads) ───────────────────────────────────────
app.use('/uploads', express.static(path.join(process.cwd(), config.upload.path)));

// ── Health Check ─────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    environment: config.env,
  });
});

// ── Swagger Documentation ────────────────────────────────────────
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: 'ChatApp API Docs',
  customCss: '.swagger-ui .topbar { display: none }',
  swaggerOptions: { persistAuthorization: true },
}));

// Serve raw spec for tooling
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));

// ── API Routes ───────────────────────────────────────────────────
app.use('/api/v1', apiLimiter);

app.use('/api/v1/auth',          authRoutes);
app.use('/api/v1/users',         userRoutes);
app.use('/api/v1/chats',         chatRoutes);
app.use('/api/v1',               messageRoutes);   // /api/v1/chats/:chatId/messages
app.use('/api/v1/groups',        groupRoutes);
app.use('/api/v1/notifications', notificationRoutes);
app.use('/api/v1/admin',         adminRoutes);

// ── 404 & Error Handler ──────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);

module.exports = app;
