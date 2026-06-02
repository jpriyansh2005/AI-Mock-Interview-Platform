import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { RiMailLine, RiLockLine, RiAlertLine } from 'react-icons/ri';
import useAuth from '../hooks/useAuth';
import AuthLayout from '../layouts/AuthLayout';
import Button from '../components/ui/Button';
import Input from '../components/ui/Input';

/**
 * Login — Production-grade login page.
 */
const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login, isAuthenticated } = useAuth();

  const redirectUrl = searchParams.get('redirect') ? decodeURIComponent(searchParams.get('redirect')) : '/dashboard';

  // Form state
  const [formData, setFormData] = useState({
    email: '',
    password: '',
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
  const validateField = (name, value) => {
    let error = '';
    if (name === 'email') {
      if (!value.trim()) {
        error = 'Email address is required';
      } else if (!/^\S+@\S+\.\S+$/.test(value)) {
        error = 'Please enter a valid email address';
      }
    } else if (name === 'password') {
      if (!value) {
        error = 'Password is required';
      }
    }
    return error;
  };

  const validateForm = () => {
    const newErrors = {};
    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Change handler
  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setApiError(''); // Clear top-level API error on input edit

    // Real-time validation after first submit attempt
    if (isSubmitted) {
      const fieldError = validateField(name, value);
      setErrors((prev) => ({
        ...prev,
        [name]: fieldError,
      }));
    }
  };

  // Blur handler for immediate validation
  const handleBlur = (e) => {
    const { name, value } = e.target;
    const fieldError = validateField(name, value);
    setErrors((prev) => ({
      ...prev,
      [name]: fieldError,
    }));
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
      await login(formData);
      navigate(redirectUrl, { replace: true });
    } catch (err) {
      console.error('Login error:', err);
      const serverErrors = err.response?.data?.errors;
      if (serverErrors && serverErrors.length > 0) {
        const fieldErrors = {};
        serverErrors.forEach((e) => {
          fieldErrors[e.field] = e.message;
        });
        setErrors(fieldErrors);
      } else {
        const serverMessage = err.response?.data?.message || err.message || 'Failed to sign in. Please try again.';
        setApiError(serverMessage);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthLayout>
      <div>
        <h2 className="text-2xl font-bold text-gray-900 mb-1">Welcome back</h2>
        <p className="text-sm text-gray-500 mb-8">Sign in to your account</p>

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
          <Input
            label="Password"
            name="password"
            type="password"
            placeholder="Enter your password"
            leftIcon={<RiLockLine />}
            value={formData.password}
            onChange={handleChange}
            onBlur={handleBlur}
            error={errors.password}
            disabled={isLoading}
            required
          />

          <div className="flex justify-end text-sm -mt-2">
            <Link to="/forgot-password" className="font-medium text-emerald-600 hover:underline">
              Forgot Password?
            </Link>
          </div>

          <Button 
            type="submit" 
            className="w-full mt-2" 
            size="lg"
            isLoading={isLoading}
            disabled={isLoading}
          >
            Sign in
          </Button>
        </form>

        <p className="text-sm text-gray-500 text-center mt-6">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="font-medium text-emerald-600 hover:underline">
            Create account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};

export default Login;
