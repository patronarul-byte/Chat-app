const jwt = require('jsonwebtoken');
const config = require('../config');
const ApiError = require('../utils/ApiError');
const { User } = require('../database/models');

/**
 * Verifies the Bearer token from the Authorization header.
 * Attaches the decoded user to req.user.
 */
const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next(ApiError.unauthorized('Access token is missing or malformed'));
    }

    const token = authHeader.split(' ')[1];

    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.accessSecret);
    } catch (err) {
      if (err.name === 'TokenExpiredError') return next(ApiError.unauthorized('Access token has expired'));
      return next(ApiError.unauthorized('Invalid access token'));
    }

    const user = await User.findOne({ where: { id: decoded.id, status: 'ACTIVE' } });
    if (!user) return next(ApiError.unauthorized('User not found or inactive'));

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
};

/**
 * Role-based authorization factory.
 * Usage: authorize('ADMIN', 'MODERATOR')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) return next(ApiError.unauthorized());
    if (!roles.includes(req.user.role)) {
      return next(ApiError.forbidden(`Access denied. Required roles: ${roles.join(', ')}`));
    }
    next();
  };
};

/**
 * Optional auth — attach user if token present, but don't block if not.
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) return next();

    const token = authHeader.split(' ')[1];
    try {
      const decoded = jwt.verify(token, config.jwt.accessSecret);
      const user = await User.findOne({ where: { id: decoded.id, status: 'ACTIVE' } });
      if (user) req.user = user;
    } catch {
      // silently fail
    }
    next();
  } catch (err) {
    next(err);
  }
};

module.exports = { authenticate, authorize, optionalAuth };
