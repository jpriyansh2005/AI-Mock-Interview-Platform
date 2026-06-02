const { verifyToken } = require('../utils/jwtHelper');
const User = require('../models/User');

/**
 * protect — JWT Authentication Middleware
 *
 * Extracts and verifies the Bearer token from the Authorization header.
 * Attaches the decoded user to req.user for downstream handlers.
 *
 * Flow:
 *   Authorization: Bearer <token>
 *         ↓
 *   Extract token
 *         ↓
 *   Verify JWT signature + expiry
 *         ↓
 *   Load user from DB (ensures user still exists)
 *         ↓
 *   Attach req.user → next()
 *
 * Error cases handled:
 *   - No Authorization header
 *   - Non-Bearer scheme
 *   - Token malformed / invalid signature
 *   - Token expired
 *   - User deleted after token was issued
 */
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // 1. Check Authorization header exists and uses Bearer scheme
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        success: false,
        message: 'Access denied. No token provided.',
      });
    }

    const token = authHeader.split(' ')[1];

    if (!token || token.trim() === '') {
      return res.status(401).json({
        success: false,
        message: 'Access denied. Token is empty.',
      });
    }

    // 2. Verify token (throws JsonWebTokenError or TokenExpiredError on failure)
    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (jwtError) {
      if (jwtError.name === 'TokenExpiredError') {
        return res.status(401).json({
          success: false,
          message: 'Session expired. Please log in again.',
          code: 'TOKEN_EXPIRED',
        });
      }
      // JsonWebTokenError, NotBeforeError, etc.
      return res.status(401).json({
        success: false,
        message: 'Invalid token. Please log in again.',
        code: 'TOKEN_INVALID',
      });
    }

    // 3. Load the user from DB to ensure they still exist (select passwordChangedAt explicitly)
    const user = await User.findById(decoded.id).select('+passwordChangedAt');
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
        code: 'USER_NOT_FOUND',
      });
    }

    // 4. Check if password was changed after the token was issued
    if (user.passwordChangedAt) {
      const changedSeconds = parseInt(user.passwordChangedAt.getTime() / 1000, 10);
      if (decoded.iat < changedSeconds) {
        return res.status(401).json({
          success: false,
          message: 'Password was recently changed. Please log in again.',
          code: 'PASSWORD_CHANGED',
        });
      }
    }

    // 5. Attach user to request for downstream use
    req.user = { id: user._id.toString(), email: user.email, role: user.role };

    next();
  } catch (error) {
    console.error('[protect middleware]', error);
    return res.status(500).json({
      success: false,
      message: 'Authentication failed. Please try again.',
    });
  }
};

module.exports = { protect };
