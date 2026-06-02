import { createContext, useContext, useState, useEffect } from 'react';

const InterviewSetupContext = createContext(null);

const STORAGE_KEY = 'aimip_setup_progress';

const DEFAULT_STATE = {
  interviewType: '', // 'technical' or 'hr'
  role: '',
  duration: '', // '10', '20', '30'
  resumeUploaded: false,
  resumeFile: null,
  resumeName: '',
  resumeSize: '',
  resumeType: '',
  estimatedQuestions: 0,
  setupCompleted: false,
  currentStep: 1,
  createdAt: '',
  responseMode: 'hybrid', // 'voice' | 'text' | 'hybrid'
};

export const InterviewSetupProvider = ({ children }) => {
  const [setupState, setSetupState] = useState(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // resumeFile cannot be stringified, so it will be null after restore
        return { ...DEFAULT_STATE, ...parsed, resumeFile: null };
      }
    } catch (e) {
      console.error('Failed to load setup progress:', e);
    }
    return DEFAULT_STATE;
  });

  const [isUploading, setIsUploading] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Sync state with localStorage
  useEffect(() => {
    const { resumeFile, ...serializableState } = setupState;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializableState));
  }, [setupState]);

  /**
   * Analytics event tracking helper
   */
  const trackEvent = (eventName, payload = {}) => {
    console.log(`[Analytics Event] "${eventName}"`, {
      ...payload,
      timestamp: new Date().toISOString(),
    });
  };

  /**
   * Update specific setup parameters.
   */
  const updateSetupState = (updates) => {
    setSetupState((prev) => {
      const next = { ...prev, ...updates };
      
      // Calculate estimated questions dynamically based on duration
      if (updates.duration) {
        const durationMin = parseInt(updates.duration, 10);
        if (durationMin === 10) next.estimatedQuestions = 6;
        else if (durationMin === 20) next.estimatedQuestions = 10;
        else if (durationMin === 30) next.estimatedQuestions = 15;
      }
      
      return next;
    });

    // Fire appropriate analytics events based on what was updated
    if (updates.interviewType) {
      trackEvent('interview_type_selected', { type: updates.interviewType });
    }
    if (updates.role) {
      trackEvent('role_selected', { role: updates.role });
    }
    if (updates.duration) {
      trackEvent('duration_selected', { duration: updates.duration });
    }
    if (updates.resumeUploaded) {
      trackEvent('resume_uploaded', { 
        name: updates.resumeName, 
        size: updates.resumeSize, 
        type: updates.resumeType 
      });
    }
  };

  /**
   * Clear setup state from storage and reset.
   */
  const clearSetup = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSetupState({
      ...DEFAULT_STATE,
      createdAt: new Date().toISOString(),
    });
  };

  /**
   * Complete the session and clear progress.
   */
  const finishInterview = () => {
    clearSetup();
  };

  /**
   * Validates if the user can proceed from the current step.
   */
  const validateStep = (step = setupState.currentStep) => {
    switch (step) {
      case 1:
        return Boolean(setupState.interviewType);
      case 2:
        return setupState.interviewType === 'hr' || Boolean(setupState.role);
      case 3:
        return Boolean(setupState.duration);
      default:
        return true;
    }
  };

  /**
   * Navigate forward in the setup flow.
   */
  const nextStep = () => {
    if (!validateStep()) return false;

    setSetupState((prev) => {
      let nextStepNum = prev.currentStep + 1;
      
      // If HR interview is selected, skip Step 2 (Role Selection)
      if (prev.interviewType === 'hr' && prev.currentStep === 1) {
        nextStepNum = 3;
      }

      return { ...prev, currentStep: nextStepNum };
    });
    return true;
  };

  /**
   * Navigate backward in the setup flow safely.
   */
  const prevStep = () => {
    setSetupState((prev) => {
      let prevStepNum = prev.currentStep - 1;

      // If HR interview is selected, skip Step 2 and go straight back to Step 1
      if (prev.interviewType === 'hr' && prev.currentStep === 3) {
        prevStepNum = 1;
      }

      return { ...prev, currentStep: Math.max(1, prevStepNum) };
    });
  };

  const value = {
    ...setupState,
    isUploading,
    setIsUploading,
    isProcessing,
    setIsProcessing,
    updateSetupState,
    clearSetup,
    finishInterview,
    validateStep,
    nextStep,
    prevStep,
    trackEvent,
  };

  return (
    <InterviewSetupContext.Provider value={value}>
      {children}
    </InterviewSetupContext.Provider>
  );
};

export const useInterviewSetup = () => {
  const ctx = useContext(InterviewSetupContext);
  if (!ctx) throw new Error('useInterviewSetup must be used within InterviewSetupProvider');
  return ctx;
};

export default InterviewSetupContext;
