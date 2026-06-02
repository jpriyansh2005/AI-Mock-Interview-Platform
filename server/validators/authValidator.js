/**
 * Auth Validators — Custom request body validation for auth endpoints.
 *
 * Returns an array of { field, message } error objects.
 * Returns empty array if all rules pass.
 *
 * No third-party validation library — pure JS for zero extra dependency.
 */

// RFC 5322-inspired email regex (practical, not overly strict)
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Validate register request body.
 *
 * Rules:
 *   name         — required, 2–60 chars
 *   email        — required, valid format
 *   password     — required, min 8 chars, must have uppercase + lowercase + digit
 *   confirmPassword — must match password
 *
 * @param {{ name, email, password, confirmPassword }} body
 * @returns {{ field: string, message: string }[]}
 */
const validateRegister = ({ name, email, password, confirmPassword }) => {
  const errors = [];

  // ── Name ──────────────────────────────────────────────────
  if (!name || typeof name !== 'string' || name.trim().length === 0) {
    errors.push({ field: 'name', message: 'Full name is required' });
  } else if (name.trim().length < 2) {
    errors.push({ field: 'name', message: 'Name must be at least 2 characters' });
  } else if (name.trim().length > 60) {
    errors.push({ field: 'name', message: 'Name cannot exceed 60 characters' });
  }

  // ── Email ─────────────────────────────────────────────────
  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.push({ field: 'email', message: 'Email address is required' });
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Please enter a valid email address' });
  }

  // ── Password ──────────────────────────────────────────────
  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  } else {
    if (password.length < 8) {
      errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
    } else if (!/[A-Z]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one uppercase letter' });
    } else if (!/[a-z]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one lowercase letter' });
    } else if (!/[0-9]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one number' });
    }
  }

  // ── Confirm Password ──────────────────────────────────────
  if (!confirmPassword || confirmPassword.length === 0) {
    errors.push({ field: 'confirmPassword', message: 'Please confirm your password' });
  } else if (password && confirmPassword !== password) {
    errors.push({ field: 'confirmPassword', message: 'Passwords do not match' });
  }

  return errors;
};

/**
 * Validate login request body.
 *
 * Rules:
 *   email    — required, valid format
 *   password — required
 *
 * @param {{ email, password }} body
 * @returns {{ field: string, message: string }[]}
 */
const validateLogin = ({ email, password }) => {
  const errors = [];

  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.push({ field: 'email', message: 'Email address is required' });
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Please enter a valid email address' });
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  }

  return errors;
};

/**
 * Validate forgot password request body.
 */
const validateForgotPassword = ({ email }) => {
  const errors = [];

  if (!email || typeof email !== 'string' || email.trim().length === 0) {
    errors.push({ field: 'email', message: 'Please enter your email address.' });
  } else if (!EMAIL_REGEX.test(email.trim())) {
    errors.push({ field: 'email', message: 'Please enter a valid email address.' });
  }

  return errors;
};

/**
 * Validate reset password request body.
 */
const validateResetPassword = ({ token, password, confirmPassword }) => {
  const errors = [];

  if (!token || typeof token !== 'string' || token.trim().length === 0) {
    errors.push({ field: 'token', message: 'Reset token is required' });
  }

  if (!password || typeof password !== 'string' || password.length === 0) {
    errors.push({ field: 'password', message: 'Password is required' });
  } else {
    if (password.length < 8) {
      errors.push({ field: 'password', message: 'Password must be at least 8 characters' });
    }
    if (!/[A-Z]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one uppercase letter' });
    }
    if (!/[a-z]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one lowercase letter' });
    }
    if (!/[0-9]/.test(password)) {
      errors.push({ field: 'password', message: 'Password must contain at least one number' });
    }
  }

  if (!confirmPassword || confirmPassword.length === 0) {
    errors.push({ field: 'confirmPassword', message: 'Please confirm your password' });
  } else if (password && confirmPassword !== password) {
    errors.push({ field: 'confirmPassword', message: 'Passwords do not match.' });
  }

  return errors;
};

module.exports = {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword
};
