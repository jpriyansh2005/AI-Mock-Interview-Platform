import { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { RiLockLine, RiCheckLine, RiAlertLine, RiCheckboxCircleLine, RiCloseCircleLine } from 'react-icons/ri';
import authService from '../services/authService';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

/**
 * ResetPassword — Page to complete password reset flow using token.
 */
const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  // Page level state
  const [isValidatingToken, setIsValidatingToken] = useState(true);
  const [isTokenValid, setIsTokenValid] = useState(false);
  const [validationMessage, setValidationMessage] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [apiError, setApiError] = useState('');

  // Form state
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [confirmError, setConfirmError] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  // Validate token on mount
  useEffect(() => {
    const checkToken = async () => {
      if (!token) {
        setIsTokenValid(false);
        setValidationMessage('Missing password reset token.');
        setIsValidatingToken(false);
        return;
      }

      try {
        await authService.validateResetToken(token);
        setIsTokenValid(true);
      } catch (err) {
        console.error('Token validation failed:', err);
        setIsTokenValid(false);
        setValidationMessage(err.response?.data?.message || 'This password reset link is no longer valid.');
      } finally {
        setIsValidatingToken(false);
      }
    };

    checkToken();
  }, [token]);

  // Real-time rules check
  const meetsMinLength = password.length >= 8;
  const meetsUppercase = /[A-Z]/.test(password);
  const meetsLowercase = /[a-z]/.test(password);
  const meetsNumber = /[0-9]/.test(password);

  const isPasswordCompliant = meetsMinLength && meetsUppercase && meetsLowercase && meetsNumber;

  // Confirm password matches
  useEffect(() => {
    if (confirmPassword) {
      if (password !== confirmPassword) {
        setConfirmError('Passwords do not match.');
      } else {
        setConfirmError('');
      }
    } else {
      setConfirmError('');
    }
  }, [password, confirmPassword]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    setApiError('');

    if (!isPasswordCompliant) {
      return;
    }

    if (password !== confirmPassword) {
      setConfirmError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      await authService.resetPassword({
        token,
        password,
        confirmPassword,
      });
      setIsSuccess(true);
    } catch (err) {
      console.error('Password reset failed:', err);
      const errMsg = err.response?.data?.message || 'Failed to update password. Please try again.';
      setApiError(errMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // 1. Loading State (Checking token validity)
  if (isValidatingToken) {
    return (
      <AuthLayout>
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-10 h-10 border-4 border-emerald-200 border-t-emerald-600 rounded-full animate-spin mb-4" />
          <p className="text-sm text-gray-500 font-medium">Validating security link...</p>
        </div>
      </AuthLayout>
    );
  }

  // 2. Success State (Password successfully updated)
  if (isSuccess) {
    return (
      <AuthLayout>
        <div className="text-center py-4">
          <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-scaleUp">
            <RiCheckboxCircleLine className="text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Password Updated Successfully</h2>
          <p className="text-sm text-gray-600 mb-2">
            Your password has been updated successfully.
          </p>
          <p className="text-sm text-gray-600 mb-8">
            You can now sign in using your new password.
          </p>
          <Button
            onClick={() => navigate('/login')}
            className="w-full"
            size="lg"
          >
            Go To Login
          </Button>
        </div>
      </AuthLayout>
    );
  }

  // 3. Invalid/Expired Token State
  if (!isTokenValid) {
    return (
      <AuthLayout>
        <div className="text-center py-4">
          <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-4 animate-scaleUp">
            <RiCloseCircleLine className="text-2xl" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Link Expired</h2>
          <p className="text-sm text-gray-600 mb-8 max-w-sm mx-auto leading-relaxed">
            This password reset link is no longer valid.
          </p>
          <Button
            onClick={() => navigate('/forgot-password')}
            className="w-full"
            size="lg"
          >
            Request New Link
          </Button>
        </div>
      </AuthLayout>
    );
  }

  // 4. Valid Form State (Enter new password)
  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Create New Password</h2>
        <p className="text-sm text-gray-500 mb-6">
          Enter your new credentials below to secure your account.
        </p>

        {apiError && (
          <div
            className="flex items-start gap-2.5 bg-red-50 border border-red-200 text-red-700 rounded-lg p-3 text-sm mb-6 animate-fadeIn"
            role="alert"
          >
            <RiAlertLine className="text-lg flex-shrink-0 mt-0.5" />
            <span className="font-medium">{apiError}</span>
          </div>
        )}

        <form className="space-y-4" onSubmit={handleSubmit} noValidate>
          <Input
            label="New Password"
            name="password"
            type="password"
            placeholder="Enter new password"
            leftIcon={<RiLockLine />}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={isLoading}
            required
          />

          {/* Real-time Validation Rules list */}
          <div className="bg-gray-50 border border-gray-100 rounded-lg p-3.5 space-y-2 text-xs text-gray-600">
            <p className="font-medium text-gray-700 mb-1">Password Requirements:</p>
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-xs transition-colors ${meetsMinLength ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                <RiCheckLine />
              </span>
              <span className={meetsMinLength ? 'text-gray-800 font-medium' : 'text-gray-500'}>8 characters</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-xs transition-colors ${meetsUppercase ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                <RiCheckLine />
              </span>
              <span className={meetsUppercase ? 'text-gray-800 font-medium' : 'text-gray-500'}>One uppercase letter</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-xs transition-colors ${meetsLowercase ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                <RiCheckLine />
              </span>
              <span className={meetsLowercase ? 'text-gray-800 font-medium' : 'text-gray-500'}>One lowercase letter</span>
            </div>
            <div className="flex items-center gap-2">
              <span className={`w-4 h-4 rounded-full flex items-center justify-center flex-shrink-0 text-xs transition-colors ${meetsNumber ? 'bg-emerald-100 text-emerald-700' : 'bg-gray-200 text-gray-400'}`}>
                <RiCheckLine />
              </span>
              <span className={meetsNumber ? 'text-gray-800 font-medium' : 'text-gray-500'}>One number</span>
            </div>
          </div>

          <Input
            label="Confirm Password"
            name="confirmPassword"
            type="password"
            placeholder="Confirm new password"
            leftIcon={<RiLockLine />}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            error={confirmError}
            disabled={isLoading}
            required
          />

          <Button
            type="submit"
            className="w-full mt-2"
            size="lg"
            isLoading={isLoading}
            disabled={isLoading || !isPasswordCompliant || !!confirmError || !confirmPassword}
          >
            Update Password
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
