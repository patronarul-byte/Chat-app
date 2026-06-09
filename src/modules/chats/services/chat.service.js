const { Chat, ChatMember, User, Message, Group, GroupMember } = require('../../../database/models');
const { Op } = require('sequelize');
const ApiError = require('../../../utils/ApiError');
const { getPagination } = require('../../../utils/helpers');
const userService = require('../../users/services/user.service');

class ChatService {
  /** Find or create a 1:1 chat between two users */
  async getOrCreateDirectChat(userId1, userId2) {
    if (userId1 === userId2) throw ApiError.badRequest('Cannot create chat with yourself');

    const otherUser = await User.findByPk(userId2);
    if (!otherUser) throw ApiError.notFound('User not found');

    const isBlocked = await userService.isBlocked(userId1, userId2);
    if (isBlocked) throw ApiError.forbidden('Cannot message a blocked user');

    // Find existing 1:1 chat between these two users
    const existingChat = await Chat.findOne({
      include: [
        {
          model: ChatMember,
          where: { user_id: userId1 },
          required: true,
        },
      ],
      where: { type: 'ONE_TO_ONE' },
    });

    if (existingChat) {
      // Verify the other user is also a member
      const otherMember = await ChatMember.findOne({ where: { chat_id: existingChat.id, user_id: userId2 } });
      if (otherMember) return { chat: existingChat, created: false };
    }

    // Create new
    const chat = await Chat.create({ type: 'ONE_TO_ONE' });
    await ChatMember.bulkCreate([
      { chat_id: chat.id, user_id: userId1 },
      { chat_id: chat.id, user_id: userId2 },
    ]);

    return { chat, created: true };
  }

  /** Get all chats for a user with last message info */
  async getUserChats(userId) {
    const members = await ChatMember.findAll({
      where: { user_id: userId },
      include: [
        {
          model: Chat,
          include: [
            {
              model: User,
              as: 'Members',
              attributes: ['id', 'username', 'full_name', 'avatar', 'is_online', 'last_seen'],
              through: { attributes: [] },
              where: { id: { [Op.ne]: userId } }, // exclude self
            },
            {
              model: Message,
              as: 'Messages',
              limit: 1,
              order: [['created_at', 'DESC']],
              include: [{ model: User, as: 'Sender', attributes: ['id', 'full_name'] }],
            },
          ],
        },
      ],
      order: [[Chat, 'last_message_at', 'DESC']],
    });

    return members.map((m) => m.Chat);
  }

  /** Count unread messages for a user in a chat */
  async getUnreadCount(chatId, userId) {
    const member = await ChatMember.findOne({ where: { chat_id: chatId, user_id: userId } });
    if (!member) return 0;
    return Message.count({
      where: {
        chat_id: chatId,
        sender_id: { [Op.ne]: userId },
        created_at: { [Op.gt]: member.last_read_at || new Date(0) },
        is_deleted: false,
      },
    });
  }

  async markChatAsRead(chatId, userId) {
    await ChatMember.update(
      { last_read_at: new Date() },
      { where: { chat_id: chatId, user_id: userId } }
    );
  }

  async getChatById(chatId, userId) {
    const member = await ChatMember.findOne({ where: { chat_id: chatId, user_id: userId } });
    if (!member) throw ApiError.forbidden('You are not a member of this chat');

    const chat = await Chat.findByPk(chatId, {
      include: [
        {
          model: User,
          as: 'Members',
          attributes: ['id', 'username', 'full_name', 'avatar', 'is_online', 'last_seen'],
          through: { attributes: ['last_read_at', 'is_muted'] },
        },
      ],
    });

    if (!chat) throw ApiError.notFound('Chat not found');
    return chat;
  }

  async archiveChat(chatId, userId) {
    await ChatMember.update({ is_archived: true }, { where: { chat_id: chatId, user_id: userId } });
  }
}

module.exports = new ChatService();
