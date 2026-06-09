const messageService = require('../modules/messages/services/message.service');
const logger = require('../utils/logger');

/**
 * Events:
 *   CLIENT → SERVER:  group:join, group:leave, group:send_message,
 *                     group:typing, group:stop_typing, group:read_messages
 *   SERVER → CLIENT:  group:new_message, group:member_joined, group:member_left,
 *                     group:typing, group:stop_typing, group:updated
 */
module.exports = (io, socket, onlineUsers) => {
  const { user } = socket;

  socket.on('group:join', ({ groupId }) => {
    socket.join(`group:${groupId}`);
    socket.to(`group:${groupId}`).emit('group:member_joined', {
      groupId,
      user: { id: user.id, username: user.username, full_name: user.full_name, avatar: user.avatar },
    });
  });

  socket.on('group:leave', ({ groupId }) => {
    socket.leave(`group:${groupId}`);
    socket.to(`group:${groupId}`).emit('group:member_left', {
      groupId,
      userId: user.id,
      username: user.username,
    });
  });

  socket.on('group:send_message', async ({ groupId, content, type = 'TEXT', replyToId }, callback) => {
    try {
      const message = await messageService.sendMessage({
        senderId: user.id,
        groupId,
        type,
        content,
        replyToId,
      });

      io.to(`group:${groupId}`).emit('group:new_message', message);

      if (callback) callback({ success: true, message });
    } catch (err) {
      logger.error('group:send_message error', { error: err.message });
      if (callback) callback({ success: false, error: err.message });
    }
  });

  socket.on('group:typing', ({ groupId }) => {
    socket.to(`group:${groupId}`).emit('group:typing', {
      groupId,
      userId: user.id,
      username: user.username,
    });
  });

  socket.on('group:stop_typing', ({ groupId }) => {
    socket.to(`group:${groupId}`).emit('group:stop_typing', {
      groupId,
      userId: user.id,
    });
  });

  socket.on('group:read_messages', async ({ groupId, messageIds }) => {
    try {
      for (const messageId of messageIds) {
        const updated = await messageService.markAsRead(messageId, user.id);
        if (updated) {
          io.to(`group:${groupId}`).emit('group:message_read', {
            messageId,
            readBy: user.id,
            readAt: new Date(),
          });
        }
      }
    } catch (err) {
      logger.error('group:read_messages error', { error: err.message });
    }
  });
};
