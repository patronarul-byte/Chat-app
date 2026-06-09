const rateLimit = require('express-rate-limit');
const config = require('../config');

const createLimiter = (windowMs, max, message) =>
  rateLimit({
    windowMs,
    max,
    message: { success: false, message },
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: false,
  });

/** General API limiter */
const apiLimiter = createLimiter(
  config.rateLimit.windowMs,
  config.rateLimit.max,
  'Too many requests, please try again later'
);

/** Stricter limiter for auth routes */
const authLimiter = createLimiter(
  15 * 60 * 1000, // 15 min
  config.rateLimit.authMax,
  'Too many authentication attempts, please try again in 15 minutes'
);

/** Message send limiter */
const messageLimiter = createLimiter(60 * 1000, 60, 'Message rate limit exceeded');

module.exports = { apiLimiter, authLimiter, messageLimiter };
