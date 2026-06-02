import { useEffect, useRef, useCallback, useId } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { RiCloseLine } from 'react-icons/ri';
import cn from '../../utils/cn';

/**
 * Modal — Reusable accessible modal dialog.
 *
 * Accessibility:
 *   - role="dialog" + aria-modal="true" + aria-labelledby
 *   - Escape key closes
 *   - Full Tab/Shift+Tab focus trap — keyboard never leaves the modal
 *   - Body scroll locked while open
 *   - Focus returns to trigger element on close (caller responsibility)
 *
 * @param {boolean}         isOpen      — Controls visibility
 * @param {function}        onClose     — Called when user dismisses
 * @param {string}          title       — Modal heading
 * @param {React.ReactNode} children    — Modal body content
 * @param {'sm'|'md'|'lg'}  size        — Width preset
 * @param {boolean}         hideClose   — Hide the close button
 * @param {React.ReactNode} footer      — Footer slot (typically action buttons)
 */

const FOCUSABLE_SELECTORS = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const sizeStyles = {
  sm: 'max-w-sm',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
};

const Modal = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  hideClose = false,
  footer,
}) => {
  const panelRef = useRef(null);
  const titleId = useId();

  const getFocusable = useCallback(() => {
    if (!panelRef.current) return [];
    return Array.from(panelRef.current.querySelectorAll(FOCUSABLE_SELECTORS)).filter(
      // Exclude elements inside aria-hidden subtrees
      (el) => !el.closest('[aria-hidden="true"]') && el.offsetParent !== null
    );
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose?.();
        return;
      }

      // Full focus trap: cycle Tab and Shift+Tab within the modal
      if (e.key === 'Tab') {
        const focusable = getFocusable();
        if (focusable.length === 0) {
          e.preventDefault();
          return;
        }
        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey) {
          // Shift+Tab: if on first element, wrap to last
          if (document.activeElement === first) {
            e.preventDefault();
            last.focus();
          }
        } else {
          // Tab: if on last element, wrap to first
          if (document.activeElement === last) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    },
    [onClose, getFocusable]
  );

  useEffect(() => {
    if (!isOpen) return;

    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';

    // Move focus to the first focusable element inside the modal
    // rAF ensures the modal is fully painted before we attempt focus
    const rafId = requestAnimationFrame(() => {
      const focusable = getFocusable();
      if (focusable.length > 0) {
        focusable[0].focus();
      } else {
        // Fallback: focus the panel itself
        panelRef.current?.focus();
      }
    });

    return () => {
      cancelAnimationFrame(rafId);
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [isOpen, handleKeyDown, getFocusable]);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay — click to close */}
          <motion.div
            key="modal-overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            className="fixed inset-0 bg-black/40 z-50"
            aria-hidden="true"
            onClick={onClose}
          />

          {/* Panel */}
          <motion.div
            key="modal-panel"
            role="dialog"
            aria-modal="true"
            aria-labelledby={title ? titleId : undefined}
            ref={panelRef}
            // tabIndex allows panel itself to receive focus as a fallback
            tabIndex={-1}
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className={cn(
              'fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-50',
              'w-[calc(100%-2rem)] bg-white rounded-2xl shadow-lg',
              'flex flex-col max-h-[90vh]',
              // Remove focus outline on the panel div itself
              'focus:outline-none',
              sizeStyles[size] ?? sizeStyles.md
            )}
          >
            {/* Header */}
            {(title || !hideClose) && (
              <div className="flex items-center justify-between px-6 pt-5 pb-4 border-b border-gray-100 flex-shrink-0">
                {title && (
                  <h2
                    id={titleId}
                    className="text-base font-semibold text-gray-900"
                  >
                    {title}
                  </h2>
                )}
                {!hideClose && (
                  <button
                    type="button"
                    onClick={onClose}
                    className={cn(
                      'p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100',
                      'transition-colors duration-150 ml-auto',
                      'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700'
                    )}
                    aria-label="Close modal"
                  >
                    <RiCloseLine className="text-lg" />
                  </button>
                )}
              </div>
            )}

            {/* Body */}
            <div className="px-6 py-5 overflow-y-auto flex-1">{children}</div>

            {/* Footer */}
            {footer && (
              <div className="px-6 py-4 border-t border-gray-100 flex items-center justify-end gap-3 flex-shrink-0">
                {footer}
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default Modal;
