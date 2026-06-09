const router = require('express').Router();
const authController = require('../controllers/auth.controller');
const { authenticate } = require('../../../middlewares/auth.middleware');
const validate = require('../../../middlewares/validate.middleware');
const { authLimiter } = require('../../../middlewares/rateLimiter.middleware');
const v = require('../validations/auth.validation');

/**
 * @swagger
 * tags:
 *   name: Authentication
 *   description: Auth endpoints
 */

// Public routes (rate-limited)
router.post('/register', authLimiter, validate(v.register), authController.register);
router.post('/login', authLimiter, validate(v.login), authController.login);
router.post('/refresh-token', validate(v.refreshToken), authController.refreshToken);
router.post('/forgot-password', authLimiter, validate(v.forgotPassword), authController.forgotPassword);
router.post('/reset-password', authLimiter, validate(v.resetPassword), authController.resetPassword);

// Protected routes
router.post('/logout', authenticate, authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);
router.post('/change-password', authenticate, validate(v.changePassword), authController.changePassword);
router.get('/me', authenticate, authController.getMe);

module.exports = router;
