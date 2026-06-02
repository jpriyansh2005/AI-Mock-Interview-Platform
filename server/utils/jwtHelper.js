const jwt = require('jsonwebtoken');

/**
 * JWT Helper — Centralized JWT sign and verify utility.
 *
 * Secret is read exclusively from process.env.JWT_SECRET.
 * Never hardcode secrets.
 *
 * Token payload: { id: <userId> }
 * Expiry: 7 days
 */

const JWT_EXPIRES_IN = '7d';

/**
 * Generate a signed JWT for a given user ID.
 *
 * @param {string} userId — MongoDB ObjectId string
 * @returns {string} signed JWT token
 */
const generateToken = (userId) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );
};

/**
 * Verify and decode a JWT token.
 *
 * @param {string} token — raw JWT string
 * @returns {{ id: string, iat: number, exp: number }} decoded payload
 * @throws {jwt.JsonWebTokenError | jwt.TokenExpiredError}
 */
const verifyToken = (token) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  return jwt.verify(token, process.env.JWT_SECRET);
};

module.exports = { generateToken, verifyToken };
