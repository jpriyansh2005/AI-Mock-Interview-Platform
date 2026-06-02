import { motion } from 'framer-motion';
import cn from '../../utils/cn';

/**
 * EmptyState — Polished empty content placeholder.
 *
 * @param {React.ReactNode} icon       — Icon element (from react-icons)
 * @param {string}          title      — Primary message
 * @param {string}          description — Supporting description
 * @param {React.ReactNode} action     — Optional CTA button/link
 * @param {'sm'|'md'|'lg'}  size       — Controls overall spacing
 * @param {string}          className
 */

const sizeStyles = {
  sm: { wrap: 'py-8',  icon: 'w-10 h-10 text-xl', title: 'text-sm', desc: 'text-xs' },
  md: { wrap: 'py-12', icon: 'w-12 h-12 text-2xl', title: 'text-base', desc: 'text-sm' },
  lg: { wrap: 'py-20', icon: 'w-16 h-16 text-3xl', title: 'text-lg',  desc: 'text-sm' },
};

const EmptyState = ({
  icon,
  title,
  description,
  action,
  size = 'md',
  className = '',
}) => {
  const s = sizeStyles[size] ?? sizeStyles.md;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25 }}
      className={cn(
        'flex flex-col items-center justify-center text-center',
        s.wrap,
        className
      )}
    >
      {/* Icon container */}
      {icon && (
        <div
          className={cn(
            'rounded-2xl bg-gray-100 flex items-center justify-center mb-4 text-gray-400',
            s.icon
          )}
          aria-hidden="true"
        >
          {icon}
        </div>
      )}

      {/* Title */}
      {title && (
        <p className={cn('font-semibold text-gray-800 mb-1', s.title)}>
          {title}
        </p>
      )}

      {/* Description */}
      {description && (
        <p className={cn('text-gray-400 max-w-xs leading-relaxed mb-5', s.desc)}>
          {description}
        </p>
      )}

      {/* Action slot */}
      {action && <div>{action}</div>}
    </motion.div>
  );
};

export default EmptyState;
