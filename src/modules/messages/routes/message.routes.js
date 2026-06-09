const router = require('express').Router({ mergeParams: true });
const messageController = require('../controllers/message.controller');
const { authenticate } = require('../../../middlewares/auth.middleware');
const { messageLimiter } = require('../../../middlewares/rateLimiter.middleware');
const { upload } = require('../../media/services/upload.service');

router.use(authenticate);

// Chat messages
router.get('/chats/:chatId/messages', messageController.getMessages);
router.post('/chats/:chatId/messages', messageLimiter, upload.single('media'), messageController.sendMessage);
router.get('/chats/:chatId/messages/search', messageController.searchMessages);

// Group messages
router.get('/groups/:groupId/messages', messageController.getMessages);
router.post('/groups/:groupId/messages', messageLimiter, upload.single('media'), messageController.sendMessage);
router.get('/groups/:groupId/messages/search', messageController.searchMessages);

// Message actions
router.patch('/messages/:messageId', messageController.editMessage);
router.delete('/messages/:messageId', messageController.deleteMessage);
router.put('/messages/:messageId/read', messageController.markAsRead);

module.exports = router;
