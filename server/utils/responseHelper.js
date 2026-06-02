/**
 * Server Utilities
 * Shared helper functions for the backend.
 */

/**
 * Formats a standard API success response.
 */
const successResponse = (res, statusCode, message, data = null) => {
  const response = { success: true, message };
  if (data !== null) response.data = data;
  return res.status(statusCode).json(response);
};

/**
 * Formats a standard API error response.
 */
const errorResponse = (res, statusCode, message) => {
  return res.status(statusCode).json({ success: false, message });
};

module.exports = { successResponse, errorResponse };
