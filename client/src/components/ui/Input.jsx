import { forwardRef, useState, useId } from 'react';
import { RiEyeLine, RiEyeOffLine } from 'react-icons/ri';
import cn from '../../utils/cn';

/**
 * Input — Reusable form input component.
 *
 * @param {string}          label       — Label text shown above the input
 * @param {string}          error       — Error message (overrides hint)
 * @param {string}          hint        — Helper text shown below
 * @param {React.ReactNode} leftIcon    — Icon shown on the left inside the input
 * @param {React.ReactNode} rightIcon   — Icon shown on the right (not rendered for password type)
 * @param {boolean}         required    — Adds asterisk to label
 * @param {string}          className   — Extra classes on the input element
 */
const Input = forwardRef(
  (
    {
      label,
      error,
      hint,
      leftIcon,
      rightIcon,
      id,
      type = 'text',
      className = '',
      disabled,
      ...props
    },
    ref
  ) => {
    const generatedId = useId();
    const inputId = id || generatedId;
    const [showPassword, setShowPassword] = useState(false);

    const isPassword = type === 'password';
    const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

    const hasError = Boolean(error);

    return (
      <div className="flex flex-col gap-1.5">
        {label && (
          <label
            htmlFor={inputId}
            className="text-sm font-medium text-gray-700 select-none"
          >
            {label}
            {props.required && (
              <span className="text-red-500 ml-0.5" aria-hidden="true">
                *
              </span>
            )}
          </label>
        )}

        <div className="relative flex items-center">
          {/* Left icon */}
          {leftIcon && (
            <span
              className="absolute left-3 text-gray-400 pointer-events-none flex items-center"
              aria-hidden="true"
            >
              {leftIcon}
            </span>
          )}

          <input
            ref={ref}
            id={inputId}
            type={resolvedType}
            disabled={disabled}
            aria-invalid={hasError ? 'true' : undefined}
            aria-describedby={
              hasError
                ? `${inputId}-error`
                : hint
                ? `${inputId}-hint`
                : undefined
            }
            className={cn(
              'w-full h-10 rounded-lg border text-sm text-gray-900',
              'bg-white placeholder:text-gray-400',
              'transition-colors duration-150',
              'focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600',
              hasError
                ? 'border-red-400 focus:ring-red-400 focus:border-red-400'
                : 'border-gray-200 hover:border-gray-300',
              leftIcon ? 'pl-10' : 'pl-3',
              isPassword || rightIcon ? 'pr-10' : 'pr-3',
              'disabled:bg-gray-50 disabled:cursor-not-allowed disabled:text-gray-400 disabled:border-gray-200',
              className
            )}
            {...props}
          />

          {/* Password toggle */}
          {isPassword && (
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className={cn(
                'absolute right-3 text-gray-400 hover:text-gray-600',
                'transition-colors duration-150 flex items-center',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600 focus-visible:ring-offset-1 rounded'
              )}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              tabIndex={0}
            >
              {showPassword ? (
                <RiEyeOffLine className="text-base" />
              ) : (
                <RiEyeLine className="text-base" />
              )}
            </button>
          )}

          {/* Right icon (non-password) */}
          {!isPassword && rightIcon && (
            <span
              className="absolute right-3 text-gray-400 pointer-events-none flex items-center"
              aria-hidden="true"
            >
              {rightIcon}
            </span>
          )}
        </div>

        {/* Messages */}
        {hasError && (
          <p
            id={`${inputId}-error`}
            role="alert"
            className="text-xs text-red-600 font-medium"
          >
            {error}
          </p>
        )}
        {hint && !hasError && (
          <p id={`${inputId}-hint`} className="text-xs text-gray-400">
            {hint}
          </p>
        )}
      </div>
    );
  }
);

Input.displayName = 'Input';

export default Input;
