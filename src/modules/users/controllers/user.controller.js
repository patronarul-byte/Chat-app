const userService = require('../services/user.service');
const ApiResponse = require('../../../utils/ApiResponse');

class UserController {
  async getProfile(req, res, next) {
    try {
      return ApiResponse.success(res, 200, 'Profile fetched', req.user);
    } catch (err) { next(err); }
  }

  async getUserById(req, res, next) {
    try {
      const user = await userService.getUserById(req.params.userId);
      return ApiResponse.success(res, 200, 'User fetched', user);
    } catch (err) { next(err); }
  }

  async updateProfile(req, res, next) {
    try {
      const user = await userService.updateProfile(req.user.id, req.body);
      return ApiResponse.success(res, 200, 'Profile updated', user);
    } catch (err) { next(err); }
  }

  async uploadAvatar(req, res, next) {
    try {
      if (!req.file) throw new (require('../../../utils/ApiError')).badRequest('No file uploaded');
      const user = await userService.updateAvatar(req.user.id, req.file.path);
      return ApiResponse.success(res, 200, 'Avatar updated', user);
    } catch (err) { next(err); }
  }

  async searchUsers(req, res, next) {
    try {
      const { q, page, limit } = req.query;
      if (!q || q.trim().length < 2) return ApiResponse.success(res, 200, 'Search results', [], { users: [] });
      const result = await userService.searchUsers(q.trim(), req.user.id, { page, limit });
      return ApiResponse.paginated(res, 'Search results', result.users, result);
    } catch (err) { next(err); }
  }

  async blockUser(req, res, next) {
    try {
      await userService.blockUser(req.user.id, req.params.userId);
      return ApiResponse.success(res, 200, 'User blocked');
    } catch (err) { next(err); }
  }

  async unblockUser(req, res, next) {
    try {
      await userService.unblockUser(req.user.id, req.params.userId);
      return ApiResponse.success(res, 200, 'User unblocked');
    } catch (err) { next(err); }
  }

  async getBlockedUsers(req, res, next) {
    try {
      const blocked = await userService.getBlockedUsers(req.user.id);
      return ApiResponse.success(res, 200, 'Blocked users', blocked);
    } catch (err) { next(err); }
  }
}

module.exports = new UserController();
