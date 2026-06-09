const router = require('express').Router();
const adminController = require('../controllers/admin.controller');
const { authenticate, authorize } = require('../../../middlewares/auth.middleware');

router.use(authenticate, authorize('ADMIN', 'MODERATOR'));

router.get('/dashboard', adminController.getDashboard);
router.get('/users', adminController.getAllUsers);
router.get('/activity', adminController.getRecentActivity);

// Admin-only actions
router.post('/users/:userId/ban', authorize('ADMIN'), adminController.banUser);
router.post('/users/:userId/unban', authorize('ADMIN'), adminController.unbanUser);
router.patch('/users/:userId/role', authorize('ADMIN'), adminController.changeUserRole);
router.delete('/messages/:messageId', adminController.deleteMessage);

module.exports = router;
