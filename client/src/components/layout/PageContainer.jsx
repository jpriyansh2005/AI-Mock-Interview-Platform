import { motion } from 'framer-motion';
import cn from '../../utils/cn';

/**
 * PageContainer — Reusable page wrapper component for all dashboard routes.
 * Ensures consistent width, padding, spacing, and transition animations.
 *
 * @param {string}          title       — Primary page heading
 * @param {string}          subtitle    — Optional sub-heading/supporting text
 * @param {React.ReactNode} action      — Optional right-aligned header CTA
 * @param {string}          className   — Extra styling for child container
 */
const PageContainer = ({
  children,
  title,
  subtitle,
  action,
  className = '',
}) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="w-full max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 flex flex-col gap-6 md:gap-8"
    >
      {/* Header section (only rendered if title is present) */}
      {title && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-gray-100 pb-5">
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-bold text-gray-900 tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-gray-500 leading-relaxed max-w-2xl">
                {subtitle}
              </p>
            )}
          </div>
          {action && (
            <div className="flex-shrink-0 flex items-center">
              {action}
            </div>
          )}
        </div>
      )}

      {/* Main page content area */}
      <div className={cn('w-full flex-1', className)}>
        {children}
      </div>
    </motion.div>
  );
};

export default PageContainer;
