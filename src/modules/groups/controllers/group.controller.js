const groupService = require('../services/group.service');
const ApiResponse = require('../../../utils/ApiResponse');

class GroupController {
  async createGroup(req, res, next) {
    try {
      const group = await groupService.createGroup(req.user.id, req.body);
      return ApiResponse.created(res, 'Group created', group);
    } catch (err) { next(err); }
  }

  async getGroupById(req, res, next) {
    try {
      const group = await groupService.getGroupById(req.params.groupId, req.user.id);
      return ApiResponse.success(res, 200, 'Group fetched', group);
    } catch (err) { next(err); }
  }

  async getMyGroups(req, res, next) {
    try {
      const groups = await groupService.getUserGroups(req.user.id);
      return ApiResponse.success(res, 200, 'Groups fetched', groups);
    } catch (err) { next(err); }
  }

  async updateGroup(req, res, next) {
    try {
      const group = await groupService.updateGroup(req.params.groupId, req.user.id, req.body);
      return ApiResponse.success(res, 200, 'Group updated', group);
    } catch (err) { next(err); }
  }

  async uploadGroupAvatar(req, res, next) {
    try {
      if (!req.file) throw new (require('../../../utils/ApiError'))('No file uploaded', 400);
      const group = await groupService.updateGroupAvatar(req.params.groupId, req.user.id, req.file.path);
      return ApiResponse.success(res, 200, 'Group avatar updated', group);
    } catch (err) { next(err); }
  }

  async addMembers(req, res, next) {
    try {
      const added = await groupService.addMembers(req.params.groupId, req.user.id, req.body.user_ids);
      return ApiResponse.success(res, 200, `${added.length} member(s) added`);
    } catch (err) { next(err); }
  }

  async removeMember(req, res, next) {
    try {
      await groupService.removeMember(req.params.groupId, req.user.id, req.params.userId);
      return ApiResponse.success(res, 200, 'Member removed');
    } catch (err) { next(err); }
  }

  async leaveGroup(req, res, next) {
    try {
      const result = await groupService.leaveGroup(req.params.groupId, req.user.id);
      return ApiResponse.success(res, 200, result.groupDeleted ? 'Group deleted (you were the last member)' : 'Left group');
    } catch (err) { next(err); }
  }

  async assignAdmin(req, res, next) {
    try {
      await groupService.assignAdmin(req.params.groupId, req.user.id, req.params.userId);
      return ApiResponse.success(res, 200, 'Admin assigned');
    } catch (err) { next(err); }
  }

  async generateInviteLink(req, res, next) {
    try {
      const link = await groupService.generateNewInviteLink(req.params.groupId, req.user.id);
      return ApiResponse.success(res, 200, 'Invite link generated', { invite_link: link });
    } catch (err) { next(err); }
  }

  async joinByInviteLink(req, res, next) {
    try {
      const group = await groupService.joinByInviteLink(req.params.inviteLink, req.user.id);
      return ApiResponse.success(res, 200, 'Joined group', group);
    } catch (err) { next(err); }
  }
}

module.exports = new GroupController();
