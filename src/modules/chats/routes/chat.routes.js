const router = require('express').Router();
const chatController = require('../controllers/chat.controller');
const { authenticate } = require('../../../middlewares/auth.middleware');

router.use(authenticate);

router.get('/', chatController.getMyChats);
router.get('/:chatId', chatController.getChatById);
router.post('/with/:userId', chatController.getOrCreateDirectChat);
router.put('/:chatId/read', chatController.markAsRead);
router.put('/:chatId/archive', chatController.archiveChat);

module.exports = router;
