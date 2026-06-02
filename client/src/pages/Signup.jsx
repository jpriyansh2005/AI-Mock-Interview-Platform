import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { RiUserLine, RiMailLine, RiLockLine, RiAlertLine } from 'react-icons/ri';
import useAuth from '../hooks/useAuth';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

/**
 * Helper to calculate password strength (1: Weak, 2: Fair, 3: Strong)
 */
const calculatePasswordStrength = (password) => {
  if (!password) return 0;
  
  const hasUppercase = /[A-Z]/.test(password);
  const hasLowercase = /[a-z]/.test(password);
  const hasDigit = /[0-9]/.test(password);
  const isAtLeast8 = password.length >= 8;

  const charTypesCount = [hasUppercase, hasLowercase, hasDigit].filter(Boolean).length;

  if (isAtLeast8) {
    if (charTypesCount === 3) return 3; // Strong
    if (charTypesCount >= 2) return 2; // Fair
  }
  return 1; // Weak
};

/**
 * PasswordStrengthMeter component
 */
const PasswordStrengthMeter = ({ password }) => {
  const strength = calculatePasswordStrength(password);
  
  const getStrengthMeta = () => {
    switch (strength) {
      case 1:
        return { label: 'Weak', colorClass: 'bg-red-500', textColor: 'text-red-500' };
      case 2:
        return { label: 'Fair', colorClass: 'bg-amber-500', textColor: 'text-amber-500' };
      case 3:
        return { label: 'Strong', colorClass: 'bg-emerald-600', textColor: 'text-emerald-600' };
      default:
        return { label: '', colorClass: 'bg-gray-100', textColor: 'text-gray-400' };
    }
  };

  const meta = getStrengthMeta();

  return (
    <div className="mt-2 space-y-1.5">
      <div className="flex justify-between items-center text-xs">
        <span className="text-gray-500 font-medium">Password strength</span>
        <span className={`${meta.textColor} font-semibold transition-colors duration-150`}>
          {meta.label || 'None'}
        </span>
      </div>
      <div className="grid grid-cols-3 gap-1.5 h-1.5">
        <div className={`rounded-full transition-all duration-300 ${strength >= 1 ? meta.colorClass : 'bg-gray-100'}`} />
        <div className={`rounded-full transition-all duration-300 ${strength >= 2 ? meta.colorClass : 'bg-gray-100'}`} />
        <div className={`rounded-full transition-all duration-300 ${strength >= 3 ? meta.colorClass : 'bg-gray-100'}`} />
      </div>
    </div>
  );
};

/**
 * Signup — Production-grade signup page.
 */
const Signup = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { signup, isAuthenticated } = useAuth();

  const redirectUrl = searchParams.get('redirect') ? decodeURIComponent(searchParams.get('redirect')) : '/dashboard';

  // Form state
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });

  // Validation errors
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  
  // API error and loading states
  const [apiError, setApiError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(redirectUrl, { replace: true });
    }
  }, [isAuthenticated, navigate, redirectUrl]);

  // Validation logic
  const validateField = (name, value, allValues = formData) => {
    let error = '';
    if (name === 'name') {
      if (!value.trim()) {
        error = 'Full name is required';
      } else if (value.trim().length < 2) {
        error = 'Name must be at least 2 characters';
      } else if (value.trim().length > 60) {
        error = 'Name cannot exceed 60 characters';
      }
    } else if (name === 'email') {
      if (!value.trim()) {
        error = 'Email address is required';
      } else if (!/^\S+@\S+\.\S+$/.test(value)) {
        error = 'Please enter a valid email address';
      }
    } else if (name === 'password') {
      if (!value) {
        error = 'Password is required';
      } else if (value.length < 8) {
        error = 'Password must be at least 8 characters';
      } else if (!/[A-Z]/.test(value)) {
        error = 'Password must contain at least one uppercase letter';
      } else if (!/[a-z]/.test(value)) {
        error = 'Password must contain at least one lowercase letter';
      } else if (!/[0-9]/.test(value)) {
        error = 'Password must contain at least one digit';
      }
    } else if (name === 'confirmPassword') {
      if (!value) {
        error = 'Please confirm your password';
      } else if (value !== allValues.password) {
        error = 'Passwords do not match';
      }
    }
    return error;
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key], formData);
      if (error) newErrors[key] = error;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => {
      const next = { ...prev, [name]: value };
      
      // Real-time validation after first submit attempt
      if (isSubmitted) {
        const fieldError = validateField(name, value, next);
        setErrors((prevErrors) => {
          const nextErrors = { ...prevErrors, [name]: fieldError };
          // If password changed, re-validate confirmPassword
          if (name === 'password' && next.confirmPassword) {
            nextErrors.confirmPassword = validateField('confirmPassword', next.confirmPassword, next);
          }
          return nextErrors;
        });
      }
      return next;
    });
    setApiError('');
  };

  // Blur handler for immediate validation
  const handleBlur = (e) => {
    const { name, value } = e.target;
    const fieldError = validateField(name, value, formData);
    setErrors((prev) => {
      const nextErrors = { ...prev, [name]: fieldError };
      if (name === 'password' && formData.confirmPassword) {
        nextErrors.confirmPassword = validateField('confirmPassword', formData.confirmPassword, formData);
      }
      return nextErrors;
    });
  };

  // Submit handler
  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    setApiError('');

    const isValid = validateForm();
    if (!isValid) return;

    setIsLoading(true);
    try {
      await signup(formData);
      navigate(redirectUrl, { replace: true });
    } catch (err) {
      console.error('Signup error:', err);
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && serverErrors.length > 0) {
        const fieldErrors = {};
        serverErrors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setErrors(fieldErrors);
      } else {
        const serverMessage = err.response?.data?.message || err.message || 'Failed to register account. Please try again.';
        setApiError(serverMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Create your account</h2>
        <p className="text-sm text-gray-500 mb-8">Start practising interviews today</p>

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
            label="Full name"
            name="name"
            type="text"
            placeholder="Alex Johnson"
            leftIcon={<RiUserLine />}
            value={formData.name}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.name}
            disabled={isLoading}
            required
          />
          <Input
            label="Email address"
            name="email"
            type="email"
            placeholder="you@example.com"
            leftIcon={<RiMailLine />}
            value={formData.email}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.email}
            disabled={isLoading}
            required
          />
          <div>
            <Input
              label="Password"
              name="password"
              type="password"
              placeholder="Min. 8 characters"
              leftIcon={<RiLockLine />}
              value={formData.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={errors.password}
              disabled={isLoading}
              required
            />
            {formData.password && (
              <PasswordStrengthMeter password={formData.password} />
            )}
          </div>
          <Input
            label="Confirm password"
            name="confirmPassword"
            type="password"
            placeholder="Confirm your password"
            leftIcon={<RiLockLine />}
            value={formData.confirmPassword}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.confirmPassword}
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
            Create account
          </Button>
        </form>

        <p className="text-sm text-gray-500 text-center mt-6">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-emerald-600 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Signup;
