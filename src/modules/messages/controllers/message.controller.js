const messageService = require('../services/message.service');
const ApiResponse = require('../../../utils/ApiResponse');

class MessageController {
  async sendMessage(req, res, next) {
    try {
      const { chatId, groupId } = req.params;
      const { content, type, replyToId } = req.body;

      let mediaData = {};
      if (req.file) {
        mediaData = {
          media_url: req.file.path,
          media_name: req.file.originalname,
          media_size: req.file.size,
          media_mime_type: req.file.mimetype,
        };
      }

      const message = await messageService.sendMessage({
        senderId: req.user.id,
        chatId: chatId || null,
        groupId: groupId || null,
        type: type || (req.file ? 'IMAGE' : 'TEXT'),
        content,
        replyToId,
        mediaData,
      });

      // Socket emission handled in the socket layer
      req.app.get('io')?.to(chatId || groupId).emit('new_message', message);

      return ApiResponse.created(res, 'Message sent', message);
    } catch (err) { next(err); }
  }

  async getMessages(req, res, next) {
    try {
      const { chatId, groupId } = req.params;
      const { page, limit } = req.query;
      const result = await messageService.getMessages({ chatId, groupId, userId: req.user.id, page, limit });
      return ApiResponse.paginated(res, 'Messages fetched', result.messages, result);
    } catch (err) { next(err); }
  }

  async deleteMessage(req, res, next) {
    try {
      const { everyone } = req.query;
      await messageService.deleteMessage(req.params.messageId, req.user.id, everyone === 'true');
      return ApiResponse.success(res, 200, 'Message deleted');
    } catch (err) { next(err); }
  }

  async editMessage(req, res, next) {
    try {
      const message = await messageService.editMessage(req.params.messageId, req.user.id, req.body.content);
      return ApiResponse.success(res, 200, 'Message edited', message);
    } catch (err) { next(err); }
  }

  async markAsRead(req, res, next) {
    try {
      await messageService.markAsRead(req.params.messageId, req.user.id);
      return ApiResponse.success(res, 200, 'Marked as read');
    } catch (err) { next(err); }
  }

  async searchMessages(req, res, next) {
    try {
      const { q } = req.query;
      const { chatId, groupId } = req.params;
      const messages = await messageService.searchMessages({ query: q, chatId, groupId, userId: req.user.id });
      return ApiResponse.success(res, 200, 'Search results', messages);
    } catch (err) { next(err); }
  }
}

module.exports = new MessageController();
