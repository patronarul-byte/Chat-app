const { User, Group, Chat, Message, Notification } = require('../../../database/models');
const { Op } = require('sequelize');
const ApiError = require('../../../utils/ApiError');
const { getPagination } = require('../../../utils/helpers');

class AdminService {
  async getAllUsers({ page, limit, status, role, search }) {
    const { offset } = getPagination({ page, limit });
    const where = {};
    if (status) where.status = status;
    if (role) where.role = role;
    if (search) {
      where[Op.or] = [
        { full_name: { [Op.like]: `%${search}%` } },
        { email: { [Op.like]: `%${search}%` } },
        { username: { [Op.like]: `%${search}%` } },
      ];
    }

    const { count, rows } = await User.findAndCountAll({
      where,
      attributes: { exclude: ['password', 'email_verify_token', 'password_reset_token', 'password_reset_expires'] },
      limit: parseInt(limit) || 20,
      offset,
      order: [['created_at', 'DESC']],
    });

    return { users: rows, total: count, page: parseInt(page) || 1, limit: parseInt(limit) || 20 };
  }

  async banUser(adminId, targetUserId, reason) {
    if (adminId === targetUserId) throw ApiError.badRequest('Cannot ban yourself');
    const user = await User.findByPk(targetUserId);
    if (!user) throw ApiError.notFound('User not found');
    if (user.role === 'ADMIN') throw ApiError.forbidden('Cannot ban another admin');

    await user.update({ status: 'BANNED' });

    await Notification.create({
      recipient_id: targetUserId,
      type: 'SYSTEM',
      title: 'Account Suspended',
      body: reason || 'Your account has been suspended for violating our terms of service.',
    });
  }

  async unbanUser(targetUserId) {
    const [updated] = await User.update({ status: 'ACTIVE' }, { where: { id: targetUserId } });
    if (!updated) throw ApiError.notFound('User not found');
  }

  async changeUserRole(targetUserId, newRole) {
    const validRoles = ['USER', 'MODERATOR', 'ADMIN'];
    if (!validRoles.includes(newRole)) throw ApiError.badRequest('Invalid role');

    const [updated] = await User.update({ role: newRole }, { where: { id: targetUserId } });
    if (!updated) throw ApiError.notFound('User not found');
  }

  async getDashboardStats() {
    const [totalUsers, activeUsers, onlineUsers, totalGroups, totalMessages] = await Promise.all([
      User.count(),
      User.count({ where: { status: 'ACTIVE' } }),
      User.count({ where: { is_online: true } }),
      Group.count(),
      Message.count({ where: { is_deleted: false } }),
    ]);

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const newUsersToday = await User.count({ where: { created_at: { [Op.gte]: today } } });
    const messagesToday = await Message.count({
      where: { created_at: { [Op.gte]: today }, is_deleted: false },
    });

    return {
      users: { total: totalUsers, active: activeUsers, online: onlineUsers, newToday: newUsersToday },
      groups: { total: totalGroups },
      messages: { total: totalMessages, today: messagesToday },
    };
  }

  async deleteMessage(messageId, adminId) {
    const message = await Message.findByPk(messageId);
    if (!message) throw ApiError.notFound('Message not found');
    await message.update({ is_deleted: true, deleted_at: new Date(), deleted_for_everyone: true });
  }

  async getRecentActivity({ page, limit }) {
    const { offset } = getPagination({ page, limit });
    const { count, rows } = await Message.findAndCountAll({
      where: { is_deleted: false },
      include: [{ model: User, as: 'Sender', attributes: ['id', 'username', 'full_name'] }],
      order: [['created_at', 'DESC']],
      limit: parseInt(limit) || 20,
      offset,
    });
    return { messages: rows, total: count };
  }
}

module.exports = new AdminService();
