const { User } = require('../database/models');
const logger = require('../utils/logger');

/**
 * Presence events:
 *   CLIENT → SERVER:  presence:get_online_users, presence:ping
 *   SERVER → CLIENT:  presence:online_users, presence:user_status, presence:pong
 */
module.exports = (io, socket, onlineUsers) => {
  const { user } = socket;

  /** Client requests current online users */
  socket.on('presence:get_online_users', () => {
    const online = Array.from(onlineUsers.keys());
    socket.emit('presence:online_users', { onlineUserIds: online });
  });

  /** Heartbeat */
  socket.on('presence:ping', () => {
    socket.emit('presence:pong', { timestamp: new Date(), userId: user.id });
  });

  /** Request specific user's status */
  socket.on('presence:get_status', async ({ userId: targetId }) => {
    try {
      const targetUser = await User.findByPk(targetId, {
        attributes: ['id', 'is_online', 'last_seen'],
      });
      if (targetUser) {
        socket.emit('presence:user_status', {
          userId: targetId,
          is_online: targetUser.is_online,
          last_seen: targetUser.last_seen,
        });
      }
    } catch (err) {
      logger.error('presence:get_status error', { error: err.message });
    }
  });
};
