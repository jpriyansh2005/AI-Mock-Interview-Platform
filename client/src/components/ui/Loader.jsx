import cn from '../../utils/cn';

/**
 * Loader — Animated loading indicators.
 *
 * @param {'sm'|'md'|'lg'}          size
 * @param {'primary'|'white'|'gray'} color
 * @param {boolean}                  fullPage — Centers loader in full viewport
 * @param {string}                   label    — Accessible label + visible text in fullPage mode
 */

const sizeMap = {
  sm: 'w-4 h-4 border-2',
  md: 'w-5 h-5 border-2',
  lg: 'w-8 h-8 border-[3px]',
};

const colorMap = {
  primary: 'border-emerald-700 border-t-transparent',
  white:   'border-white border-t-transparent',
  gray:    'border-gray-300 border-t-transparent',
};

const Loader = ({
  size = 'md',
  color = 'primary',
  fullPage = false,
  label = 'Loading...',
}) => {
  const spinner = (
    <div
      role="status"
      aria-label={label}
      className={cn(
        'rounded-full animate-spin flex-shrink-0',
        sizeMap[size] ?? sizeMap.md,
        colorMap[color] ?? colorMap.primary
      )}
    />
  );

  if (fullPage) {
    return (
      <div
        className="fixed inset-0 flex items-center justify-center bg-white/80 backdrop-blur-sm z-50"
        aria-live="polite"
      >
        <div className="flex flex-col items-center gap-4">
          {/* Larger spinner for full-page */}
          <div
            role="status"
            aria-label={label}
            className="w-10 h-10 rounded-full border-[3px] border-emerald-700 border-t-transparent animate-spin"
          />
          <p className="text-sm text-gray-500 font-medium tracking-wide">{label}</p>
        </div>
      </div>
    );
  }

  return spinner;
};

export default Loader;
