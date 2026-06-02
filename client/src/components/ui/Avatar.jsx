import cn from '../../utils/cn';

/**
 * Avatar — User / AI presenter avatar component.
 *
 * Supports:
 *   - Image avatar (src prop)
 *   - Initials fallback (name prop)
 *   - Generic placeholder (no src, no name)
 *
 * @param {string}          src       — Image URL
 * @param {string}          name      — User name (used to derive initials)
 * @param {'xs'|'sm'|'md'|'lg'|'xl'} size
 * @param {string}          className
 * @param {'circle'|'rounded'} shape
 */

const sizeStyles = {
  xs:  'w-6 h-6 text-xs',
  sm:  'w-8 h-8 text-xs',
  md:  'w-10 h-10 text-sm',
  lg:  'w-12 h-12 text-base',
  xl:  'w-16 h-16 text-lg',
};

const shapeStyles = {
  circle:  'rounded-full',
  rounded: 'rounded-xl',
};

/** Derive up to 2 initials from a name string */
const getInitials = (name = '') => {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '';
  if (parts.length === 1) return parts[0][0].toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const Avatar = ({
  src,
  name,
  size = 'md',
  shape = 'circle',
  className = '',
  ...props
}) => {
  const initials = getInitials(name);
  const hasImage = Boolean(src);

  const baseClasses = cn(
    'inline-flex items-center justify-center flex-shrink-0 select-none',
    'font-semibold',
    sizeStyles[size] ?? sizeStyles.md,
    shapeStyles[shape] ?? shapeStyles.circle,
    className
  );

  if (hasImage) {
    return (
      <img
        src={src}
        alt={name ? `${name}'s avatar` : 'Avatar'}
        className={cn(baseClasses, 'object-cover')}
        {...props}
      />
    );
  }

  if (initials) {
    return (
      <div
        className={cn(baseClasses, 'bg-emerald-100 text-emerald-700')}
        aria-label={name ? `${name}'s avatar` : 'User avatar'}
        role="img"
        {...props}
      >
        {initials}
      </div>
    );
  }

  // Generic placeholder
  return (
    <div
      className={cn(baseClasses, 'bg-gray-100 text-gray-400')}
      aria-label="Avatar placeholder"
      role="img"
      {...props}
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className="w-1/2 h-1/2"
        aria-hidden="true"
      >
        <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
      </svg>
    </div>
  );
};

export default Avatar;
