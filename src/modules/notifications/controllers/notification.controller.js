const notificationService = require('../services/notification.service');
const ApiResponse = require('../../../utils/ApiResponse');

class NotificationController {
  async getNotifications(req, res, next) {
    try {
      const result = await notificationService.getUserNotifications(req.user.id, req.query);
      return ApiResponse.paginated(res, 'Notifications fetched', result.notifications, result);
    } catch (err) { next(err); }
  }

  async getUnreadCount(req, res, next) {
    try {
      const count = await notificationService.getUnreadCount(req.user.id);
      return ApiResponse.success(res, 200, 'Unread count', { count });
    } catch (err) { next(err); }
  }

  async markAsRead(req, res, next) {
    try {
      await notificationService.markAsRead(req.params.notificationId, req.user.id);
      return ApiResponse.success(res, 200, 'Notification marked as read');
    } catch (err) { next(err); }
  }

  async markAllAsRead(req, res, next) {
    try {
      await notificationService.markAllAsRead(req.user.id);
      return ApiResponse.success(res, 200, 'All notifications marked as read');
    } catch (err) { next(err); }
  }

  async deleteNotification(req, res, next) {
    try {
      await notificationService.deleteNotification(req.params.notificationId, req.user.id);
      return ApiResponse.noContent(res);
    } catch (err) { next(err); }
  }
}

module.exports = new NotificationController();
