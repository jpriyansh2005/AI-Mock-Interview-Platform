import cn from '../../utils/cn';

/**
 * Card — Surface container component.
 *
 * @param {'default'|'bordered'|'flat'|'interactive'} variant
 * @param {'none'|'sm'|'md'|'lg'}                     padding
 * @param {boolean}                                    hoverable
 * @param {string}                                     className
 */

const variantStyles = {
  default:     'bg-white shadow-sm',
  bordered:    'bg-white border border-gray-200',
  flat:        'bg-gray-50',
  interactive: 'bg-white border border-gray-200 cursor-pointer hover:border-emerald-300 hover:shadow-md',
  unstyled:    '',
};

const paddingStyles = {
  none: '',
  sm:   'p-4',
  md:   'p-6',
  lg:   'p-8',
};

const Card = ({
  children,
  variant = 'bordered',
  hoverable = false,
  padding = 'md',
  className = '',
  ...props
}) => (
  <div
    className={cn(
      'rounded-xl',
      variantStyles[variant] ?? variantStyles.bordered,
      paddingStyles[padding] ?? paddingStyles.md,
      hoverable && 'transition-shadow duration-200 hover:shadow-md cursor-pointer',
      className
    )}
    {...props}
  >
    {children}
  </div>
);

export const CardHeader = ({ children, className = '' }) => (
  <div className={cn('mb-4', className)}>{children}</div>
);

export const CardBody = ({ children, className = '' }) => (
  <div className={cn(className)}>{children}</div>
);

export const CardFooter = ({ children, className = '' }) => (
  <div className={cn('mt-4 pt-4 border-t border-gray-100', className)}>
    {children}
  </div>
);

export default Card;
