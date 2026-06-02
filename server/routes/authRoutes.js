const express = require('express');
const router = express.Router();
const {
  register,
  login,
  getMe,
  forgotPassword,
  validateResetToken,
  resetPassword
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');

/**
 * Auth Routes
 *
 * POST   /api/auth/register            — Create account
 * POST   /api/auth/login               — Authenticate + get token
 * GET    /api/auth/me                  — Get current user (protected)
 * POST   /api/auth/forgot-password     — Request password reset email
 * GET    /api/auth/validate-reset-token — Validate reset token state
 * POST   /api/auth/reset-password      — Complete password reset
 */

router.post('/register', register);
router.post('/login', login);
router.get('/me', protect, getMe);
router.post('/forgot-password', forgotPassword);
router.get('/validate-reset-token', validateResetToken);
router.post('/reset-password', resetPassword);

module.exports = router;
