const { Notification } = require('../database/models');
const logger = require('../utils/logger');

/**
 * Notification events:
 *   CLIENT → SERVER:  notification:mark_read, notification:get_unread_count
 *   SERVER → CLIENT:  notification:new, notification:unread_count
 */
module.exports = (io, socket, onlineUsers) => {
  const { user } = socket;

  socket.on('notification:mark_read', async ({ notificationId }) => {
    try {
      await Notification.update(
        { is_read: true, read_at: new Date() },
        { where: { id: notificationId, recipient_id: user.id } }
      );
      const count = await Notification.count({ where: { recipient_id: user.id, is_read: false } });
      socket.emit('notification:unread_count', { count });
    } catch (err) {
      logger.error('notification:mark_read error', { error: err.message });
    }
  });

  socket.on('notification:get_unread_count', async () => {
    try {
      const count = await Notification.count({ where: { recipient_id: user.id, is_read: false } });
      socket.emit('notification:unread_count', { count });
    } catch (err) {
      logger.error('notification:get_unread_count error', { error: err.message });
    }
  });
};

/**
 * Helper: emit a notification to a specific user if they're online.
 * Call this from services when you want to push a real-time notification.
 */
const emitNotification = (io, onlineUsers, recipientId, notification) => {
  const userData = onlineUsers.get(recipientId);
  if (userData) {
    io.to(userData.socketId).emit('notification:new', notification);
  }
};

module.exports.emitNotification = emitNotification;
