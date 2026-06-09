const jwt = require('jsonwebtoken');
const config = require('../config');
const { User } = require('../database/models');
const logger = require('../utils/logger');
const chatSocket = require('./chat.socket');
const groupSocket = require('./group.socket');
const presenceSocket = require('./presence.socket');
const notificationSocket = require('./notification.socket');

// In-memory presence store (use Redis in production multi-server setups)
const onlineUsers = new Map(); // userId → { socketId, connectedAt, rooms }

const initSocket = (io) => {
  // ── Middleware: JWT Auth ─────────────────────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token || socket.handshake.headers?.authorization?.split(' ')[1];
      if (!token) return next(new Error('Authentication token required'));

      const decoded = jwt.verify(token, config.jwt.accessSecret);
      const user = await User.findOne({ where: { id: decoded.id, status: 'ACTIVE' } });
      if (!user) return next(new Error('User not found'));

      socket.user = user;
      next();
    } catch (err) {
      logger.warn('Socket auth failed', { error: err.message });
      next(new Error('Invalid authentication token'));
    }
  });

  io.on('connection', async (socket) => {
    const { user } = socket;
    logger.info(`Socket connected: ${user.username} [${socket.id}]`);

    // ── Register user as online ──────────────────────────────────
    onlineUsers.set(user.id, { socketId: socket.id, connectedAt: new Date(), rooms: new Set() });

    await User.update(
      { is_online: true, socket_id: socket.id, last_seen: new Date() },
      { where: { id: user.id } }
    );

    // Broadcast online status to relevant users
    socket.broadcast.emit('user:online', {
      userId: user.id,
      username: user.username,
      is_online: true,
    });

    // ── Register event handlers ──────────────────────────────────
    chatSocket(io, socket, onlineUsers);
    groupSocket(io, socket, onlineUsers);
    presenceSocket(io, socket, onlineUsers);
    notificationSocket(io, socket, onlineUsers);

    // ── Disconnect ───────────────────────────────────────────────
    socket.on('disconnect', async (reason) => {
      logger.info(`Socket disconnected: ${user.username} [reason: ${reason}]`);

      onlineUsers.delete(user.id);

      await User.update(
        { is_online: false, socket_id: null, last_seen: new Date() },
        { where: { id: user.id } }
      );

      socket.broadcast.emit('user:offline', {
        userId: user.id,
        username: user.username,
        is_online: false,
        last_seen: new Date(),
      });
    });

    socket.on('error', (err) => {
      logger.error('Socket error', { userId: user.id, error: err.message });
    });
  });

  logger.info('Socket.IO initialized');
  return { io, onlineUsers };
};

module.exports = { initSocket, onlineUsers: new Map() };
