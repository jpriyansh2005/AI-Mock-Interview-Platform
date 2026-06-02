import { useState, useRef, useEffect, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import cn from '../../utils/cn';

/**
 * Tooltip — Lightweight hover/focus tooltip.
 *
 * @param {React.ReactNode} children  — The trigger element
 * @param {string}          content   — Tooltip text
 * @param {'top'|'bottom'|'left'|'right'} placement
 * @param {number}          delayMs   — Delay before showing (ms)
 */

const placementStyles = {
  top:    'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left:   'right-full top-1/2 -translate-y-1/2 mr-2',
  right:  'left-full top-1/2 -translate-y-1/2 ml-2',
};

const Tooltip = ({
  children,
  content,
  placement = 'top',
  delayMs = 300,
}) => {
  const [visible, setVisible] = useState(false);
  const timer = useRef(null);
  const tooltipId = useId();

  const show = () => {
    timer.current = setTimeout(() => setVisible(true), delayMs);
  };

  const hide = () => {
    clearTimeout(timer.current);
    setVisible(false);
  };

  // Clean up timer on unmount
  useEffect(() => () => clearTimeout(timer.current), []);

  if (!content) return children;

  return (
    <div
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocusCapture={show}
      onBlurCapture={hide}
    >
      {/* Trigger — clone with aria-describedby */}
      <span aria-describedby={visible ? tooltipId : undefined}>
        {children}
      </span>

      <AnimatePresence>
        {visible && (
          <motion.div
            id={tooltipId}
            role="tooltip"
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.12 }}
            className={cn(
              'absolute z-50 pointer-events-none',
              'px-2.5 py-1.5 rounded-lg text-xs font-medium',
              'bg-gray-900 text-white shadow-md',
              'whitespace-nowrap max-w-xs',
              placementStyles[placement] ?? placementStyles.top
            )}
          >
            {content}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Tooltip;
