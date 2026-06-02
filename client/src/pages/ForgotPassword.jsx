import { useState } from 'react';
import { Link } from 'react-router-dom';
import { RiMailLine, RiArrowLeftLine, RiCheckboxCircleLine } from 'react-icons/ri';
import authService from '../services/authService';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

/**
 * ForgotPassword — Page to request a password reset email.
 */
const ForgotPassword = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  // Email validation regex (matches backend validation)
  const validateEmail = (val) => {
    if (!val.trim()) {
      return 'Please enter your email address.';
    }
    if (!/^\S+@\S+\.\S+$/.test(val.trim())) {
      return 'Please enter a valid email address.';
    }
    return '';
  };

  const handleChange = (e) => {
    setEmail(e.target.value);
    if (isSubmitted) {
      setError(validateEmail(e.target.value));
    }
  };

  const handleBlur = () => {
    setError(validateEmail(email));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);

    const emailError = validateEmail(email);
    if (emailError) {
      setError(emailError);
      return;
    }

    setIsLoading(true);
    try {
      const response = await authService.forgotPassword(email.trim());
      // The API should return 200 with the generic security response message
      setSuccessMessage(response.message || 'If an account exists with this email address, a password reset link has been sent.');
    } catch (err) {
      console.error('Forgot password error:', err);
      // Even if API fails, for security we can display the success or a gentle error
      const errMsg = err.response?.data?.message || 'Something went wrong. Please try again later.';
      setError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        {!successMessage ? (
          <>
            <h2 className="text-2xl font-bold text-gray-900 mb-1">Reset your password</h2>
            <p className="text-sm text-gray-500 mb-8">
              Enter your account email address and we will send you a secure password reset link.
            </p>

            <form className="space-y-4" onSubmit={handleSubmit} noValidate>
              <Input
                label="Email address"
                name="email"
                type="email"
                placeholder="you@example.com"
                leftIcon={<RiMailLine />}
                value={email}
                onChange={handleChange}
                onBlur={handleBlur}
                error={error}
                disabled={isLoading}
                required
              />

              <Button
                type="submit"
                className="w-full mt-2"
                size="lg"
                isLoading={isLoading}
                disabled={isLoading}
              >
                Send Reset Link
              </Button>
            </form>
          </>
        ) : (
          <div className="text-center py-4">
            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-scaleUp">
              <RiCheckboxCircleLine className="text-2xl" />
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Check your email</h2>
            <p className="text-sm text-gray-600 mb-8 leading-relaxed max-w-sm mx-auto">
              {successMessage}
            </p>
          </div>
        )}

        <div className="mt-8 pt-6 border-t border-gray-100 flex justify-center">
          <Link
            to="/login"
            className="flex items-center gap-2 text-sm font-medium text-emerald-600 hover:text-emerald-700 transition-colors"
          >
            <RiArrowLeftLine className="text-lg" />
            <span>Back to Sign in</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
