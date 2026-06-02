import { createContext, useContext, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RiCheckboxCircleLine,
  RiErrorWarningLine,
  RiAlertLine,
  RiInformationLine,
  RiCloseLine,
} from 'react-icons/ri';
import cn from '../utils/cn';

const ToastContext = createContext(null);

const toastIcons = {
  success: <RiCheckboxCircleLine className="text-emerald-600 text-lg flex-shrink-0" />,
  error:   <RiErrorWarningLine className="text-red-600 text-lg flex-shrink-0" />,
  warning: <RiAlertLine className="text-amber-500 text-lg flex-shrink-0" />,
  info:    <RiInformationLine className="text-blue-500 text-lg flex-shrink-0" />,
};

const toastColors = {
  success: 'border-emerald-500 bg-emerald-50/90 text-emerald-800',
  error:   'border-red-500 bg-red-50/90 text-red-800',
  warning: 'border-amber-500 bg-amber-50/90 text-amber-800',
  info:    'border-blue-500 bg-blue-50/90 text-blue-800',
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info', duration = 4000) => {
    const id = Date.now() + Math.random().toString(36).substr(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, duration);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = {
    success: (msg, dur) => addToast(msg, 'success', dur),
    error:   (msg, dur) => addToast(msg, 'error', dur),
    warning: (msg, dur) => addToast(msg, 'warning', dur),
    info:    (msg, dur) => addToast(msg, 'info', dur),
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}

      {/* Toast container */}
      <div 
        className="fixed top-6 right-6 z-50 flex flex-col gap-3 w-full max-w-sm pointer-events-none"
        aria-live="assertive"
        aria-instant="true"
      >
        <AnimatePresence>
          {toasts.map((t) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: -10, scale: 0.95, x: 20 }}
              animate={{ opacity: 1, y: 0, scale: 1, x: 0 }}
              exit={{ opacity: 0, scale: 0.95, x: 20, transition: { duration: 0.15 } }}
              layout
              className={cn(
                'pointer-events-auto flex items-start gap-3 p-3.5 rounded-xl border shadow-lg backdrop-blur-sm',
                'bg-white text-sm font-medium text-gray-800',
                toastColors[t.type] || 'border-gray-200 text-gray-800'
              )}
              role="alert"
            >
              {toastIcons[t.type]}
              <div className="flex-1">{t.message}</div>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-gray-400 hover:text-gray-600 p-0.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700"
                aria-label="Dismiss notification"
              >
                <RiCloseLine className="text-base" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within a ToastProvider');
  return ctx;
};

export default ToastContext;
