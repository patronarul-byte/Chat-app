const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const config = require('../../../config');
const ApiError = require('../../../utils/ApiError');
const { generateToken } = require('../../../utils/helpers');
const authRepository = require('../repositories/auth.repository');
const logger = require('../../../utils/logger');

class AuthService {
  // ── Token Generation ────────────────────────────────────────────

  generateAccessToken(user) {
    return jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      config.jwt.accessSecret,
      { expiresIn: config.jwt.accessExpiresIn }
    );
  }

  generateRefreshToken(user) {
    return jwt.sign({ id: user.id }, config.jwt.refreshSecret, {
      expiresIn: config.jwt.refreshExpiresIn,
    });
  }

  // ── Register ────────────────────────────────────────────────────

  async register(data) {
    const [existingEmail, existingUsername] = await Promise.all([
      authRepository.findUserByEmail(data.email),
      authRepository.findUserByUsername(data.username),
    ]);

    if (existingEmail) throw ApiError.conflict('Email is already registered');
    if (existingUsername) throw ApiError.conflict('Username is already taken');

    const hashedPassword = await bcrypt.hash(data.password, 12);
    const emailVerifyToken = generateToken();

    const user = await authRepository.createUser({
      ...data,
      password: hashedPassword,
      email_verify_token: emailVerifyToken,
    });

    // TODO: send verification email
    logger.info(`New user registered: ${user.email}`);

    const accessToken = this.generateAccessToken(user);
    const refreshTokenValue = this.generateRefreshToken(user);
    await this._storeRefreshToken(user.id, refreshTokenValue, data);

    return { user, accessToken, refreshToken: refreshTokenValue };
  }

  // ── Login ───────────────────────────────────────────────────────

  async login(data) {
    const user = await authRepository.findUserByEmail(data.email);
    if (!user) throw ApiError.unauthorized('Invalid email or password');

    if (user.status === 'BANNED') throw ApiError.forbidden('Your account has been suspended');
    if (user.status !== 'ACTIVE') throw ApiError.forbidden('Account is inactive');

    const isPasswordValid = await bcrypt.compare(data.password, user.password);
    if (!isPasswordValid) throw ApiError.unauthorized('Invalid email or password');

    const accessToken = this.generateAccessToken(user);
    const refreshTokenValue = this.generateRefreshToken(user);
    await this._storeRefreshToken(user.id, refreshTokenValue, data);

    return { user, accessToken, refreshToken: refreshTokenValue };
  }

  // ── Refresh Token ───────────────────────────────────────────────

  async refreshAccessToken(token) {
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.refreshSecret);
    } catch {
      throw ApiError.unauthorized('Invalid or expired refresh token');
    }

    const storedToken = await authRepository.findRefreshToken(token);
    if (!storedToken || storedToken.is_revoked) throw ApiError.unauthorized('Refresh token has been revoked');
    if (new Date() > storedToken.expires_at) throw ApiError.unauthorized('Refresh token has expired');

    const user = await authRepository.findUserById(decoded.id);
    if (!user || user.status !== 'ACTIVE') throw ApiError.unauthorized('User not found or inactive');

    // Rotate — revoke old, issue new
    await authRepository.revokeRefreshToken(token);
    const newAccessToken = this.generateAccessToken(user);
    const newRefreshToken = this.generateRefreshToken(user);
    await this._storeRefreshToken(user.id, newRefreshToken, {});

    return { accessToken: newAccessToken, refreshToken: newRefreshToken };
  }

  // ── Logout ──────────────────────────────────────────────────────

  async logout(refreshToken) {
    if (refreshToken) await authRepository.revokeRefreshToken(refreshToken);
  }

  async logoutAllDevices(userId) {
    await authRepository.revokeAllUserTokens(userId);
  }

  // ── Password ────────────────────────────────────────────────────

  async changePassword(userId, currentPassword, newPassword) {
    const user = await authRepository.findUserById(userId);
    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) throw ApiError.badRequest('Current password is incorrect');

    const hashed = await bcrypt.hash(newPassword, 12);
    await authRepository.updateUser(userId, { password: hashed });
    await authRepository.revokeAllUserTokens(userId);
  }

  async forgotPassword(email) {
    const user = await authRepository.findUserByEmail(email);
    if (!user) return; // silently succeed — never reveal if email exists

    const resetToken = generateToken();
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');
    const expires = new Date(Date.now() + 30 * 60 * 1000); // 30 min

    await authRepository.updateUser(user.id, {
      password_reset_token: hashedToken,
      password_reset_expires: expires,
    });

    // TODO: send email with resetToken (raw)
    logger.info(`Password reset requested for ${email}`);
    return resetToken; // for testing — in prod this goes via email only
  }

  async resetPassword(token, newPassword) {
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');
    const user = await authRepository.findUserByResetToken(hashedToken);
    if (!user) throw ApiError.badRequest('Reset token is invalid or has expired');

    const hashed = await bcrypt.hash(newPassword, 12);
    await authRepository.updateUser(user.id, {
      password: hashed,
      password_reset_token: null,
      password_reset_expires: null,
    });
    await authRepository.revokeAllUserTokens(user.id);
  }

  // ── Private ─────────────────────────────────────────────────────

  async _storeRefreshToken(userId, token, reqData) {
    const decoded = jwt.decode(token);
    return authRepository.createRefreshToken({
      user_id: userId,
      token,
      device_info: reqData.device_info || null,
      ip_address: reqData.ip_address || null,
      expires_at: new Date(decoded.exp * 1000),
    });
  }
}

module.exports = new AuthService();
