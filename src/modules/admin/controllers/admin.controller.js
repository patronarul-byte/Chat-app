const adminService = require('../services/admin.service');
const ApiResponse = require('../../../utils/ApiResponse');

class AdminController {
  async getDashboard(req, res, next) {
    try {
      const stats = await adminService.getDashboardStats();
      return ApiResponse.success(res, 200, 'Dashboard stats', stats);
    } catch (err) { next(err); }
  }

  async getAllUsers(req, res, next) {
    try {
      const result = await adminService.getAllUsers(req.query);
      return ApiResponse.paginated(res, 'Users fetched', result.users, result);
    } catch (err) { next(err); }
  }

  async banUser(req, res, next) {
    try {
      await adminService.banUser(req.user.id, req.params.userId, req.body.reason);
      return ApiResponse.success(res, 200, 'User banned');
    } catch (err) { next(err); }
  }

  async unbanUser(req, res, next) {
    try {
      await adminService.unbanUser(req.params.userId);
      return ApiResponse.success(res, 200, 'User unbanned');
    } catch (err) { next(err); }
  }

  async changeUserRole(req, res, next) {
    try {
      await adminService.changeUserRole(req.params.userId, req.body.role);
      return ApiResponse.success(res, 200, 'Role updated');
    } catch (err) { next(err); }
  }

  async deleteMessage(req, res, next) {
    try {
      await adminService.deleteMessage(req.params.messageId, req.user.id);
      return ApiResponse.success(res, 200, 'Message removed');
    } catch (err) { next(err); }
  }

  async getRecentActivity(req, res, next) {
    try {
      const result = await adminService.getRecentActivity(req.query);
      return ApiResponse.success(res, 200, 'Recent activity', result);
    } catch (err) { next(err); }
  }
}

module.exports = new AdminController();
