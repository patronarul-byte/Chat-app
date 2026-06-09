const chatService = require('../services/chat.service');
const ApiResponse = require('../../../utils/ApiResponse');

class ChatController {
  async getOrCreateDirectChat(req, res, next) {
    try {
      const { userId } = req.params;
      const { chat, created } = await chatService.getOrCreateDirectChat(req.user.id, userId);
      return ApiResponse.success(res, created ? 201 : 200, created ? 'Chat created' : 'Chat fetched', chat);
    } catch (err) { next(err); }
  }

  async getMyChats(req, res, next) {
    try {
      const chats = await chatService.getUserChats(req.user.id);
      return ApiResponse.success(res, 200, 'Chats fetched', chats);
    } catch (err) { next(err); }
  }

  async getChatById(req, res, next) {
    try {
      const chat = await chatService.getChatById(req.params.chatId, req.user.id);
      return ApiResponse.success(res, 200, 'Chat fetched', chat);
    } catch (err) { next(err); }
  }

  async markAsRead(req, res, next) {
    try {
      await chatService.markChatAsRead(req.params.chatId, req.user.id);
      return ApiResponse.success(res, 200, 'Chat marked as read');
    } catch (err) { next(err); }
  }

  async archiveChat(req, res, next) {
    try {
      await chatService.archiveChat(req.params.chatId, req.user.id);
      return ApiResponse.success(res, 200, 'Chat archived');
    } catch (err) { next(err); }
  }
}

module.exports = new ChatController();
