import { useState, useEffect } from 'react';
import Loader from '../ui/Loader';
import { RiSparklingLine } from 'react-icons/ri';

/**
 * TransitionOverlay — Premium full-screen waiting layout.
 * Shows sequential environment initialization statements to build realistic anticipation.
 */
const TransitionOverlay = ({ onComplete }) => {
  const [stepIndex, setStepIndex] = useState(0);

  const steps = [
    'Connecting to interviewer...',
    'Preparing interview environment...',
    'Finalizing your interview setup...',
  ];

  useEffect(() => {
    if (stepIndex < steps.length) {
      const timer = setTimeout(() => {
        setStepIndex((prev) => prev + 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else {
      onComplete?.();
    }
  }, [stepIndex, steps.length, onComplete]);

  // Prevent background clicks & scrolls
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = '';
    };
  }, []);

  const displayStep = steps[Math.min(stepIndex, steps.length - 1)];

  return (
    <div 
      className="fixed inset-0 z-50 bg-gray-950 flex flex-col items-center justify-center text-center p-6 select-none animate-fadeInFast"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transition-title"
    >
      <div className="space-y-6 max-w-sm">
        {/* Pulsing Spark Icon */}
        <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto relative">
          <div className="absolute inset-0 rounded-full bg-emerald-500/5 animate-ping" />
          <RiSparklingLine className="text-3xl text-emerald-400 animate-pulse" />
        </div>

        <div className="space-y-2.5">
          <h2 id="transition-title" className="text-sm font-semibold tracking-wider text-emerald-400 uppercase">
            Entering Room
          </h2>
          <p className="text-base font-medium text-gray-100 min-h-[24px]">
            {displayStep}
          </p>
        </div>

        {/* Linear progress bar indicator */}
        <div className="h-1 w-48 bg-gray-800 rounded-full overflow-hidden mx-auto" aria-hidden="true">
          <div 
            className="h-full bg-emerald-500 rounded-full transition-all duration-300 ease-out"
            style={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
          />
        </div>

        <p className="text-[10px] text-gray-500 uppercase tracking-widest font-semibold pt-2">
          Do not close your browser
        </p>
      </div>
    </div>
  );
};

export default TransitionOverlay;
