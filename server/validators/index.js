const {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword
} = require('./authValidator');

module.exports = {
  validateRegister,
  validateLogin,
  validateForgotPassword,
  validateResetPassword
};
