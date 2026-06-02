import { motion } from 'framer-motion';
import cn from '../../utils/cn';

/**
 * Button — Reusable button component.
 *
 * @param {'primary'|'secondary'|'outline'|'ghost'|'danger'} variant
 * @param {'sm'|'md'|'lg'} size
 * @param {boolean} isLoading  — Shows spinner; children become invisible (no layout shift)
 * @param {boolean} disabled
 * @param {string}  className
 * @param {'button'|'submit'|'reset'} type
 */

const variantStyles = {
  primary:
    'bg-emerald-700 text-white hover:bg-emerald-800 active:bg-emerald-900 focus-visible:ring-emerald-700',
  secondary:
    'bg-white text-gray-700 border border-gray-200 hover:bg-gray-50 active:bg-gray-100 focus-visible:ring-gray-300',
  outline:
    'bg-transparent text-emerald-700 border border-emerald-700 hover:bg-emerald-50 active:bg-emerald-100 focus-visible:ring-emerald-700',
  ghost:
    'bg-transparent text-gray-600 hover:bg-gray-100 active:bg-gray-200 focus-visible:ring-gray-300',
  danger:
    'bg-red-600 text-white hover:bg-red-700 active:bg-red-800 focus-visible:ring-red-500',
};

// Height, padding, font-size, border-radius — no gap (gap is on inner span)
const sizeStyles = {
  sm: 'h-8 px-3 text-xs rounded-md',
  md: 'h-10 px-4 text-sm rounded-lg',
  lg: 'h-11 px-6 text-sm rounded-lg',
};

// Gap between icon and label inside the button
const gapStyles = {
  sm: 'gap-1.5',
  md: 'gap-2',
  lg: 'gap-2',
};

const ButtonSpinner = () => (
  <svg
    className="animate-spin h-3.5 w-3.5 flex-shrink-0"
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    aria-hidden="true"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
    />
  </svg>
);

const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  disabled = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) => {
  const isDisabled = disabled || isLoading;

  return (
    <motion.button
      whileTap={{ scale: isDisabled ? 1 : 0.97 }}
      type={type}
      onClick={onClick}
      disabled={isDisabled}
      aria-disabled={isDisabled}
      aria-busy={isLoading}
      className={cn(
        // Relative so the absolutely-positioned spinner overlay works
        'relative inline-flex items-center justify-center font-medium',
        'transition-all duration-150',
        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1',
        'disabled:opacity-50 disabled:cursor-not-allowed',
        'select-none',
        variantStyles[variant] ?? variantStyles.primary,
        sizeStyles[size] ?? sizeStyles.md,
        className
      )}
      {...props}
    >
      {/*
       * Spinner is absolutely centered so it never shifts the button dimensions.
       * Children are made invisible (not removed) to preserve button width.
       */}
      {isLoading && (
        <span
          className="absolute inset-0 flex items-center justify-center"
          aria-hidden="true"
        >
          <ButtonSpinner />
        </span>
      )}

      <span
        className={cn(
          'inline-flex items-center',
          gapStyles[size] ?? gapStyles.md,
          isLoading && 'invisible'
        )}
      >
        {children}
      </span>
    </motion.button>
  );
};

export default Button;
