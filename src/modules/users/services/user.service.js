const { User, BlockedUser, Chat, ChatMember } = require('../../../database/models');
const { Op } = require('sequelize');
const ApiError = require('../../../utils/ApiError');
const { getPagination, buildFileUrl } = require('../../../utils/helpers');
const config = require('../../../config');

class UserService {
  async getProfile(userId) {
    const user = await User.findByPk(userId);
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }

  async updateProfile(userId, data) {
    const [, [updated]] = await User.update(data, { where: { id: userId }, returning: true });
    return this.getProfile(userId);
  }

  async updateAvatar(userId, filePath) {
    const url = buildFileUrl(config.appUrl, filePath);
    await User.update({ avatar: url }, { where: { id: userId } });
    return this.getProfile(userId);
  }

  async searchUsers(query, currentUserId, paginationQuery) {
    const { page, limit, offset } = getPagination(paginationQuery);
    const { count, rows } = await User.findAndCountAll({
      where: {
        [Op.and]: [
          { id: { [Op.ne]: currentUserId } },
          { status: 'ACTIVE' },
          {
            [Op.or]: [
              { username: { [Op.like]: `%${query}%` } },
              { full_name: { [Op.like]: `%${query}%` } },
              { email: { [Op.like]: `%${query}%` } },
            ],
          },
        ],
      },
      attributes: { exclude: ['password', 'email_verify_token', 'password_reset_token', 'password_reset_expires'] },
      limit,
      offset,
      order: [['full_name', 'ASC']],
    });
    return { users: rows, total: count, page, limit };
  }

  async blockUser(blockerId, blockedId) {
    if (blockerId === blockedId) throw ApiError.badRequest('Cannot block yourself');
    const blocked = await User.findByPk(blockedId);
    if (!blocked) throw ApiError.notFound('User not found');

    const [record, created] = await BlockedUser.findOrCreate({
      where: { blocker_id: blockerId, blocked_id: blockedId },
    });
    if (!created) throw ApiError.conflict('User is already blocked');
    return record;
  }

  async unblockUser(blockerId, blockedId) {
    const deleted = await BlockedUser.destroy({
      where: { blocker_id: blockerId, blocked_id: blockedId },
    });
    if (!deleted) throw ApiError.notFound('Block record not found');
  }

  async getBlockedUsers(userId) {
    return BlockedUser.findAll({
      where: { blocker_id: userId },
      include: [{ model: User, as: 'Blocked', attributes: ['id', 'username', 'full_name', 'avatar', 'is_online'] }],
    });
  }

  async isBlocked(userId1, userId2) {
    const block = await BlockedUser.findOne({
      where: {
        [Op.or]: [
          { blocker_id: userId1, blocked_id: userId2 },
          { blocker_id: userId2, blocked_id: userId1 },
        ],
      },
    });
    return !!block;
  }

  async getUserById(userId) {
    const user = await User.findOne({
      where: { id: userId, status: 'ACTIVE' },
      attributes: { exclude: ['password', 'email_verify_token', 'password_reset_token', 'password_reset_expires', 'socket_id'] },
    });
    if (!user) throw ApiError.notFound('User not found');
    return user;
  }
}

module.exports = new UserService();
