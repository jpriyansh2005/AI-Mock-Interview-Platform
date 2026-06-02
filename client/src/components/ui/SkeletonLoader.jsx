import cn from '../../utils/cn';

/**
 * SkeletonLoader — Shimmer placeholder for content loading states.
 *
 * Shapes:
 *   - line    : single text line placeholder
 *   - card    : full card block placeholder
 *   - avatar  : circular avatar placeholder
 *   - custom  : uses width/height props directly
 *
 * The DOM structure is always consistent regardless of count,
 * preventing layout shifts when count changes between renders.
 *
 * Usage:
 *   <SkeletonLoader shape="line" />
 *   <SkeletonLoader shape="line" count={3} />
 *   <SkeletonLoader shape="avatar" />
 *   <SkeletonLoader shape="card" />
 */

const SkeletonLoader = ({
  shape = 'line',
  width = 'w-full',
  height,
  className = '',
  count = 1,
}) => {
  const base = 'animate-shimmer rounded';

  const shapeClass = {
    line:   cn(base, 'h-4', width),
    avatar: cn(base, 'w-10 h-10 rounded-full flex-shrink-0'),
    card:   cn(base, 'w-full h-32 rounded-xl'),
    custom: cn(base, width, height ?? 'h-4'),
  }[shape] ?? cn(base, 'h-4', width);

  // Always return a consistent wrapper div so layout is stable
  // whether count is 1 or many — no structural change on re-render.
  return (
    <div
      className={count > 1 ? 'flex flex-col gap-3' : undefined}
      aria-hidden="true"
      aria-busy="true"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className={cn(shapeClass, className)} />
      ))}
    </div>
  );
};

/**
 * CardSkeleton — Pre-composed card-shaped skeleton.
 * Reflects the structure of a real card to minimise layout shift on load.
 */
export const CardSkeleton = ({ className = '' }) => (
  <div
    className={cn('bg-white border border-gray-200 rounded-xl p-6', className)}
    aria-hidden="true"
    aria-busy="true"
  >
    <div className="flex items-start gap-3 mb-4">
      <SkeletonLoader shape="avatar" />
      <div className="flex-1 flex flex-col gap-2">
        <SkeletonLoader shape="line" width="w-1/2" />
        <SkeletonLoader shape="line" width="w-1/3" />
      </div>
    </div>
    <div className="flex flex-col gap-2">
      <SkeletonLoader shape="line" />
      <SkeletonLoader shape="line" />
      <SkeletonLoader shape="line" width="w-2/3" />
    </div>
  </div>
);

export default SkeletonLoader;
