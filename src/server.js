'use strict';

require('dotenv').config();

const http = require('http');
const { Server } = require('socket.io');

const app = require('./app');
const config = require('./config');
const logger = require('./utils/logger');
const { sequelize } = require('./database/models');
const { initSocket } = require('./sockets/socket');

const server = http.createServer(app);

// ── Socket.IO ────────────────────────────────────────────────────
const io = new Server(server, {
  cors: {
    origin: config.cors.origin,
    methods: ['GET', 'POST'],
    credentials: true,
  },
  pingTimeout: 60000,
  pingInterval: 25000,
  transports: ['websocket', 'polling'],
});

// Attach io to app so controllers can emit if needed
app.set('io', io);
initSocket(io);

// ── Database Connection ──────────────────────────────────────────
const connectDB = async () => {
  try {
    await sequelize.authenticate();
    logger.info('✅  MySQL connected successfully');

    if (config.env === 'development') {
      // Sync only in dev — use migrations in production
      await sequelize.sync({ alter: false });
    }
  } catch (err) {
    logger.error('❌  DB connection failed', { error: err.message });
    process.exit(1);
  }
};

// ── Graceful Shutdown ────────────────────────────────────────────
const gracefulShutdown = (signal) => {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(async () => {
    try {
      await sequelize.close();
      logger.info('DB connection closed');
      process.exit(0);
    } catch (err) {
      logger.error('Error during shutdown', { error: err.message });
      process.exit(1);
    }
  });

  // Force kill after 30s
  setTimeout(() => {
    logger.error('Forceful shutdown after timeout');
    process.exit(1);
  }, 30000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Promise Rejection', { reason: String(reason) });
});

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack });
  process.exit(1);
});

// ── Start ────────────────────────────────────────────────────────
const start = async () => {
  await connectDB();

  server.listen(config.port, () => {
    logger.info(`🚀  Server running on port ${config.port} [${config.env}]`);
    logger.info(`📖  API Docs  → http://localhost:${config.port}/api-docs`);
    logger.info(`🔌  WebSocket → ws://localhost:${config.port}`);
  });
};

start();

module.exports = { app, server, io };
