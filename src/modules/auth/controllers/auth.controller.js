const authService = require('../services/auth.service');
const ApiResponse = require('../../../utils/ApiResponse');

class AuthController {
  async register(req, res, next) {
    try {
      const { user, accessToken, refreshToken } = await authService.register({
        ...req.body,
        ip_address: req.ip,
        device_info: req.headers['user-agent'],
      });
      return ApiResponse.created(res, 'Registration successful', { user, accessToken, refreshToken });
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const { user, accessToken, refreshToken } = await authService.login({
        ...req.body,
        ip_address: req.ip,
        device_info: req.headers['user-agent'],
      });
      return ApiResponse.success(res, 200, 'Login successful', { user, accessToken, refreshToken });
    } catch (err) {
      next(err);
    }
  }

  async refreshToken(req, res, next) {
    try {
      const tokens = await authService.refreshAccessToken(req.body.refresh_token);
      return ApiResponse.success(res, 200, 'Token refreshed', tokens);
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      await authService.logout(req.body.refresh_token);
      return ApiResponse.success(res, 200, 'Logged out successfully');
    } catch (err) {
      next(err);
    }
  }

  async logoutAll(req, res, next) {
    try {
      await authService.logoutAllDevices(req.user.id);
      return ApiResponse.success(res, 200, 'Logged out from all devices');
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req, res, next) {
    try {
      await authService.changePassword(req.user.id, req.body.current_password, req.body.new_password);
      return ApiResponse.success(res, 200, 'Password changed successfully');
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      await authService.forgotPassword(req.body.email);
      return ApiResponse.success(res, 200, 'If that email is registered, a reset link has been sent');
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req, res, next) {
    try {
      await authService.resetPassword(req.body.token, req.body.new_password);
      return ApiResponse.success(res, 200, 'Password reset successfully');
    } catch (err) {
      next(err);
    }
  }

  async getMe(req, res, next) {
    try {
      return ApiResponse.success(res, 200, 'Profile fetched', req.user);
    } catch (err) {
      next(err);
    }
  }
}

module.exports = new AuthController();
