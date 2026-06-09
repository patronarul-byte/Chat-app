const { Notification, User } = require('../../../database/models');
const { getPagination } = require('../../../utils/helpers');
const ApiError = require('../../../utils/ApiError');

class NotificationService {
  async createNotification({ recipientId, senderId = null, type, title, body = null, data = null }) {
    return Notification.create({ recipient_id: recipientId, sender_id: senderId, type, title, body, data });
  }

  async getUserNotifications(userId, { page, limit }) {
    const { offset } = getPagination({ page, limit });
    const { count, rows } = await Notification.findAndCountAll({
      where: { recipient_id: userId },
      include: [
        { model: User, as: 'Sender', attributes: ['id', 'username', 'full_name', 'avatar'], required: false },
      ],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit) || 20,
      offset,
    });
    return { notifications: rows, total: count, page: parseInt(page) || 1, limit: parseInt(limit) || 20 };
  }

  async markAsRead(notificationId, userId) {
    const [updated] = await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { id: notificationId, recipient_id: userId } }
    );
    if (!updated) throw ApiError.notFound('Notification not found');
  }

  async markAllAsRead(userId) {
    await Notification.update(
      { is_read: true, read_at: new Date() },
      { where: { recipient_id: userId, is_read: false } }
    );
  }

  async getUnreadCount(userId) {
    return Notification.count({ where: { recipient_id: userId, is_read: false } });
  }

  async deleteNotification(notificationId, userId) {
    const deleted = await Notification.destroy({ where: { id: notificationId, recipient_id: userId } });
    if (!deleted) throw ApiError.notFound('Notification not found');
  }
}

module.exports = new NotificationService();
