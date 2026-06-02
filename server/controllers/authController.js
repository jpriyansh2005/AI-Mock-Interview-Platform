const User = require('../models/User');
const { generateToken } = require('../utils/jwtHelper');
const { validateRegister, validateLogin, validateForgotPassword, validateResetPassword } = require('../validators');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const crypto = require('crypto');
const { sendResetEmail } = require('../services/emailService');

/**
 * Auth Controller
 *
 * Handlers:
 *   POST /api/auth/register  → register
 *   POST /api/auth/login     → login
 *   GET  /api/auth/me        → getMe  (protected)
 */

// ─────────────────────────────────────────────────────────────
// @desc    Register a new user
// @route   POST /api/auth/register
// @access  Public
// ─────────────────────────────────────────────────────────────
const register = async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // 1. Validate request body
    const validationErrors = validateRegister({ name, email, password, confirmPassword });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
      });
    }

    // 2. Check for duplicate email
    const existingUser = await User.findOne({ email: email.trim().toLowerCase() });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        errors: [{ field: 'email', message: 'An account with this email already exists' }],
      });
    }

    // 3. Create user (password is hashed by pre-save hook)
    const user = await User.create({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
    });

    // 4. Generate JWT
    const token = generateToken(user._id);

    // 5. Respond — toJSON strips password automatically
    return successResponse(res, 201, 'Account created successfully', {
      token,
      user,
    });
  } catch (error) {
    // Mongoose duplicate key error (race condition)
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
        errors: [{ field: 'email', message: 'An account with this email already exists' }],
      });
    }

    console.error('[register]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Authenticate user and get token
// @route   POST /api/auth/login
// @access  Public
// ─────────────────────────────────────────────────────────────
const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // 1. Validate inputs
    const validationErrors = validateLogin({ email, password });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
      });
    }

    // 2. Find user — explicitly select password (select:false by default)
    const user = await User.findOne({
      email: email.trim().toLowerCase(),
    }).select('+password');

    if (!user) {
      // SECURITY: Do not reveal which field is wrong
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        errors: [],
      });
    }

    // 3. Compare password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      // SECURITY: Same generic message regardless of whether email or password is wrong
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
        errors: [],
      });
    }

    // 4. Generate JWT
    const token = generateToken(user._id);

    // 5. Respond — toJSON strips password automatically
    return successResponse(res, 200, 'Login successful', {
      token,
      user,
    });
  } catch (error) {
    console.error('[login]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Get currently authenticated user
// @route   GET /api/auth/me
// @access  Protected (requires valid JWT)
// ─────────────────────────────────────────────────────────────
const getMe = async (req, res) => {
  try {
    // req.user is attached by the protect middleware
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    return successResponse(res, 200, 'User profile retrieved successfully', {
      user,
    });
  } catch (error) {
    console.error('[getMe]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
// @access  Public
// ─────────────────────────────────────────────────────────────
const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // 1. Validate input
    const validationErrors = validateForgotPassword({ email });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
      });
    }

    // 2. Find user
    const normalizedEmail = email.trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail });

    // 3. Security: Always return success message even if email doesn't exist
    // This prevents account enumeration
    const successMsg = 'If an account exists with this email address, a password reset link has been sent.';

    if (!user) {
      return successResponse(res, 200, successMsg);
    }

    // 4. Generate secure random token and its hash
    const resetToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto.createHash('sha256').update(resetToken).digest('hex');

    // 5. Store hashed token & expiration in DB
    user.passwordResetToken = hashedToken;
    user.passwordResetExpiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes
    user.passwordResetUsed = false;
    await user.save();

    // 6. Send recovery email
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${resetToken}`;
    
    await sendResetEmail(user.email, resetUrl);

    return successResponse(res, 200, successMsg);
  } catch (error) {
    console.error('[forgotPassword]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Validate password reset token
// @route   GET /api/auth/validate-reset-token
// @access  Public
// ─────────────────────────────────────────────────────────────
const validateResetToken = async (req, res) => {
  try {
    const { token } = req.query;

    if (!token) {
      return res.status(400).json({
        success: false,
        message: 'Reset token is required.',
      });
    }

    // Hash incoming token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // Find user with matching, non-expired, unused token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
    }).select('+passwordResetExpiresAt +passwordResetUsed');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid.',
      });
    }

    if (user.passwordResetUsed) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has already been used.',
      });
    }

    if (user.passwordResetExpiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has expired.',
      });
    }

    return successResponse(res, 200, 'Token is valid');
  } catch (error) {
    console.error('[validateResetToken]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

// ─────────────────────────────────────────────────────────────
// @desc    Reset password using reset token
// @route   POST /api/auth/reset-password
// @access  Public
// ─────────────────────────────────────────────────────────────
const resetPassword = async (req, res) => {
  try {
    const { token, password, confirmPassword } = req.body;

    // 1. Validate inputs
    const validationErrors = validateResetPassword({ token, password, confirmPassword });
    if (validationErrors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: validationErrors,
      });
    }

    // 2. Hash incoming token
    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    // 3. Find user with matching, non-expired, unused token
    const user = await User.findOne({
      passwordResetToken: hashedToken,
    }).select('+passwordResetExpiresAt +passwordResetUsed');

    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link is invalid.',
      });
    }

    if (user.passwordResetUsed) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has already been used.',
      });
    }

    if (user.passwordResetExpiresAt < Date.now()) {
      return res.status(400).json({
        success: false,
        message: 'This password reset link has expired.',
      });
    }

    // 4. Update password (automatically hashed by pre-save hook)
    user.password = password;

    // 5. Invalidate token immediately
    user.passwordResetToken = undefined;
    user.passwordResetExpiresAt = undefined;
    user.passwordResetUsed = true;

    // 6. Invalidate active sessions by updating passwordChangedAt
    user.passwordChangedAt = new Date();

    // 7. Save changes
    await user.save();

    return successResponse(res, 200, 'Password has been updated successfully.');
  } catch (error) {
    console.error('[resetPassword]', error);
    return errorResponse(res, 500, 'Something went wrong. Please try again.');
  }
};

module.exports = {
  register,
  login,
  getMe,
  forgotPassword,
  validateResetToken,
  resetPassword,
};
