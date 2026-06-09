const { User, RefreshToken } = require('../../../database/models');
const { Op } = require('sequelize');

class AuthRepository {
  async findUserByEmail(email) {
    return User.findOne({ where: { email: email.toLowerCase() } });
  }

  async findUserById(id) {
    return User.findByPk(id);
  }

  async findUserByUsername(username) {
    return User.findOne({ where: { username } });
  }

  async createUser(data) {
    return User.create(data);
  }

  async updateUser(id, data) {
    return User.update(data, { where: { id } });
  }

  async createRefreshToken(data) {
    return RefreshToken.create(data);
  }

  async findRefreshToken(token) {
    return RefreshToken.findOne({
      where: { token, is_revoked: false },
      include: [{ model: User, attributes: { exclude: ['password'] } }],
    });
  }

  async revokeRefreshToken(token) {
    return RefreshToken.update(
      { is_revoked: true, revoked_at: new Date() },
      { where: { token } }
    );
  }

  async revokeAllUserTokens(userId) {
    return RefreshToken.update(
      { is_revoked: true, revoked_at: new Date() },
      { where: { user_id: userId, is_revoked: false } }
    );
  }

  async deleteExpiredTokens() {
    return RefreshToken.destroy({ where: { expires_at: { [Op.lt]: new Date() } } });
  }

  async findUserByResetToken(token) {
    return User.findOne({
      where: {
        password_reset_token: token,
        password_reset_expires: { [Op.gt]: new Date() },
      },
    });
  }
}

module.exports = new AuthRepository();
