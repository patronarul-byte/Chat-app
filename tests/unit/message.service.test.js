'use strict';

jest.mock('../../src/database/models', () => ({
  Message: {
    create: jest.fn(),
    findByPk: jest.fn(),
    findAndCountAll: jest.fn(),
    count: jest.fn(),
  },
  MessageStatus: {
    create: jest.fn(),
    bulkCreate: jest.fn(),
    update: jest.fn(),
    findOne: jest.fn(),
  },
  Chat: { update: jest.fn() },
  ChatMember: { findOne: jest.fn(), findAll: jest.fn() },
  Group: {},
  GroupMember: { findOne: jest.fn(), findAll: jest.fn() },
  User: {},
}));

jest.mock('../../src/utils/logger', () => ({ info: jest.fn(), error: jest.fn(), debug: jest.fn() }));

const { Message, MessageStatus, ChatMember } = require('../../src/database/models');
const messageService = require('../../src/modules/messages/services/message.service');

const mockMessage = {
  id: 'msg-uuid-1',
  sender_id: 'user-1',
  chat_id: 'chat-1',
  type: 'TEXT',
  content: 'Hello World',
  is_deleted: false,
  is_edited: false,
  update: jest.fn(),
};

describe('MessageService', () => {
  beforeEach(() => jest.clearAllMocks());

  describe('sendMessage()', () => {
    it('should create a message and delivery statuses', async () => {
      ChatMember.findOne.mockResolvedValue({ chat_id: 'chat-1', user_id: 'user-1' });
      Message.create.mockResolvedValue({ ...mockMessage, id: 'new-msg-id' });
      const { Chat } = require('../../src/database/models');
      Chat.update = jest.fn().mockResolvedValue([1]);
      ChatMember.findAll.mockResolvedValue([{ user_id: 'user-2' }]);
      MessageStatus.bulkCreate.mockResolvedValue([]);
      Message.findByPk.mockResolvedValue(mockMessage);

      const msg = await messageService.sendMessage({
        senderId: 'user-1', chatId: 'chat-1', type: 'TEXT', content: 'Hello',
      });

      expect(Message.create).toHaveBeenCalledTimes(1);
      expect(MessageStatus.bulkCreate).toHaveBeenCalledTimes(1);
    });

    it('should throw 403 if user is not a chat member', async () => {
      ChatMember.findOne.mockResolvedValue(null);

      await expect(messageService.sendMessage({ senderId: 'user-x', chatId: 'chat-1', type: 'TEXT', content: 'Hi' }))
        .rejects.toMatchObject({ statusCode: 403 });
    });
  });

  describe('deleteMessage()', () => {
    it('should soft-delete a message', async () => {
      Message.findByPk.mockResolvedValue({ ...mockMessage, update: jest.fn() });

      await expect(messageService.deleteMessage('msg-uuid-1', 'user-1', false))
        .resolves.not.toThrow();
    });

    it('should throw 403 when non-sender tries delete-for-everyone', async () => {
      Message.findByPk.mockResolvedValue({ ...mockMessage, sender_id: 'user-2' });

      await expect(messageService.deleteMessage('msg-uuid-1', 'user-1', true))
        .rejects.toMatchObject({ statusCode: 403 });
    });

    it('should throw 404 when message not found', async () => {
      Message.findByPk.mockResolvedValue(null);

      await expect(messageService.deleteMessage('bad-id', 'user-1', false))
        .rejects.toMatchObject({ statusCode: 404 });
    });
  });

  describe('editMessage()', () => {
    it('should throw 403 if not the sender', async () => {
      Message.findByPk.mockResolvedValue({ ...mockMessage, sender_id: 'user-2' });

      await expect(messageService.editMessage('msg-1', 'user-1', 'new content'))
        .rejects.toMatchObject({ statusCode: 403 });
    });

    it('should throw 400 for non-text message type', async () => {
      Message.findByPk.mockResolvedValue({ ...mockMessage, type: 'IMAGE', sender_id: 'user-1' });

      await expect(messageService.editMessage('msg-1', 'user-1', 'new content'))
        .rejects.toMatchObject({ statusCode: 400 });
    });
  });

  describe('markAsRead()', () => {
    it('should update message status to READ', async () => {
      MessageStatus.update.mockResolvedValue([1]);

      const result = await messageService.markAsRead('msg-1', 'user-2');
      expect(result).toBe(true);
      expect(MessageStatus.update).toHaveBeenCalledWith(
        { status: 'READ', read_at: expect.any(Date) },
        expect.objectContaining({ where: expect.objectContaining({ message_id: 'msg-1' }) })
      );
    });
  });
});
