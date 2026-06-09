const { Message, MessageStatus, Chat, ChatMember, Group, GroupMember, User } = require('../../../database/models');
const { Op } = require('sequelize');
const ApiError = require('../../../utils/ApiError');
const { getPagination, buildFileUrl } = require('../../../utils/helpers');
const config = require('../../../config');

class MessageService {
  async sendMessage({ senderId, chatId, groupId, type = 'TEXT', content, replyToId, mediaData = {} }) {
    // Validate sender is member
    if (chatId) {
      const member = await ChatMember.findOne({ where: { chat_id: chatId, user_id: senderId } });
      if (!member) throw ApiError.forbidden('You are not a member of this chat');
    }
    if (groupId) {
      const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: senderId } });
      if (!member) throw ApiError.forbidden('You are not a member of this group');
    }

    const message = await Message.create({
      sender_id: senderId,
      chat_id: chatId || null,
      group_id: groupId || null,
      reply_to_id: replyToId || null,
      type,
      content: content || null,
      ...mediaData,
    });

    // Update chat's last_message_at
    if (chatId) {
      await Chat.update({ last_message_id: message.id, last_message_at: new Date() }, { where: { id: chatId } });
    }

    // Create delivery status records for recipients
    await this._createDeliveryStatuses(message, senderId, chatId, groupId);

    return this.getMessageById(message.id);
  }

  async getMessages({ chatId, groupId, userId, page, limit }) {
    const { offset } = getPagination({ page, limit });
    const where = { is_deleted: false };

    if (chatId) {
      const member = await ChatMember.findOne({ where: { chat_id: chatId, user_id: userId } });
      if (!member) throw ApiError.forbidden('Not a member of this chat');
      where.chat_id = chatId;
    } else if (groupId) {
      const member = await GroupMember.findOne({ where: { group_id: groupId, user_id: userId } });
      if (!member) throw ApiError.forbidden('Not a member of this group');
      where.group_id = groupId;
    }

    const { count, rows } = await Message.findAndCountAll({
      where,
      include: [
        { model: User, as: 'Sender', attributes: ['id', 'username', 'full_name', 'avatar'] },
        { model: Message, as: 'ReplyTo', include: [{ model: User, as: 'Sender', attributes: ['id', 'full_name'] }] },
        { model: MessageStatus, where: { recipient_id: userId }, required: false },
      ],
      limit: parseInt(limit) || 30,
      offset,
      order: [['created_at', 'DESC']],
    });

    return { messages: rows.reverse(), total: count, page: parseInt(page) || 1, limit: parseInt(limit) || 30 };
  }

  async getMessageById(messageId) {
    return Message.findByPk(messageId, {
      include: [
        { model: User, as: 'Sender', attributes: ['id', 'username', 'full_name', 'avatar'] },
        { model: Message, as: 'ReplyTo', include: [{ model: User, as: 'Sender', attributes: ['id', 'full_name'] }] },
        { model: MessageStatus },
      ],
    });
  }

  async deleteMessage(messageId, userId, deleteForEveryone = false) {
    const message = await Message.findByPk(messageId);
    if (!message) throw ApiError.notFound('Message not found');

    if (deleteForEveryone && message.sender_id !== userId) {
      throw ApiError.forbidden('Only sender can delete for everyone');
    }

    await message.update({
      is_deleted: true,
      deleted_at: new Date(),
      deleted_for_everyone: deleteForEveryone,
      content: deleteForEveryone ? null : message.content,
    });

    return message;
  }

  async editMessage(messageId, userId, newContent) {
    const message = await Message.findByPk(messageId);
    if (!message) throw ApiError.notFound('Message not found');
    if (message.sender_id !== userId) throw ApiError.forbidden('Cannot edit another user\'s message');
    if (message.type !== 'TEXT') throw ApiError.badRequest('Only text messages can be edited');
    if (message.is_deleted) throw ApiError.badRequest('Cannot edit a deleted message');

    await message.update({ content: newContent, is_edited: true, edited_at: new Date() });
    return this.getMessageById(messageId);
  }

  async markAsRead(messageId, userId) {
    const [updated] = await MessageStatus.update(
      { status: 'READ', read_at: new Date() },
      { where: { message_id: messageId, recipient_id: userId, status: { [Op.ne]: 'READ' } } }
    );
    return updated > 0;
  }

  async markAsDelivered(messageId, userId) {
    await MessageStatus.update(
      { status: 'DELIVERED', delivered_at: new Date() },
      { where: { message_id: messageId, recipient_id: userId, status: 'SENT' } }
    );
  }

  async searchMessages({ query, chatId, groupId, userId }) {
    const where = { is_deleted: false };
    if (chatId) where.chat_id = chatId;
    if (groupId) where.group_id = groupId;

    return Message.findAll({
      where: {
        ...where,
        content: { [Op.like]: `%${query}%` },
        type: 'TEXT',
      },
      include: [{ model: User, as: 'Sender', attributes: ['id', 'full_name', 'avatar'] }],
      order: [['created_at', 'DESC']],
      limit: 50,
    });
  }

  async _createDeliveryStatuses(message, senderId, chatId, groupId) {
    let recipientIds = [];

    if (chatId) {
      const members = await ChatMember.findAll({ where: { chat_id: chatId, user_id: { [Op.ne]: senderId } } });
      recipientIds = members.map((m) => m.user_id);
    } else if (groupId) {
      const members = await GroupMember.findAll({ where: { group_id: groupId, user_id: { [Op.ne]: senderId } } });
      recipientIds = members.map((m) => m.user_id);
    }

    const statuses = recipientIds.map((rid) => ({
      message_id: message.id,
      recipient_id: rid,
      status: 'SENT',
    }));

    if (statuses.length) await MessageStatus.bulkCreate(statuses, { ignoreDuplicates: true });
  }
}

module.exports = new MessageService();
