const messageService = require('../modules/messages/services/message.service');
const chatService = require('../modules/chats/services/chat.service');
const logger = require('../utils/logger');

/**
 * Events:
 *   CLIENT → SERVER:  chat:join, chat:leave, chat:send_message,
 *                     chat:typing, chat:stop_typing, chat:read_messages
 *   SERVER → CLIENT:  chat:new_message, chat:message_delivered, chat:message_read,
 *                     chat:typing, chat:stop_typing
 */
module.exports = (io, socket, onlineUsers) => {
  const { user } = socket;

  /** Join a chat room */
  socket.on('chat:join', ({ chatId }) => {
    socket.join(`chat:${chatId}`);
    logger.debug(`${user.username} joined room chat:${chatId}`);
  });

  /** Leave a chat room */
  socket.on('chat:leave', ({ chatId }) => {
    socket.leave(`chat:${chatId}`);
  });

  /** Send message via socket */
  socket.on('chat:send_message', async ({ chatId, content, type = 'TEXT', replyToId }, callback) => {
    try {
      const message = await messageService.sendMessage({
        senderId: user.id,
        chatId,
        type,
        content,
        replyToId,
      });

      // Emit to everyone in the chat room (including sender for multi-device)
      io.to(`chat:${chatId}`).emit('chat:new_message', message);

      // Mark as delivered for online recipients
      const members = await chatService.getChatById(chatId, user.id);
      for (const member of members.Members || []) {
        if (member.id !== user.id && onlineUsers.has(member.id)) {
          await messageService.markAsDelivered(message.id, member.id);
          io.to(`chat:${chatId}`).emit('chat:message_delivered', {
            messageId: message.id,
            recipientId: member.id,
            deliveredAt: new Date(),
          });
        }
      }

      if (callback) callback({ success: true, message });
    } catch (err) {
      logger.error('chat:send_message error', { error: err.message });
      if (callback) callback({ success: false, error: err.message });
    }
  });

  /** Typing indicator */
  socket.on('chat:typing', ({ chatId }) => {
    socket.to(`chat:${chatId}`).emit('chat:typing', {
      chatId,
      userId: user.id,
      username: user.username,
    });
  });

  socket.on('chat:stop_typing', ({ chatId }) => {
    socket.to(`chat:${chatId}`).emit('chat:stop_typing', {
      chatId,
      userId: user.id,
    });
  });

  /** Mark messages as read */
  socket.on('chat:read_messages', async ({ chatId, messageIds }) => {
    try {
      for (const messageId of messageIds) {
        const updated = await messageService.markAsRead(messageId, user.id);
        if (updated) {
          io.to(`chat:${chatId}`).emit('chat:message_read', {
            messageId,
            readBy: user.id,
            readAt: new Date(),
          });
        }
      }
      await chatService.markChatAsRead(chatId, user.id);
    } catch (err) {
      logger.error('chat:read_messages error', { error: err.message });
    }
  });
};
