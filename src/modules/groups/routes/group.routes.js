const router = require('express').Router();
const groupController = require('../controllers/group.controller');
const { authenticate } = require('../../../middlewares/auth.middleware');
const { upload } = require('../../media/services/upload.service');

router.use(authenticate);

router.get('/', groupController.getMyGroups);
router.post('/', groupController.createGroup);
router.get('/:groupId', groupController.getGroupById);
router.put('/:groupId', groupController.updateGroup);
router.post('/:groupId/avatar', upload.single('avatar'), groupController.uploadGroupAvatar);
router.post('/:groupId/members', groupController.addMembers);
router.delete('/:groupId/members/:userId', groupController.removeMember);
router.delete('/:groupId/leave', groupController.leaveGroup);
router.put('/:groupId/members/:userId/admin', groupController.assignAdmin);
router.post('/:groupId/invite-link', groupController.generateInviteLink);
router.post('/join/:inviteLink', groupController.joinByInviteLink);

module.exports = router;
