import cn from '../../utils/cn';

/**
 * Badge — Status indicator chip component.
 *
 * @param {'default'|'success'|'warning'|'error'|'info'|'technical'|'hr'} variant
 * @param {'sm'|'md'} size
 * @param {React.ReactNode} dot — Show a colored dot before the label
 */

const variantStyles = {
  default:   'bg-gray-100 text-gray-600',
  success:   'bg-emerald-50 text-emerald-700',
  warning:   'bg-amber-50 text-amber-700',
  error:     'bg-red-50 text-red-700',
  info:      'bg-gray-100 text-gray-600',
  technical: 'bg-blue-50 text-blue-700',
  hr:        'bg-violet-50 text-violet-700',
};

const dotColorStyles = {
  default:   'bg-gray-400',
  success:   'bg-emerald-500',
  warning:   'bg-amber-500',
  error:     'bg-red-500',
  info:      'bg-gray-400',
  technical: 'bg-blue-500',
  hr:        'bg-violet-500',
};

const sizeStyles = {
  sm: 'text-xs px-2 py-0.5',
  md: 'text-xs px-2.5 py-1',
};

const Badge = ({
  children,
  variant = 'default',
  size = 'md',
  dot = false,
  className = '',
  ...props
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1.5 rounded-full font-medium',
      variantStyles[variant] ?? variantStyles.default,
      sizeStyles[size] ?? sizeStyles.md,
      className
    )}
    {...props}
  >
    {dot && (
      <span
        className={cn(
          'w-1.5 h-1.5 rounded-full flex-shrink-0',
          dotColorStyles[variant] ?? dotColorStyles.default
        )}
        aria-hidden="true"
      />
    )}
    {children}
  </span>
);

export default Badge;
