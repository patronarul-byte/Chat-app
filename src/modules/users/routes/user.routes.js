const router = require('express').Router();
const userController = require('../controllers/user.controller');
const { authenticate } = require('../../../middlewares/auth.middleware');
const { upload } = require('../../media/services/upload.service');

router.use(authenticate);

router.get('/me', userController.getProfile);
router.put('/me', userController.updateProfile);
router.post('/me/avatar', upload.single('avatar'), userController.uploadAvatar);
router.get('/search', userController.searchUsers);
router.get('/:userId', userController.getUserById);
router.post('/:userId/block', userController.blockUser);
router.delete('/:userId/block', userController.unblockUser);
router.get('/me/blocked', userController.getBlockedUsers);

module.exports = router;
