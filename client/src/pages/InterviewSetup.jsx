import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import Modal from '../components/ui/Modal';
import { useToast } from '../context/ToastContext';
import { InterviewSetupProvider, useInterviewSetup } from '../context/InterviewSetupContext';
import StepType from '../components/setup/StepType';
import StepRole from '../components/setup/StepRole';
import StepDuration from '../components/setup/StepDuration';
import StepResume from '../components/setup/StepResume';
import StepReview from '../components/setup/StepReview';
import { 
  RiCheckLine, 
  RiArrowRightLine, 
  RiArrowLeftLine, 
  RiCloseLine
} from 'react-icons/ri';
import cn from '../utils/cn';

/**
 * Inner component rendering the Wizard views and exit confirmation states.
 */
const InterviewSetupContent = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [isExitModalOpen, setIsExitModalOpen] = useState(false);
  
  const { 
    currentStep, 
    interviewType, 
    role, 
    duration, 
    estimatedQuestions,
    isUploading,
    isProcessing,
    validateStep,
    nextStep,
    prevStep,
    clearSetup,
    updateSetupState,
    trackEvent
  } = useInterviewSetup();

  // Define steps list dynamically (hiding Step 2 if HR is chosen)
  const stepsList = [
    { num: 1, label: 'Type' },
    { num: 2, label: 'Role', hide: interviewType === 'hr' },
    { num: 3, label: 'Duration' },
    { num: 4, label: 'Resume' },
    { num: 5, label: 'Review' },
  ].filter((s) => !s.hide);

  // Find active displaying index
  const activeIndex = stepsList.findIndex((s) => s.num === currentStep);
  const progressPercent = (activeIndex / (stepsList.length - 1)) * 100;

  const handleStartInterview = () => {
    trackEvent('setup_completed', { 
      type: interviewType, 
      role, 
      duration, 
      questions: estimatedQuestions 
    });
    
    toast.success('Interview setup completed! Redirecting to lobby...');
    updateSetupState({ setupCompleted: true });
    
    // Redirect to the interview lobby
    setTimeout(() => {
      navigate('/dashboard/pre-interview');
    }, 1500);
  };

  const handleCancelClick = () => {
    if (isUploading || isProcessing) return;
    // Show exit confirmation modal only if they have made changes
    if (currentStep > 1 || interviewType) {
      setIsExitModalOpen(true);
    } else {
      handleLeave();
    }
  };

  const handleLeave = () => {
    setIsExitModalOpen(false);
    clearSetup();
    navigate('/dashboard');
  };

  // Render the corresponding step UI
  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return <StepType />;
      case 2:
        return <StepRole />;
      case 3:
        return <StepDuration />;
      case 4:
        return <StepResume />;
      case 5:
        return <StepReview />;
      default:
        return null;
    }
  };

  const isContinueDisabled = !validateStep() || isUploading || isProcessing;

  return (
    <PageContainer
      title="Set Up Mock Interview"
      subtitle="Follow the wizard steps to customize your target role and practice comfort thresholds."
      action={
        <button
          onClick={handleCancelClick}
          disabled={isUploading || isProcessing}
          className={cn(
            'p-1.5 rounded-lg transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 flex items-center gap-1.5 text-xs font-semibold',
            isUploading || isProcessing 
              ? 'text-gray-300 cursor-not-allowed opacity-50' 
              : 'text-gray-400 hover:text-gray-600'
          )}
          aria-label="Exit setup"
        >
          <RiCloseLine className="text-base" />
          Cancel Setup
        </button>
      }
    >
      <div className="max-w-3xl mx-auto space-y-6">
        
        {/* STEP PROGRESS INDICATOR HEADER */}
        <div className="relative pt-2">
          {/* Stepper horizontal line */}
          <div className="absolute top-[28px] left-8 right-8 h-0.5 bg-gray-100 -z-10" aria-hidden="true">
            <div 
              className="h-full bg-emerald-600 transition-all duration-300 ease-out" 
              style={{ width: `${progressPercent}%` }}
            />
          </div>

          {/* Stepper circles */}
          <div className="flex justify-between items-center relative z-10 select-none">
            {stepsList.map((step, idx) => {
              const isCompleted = activeIndex > idx;
              const isActive = currentStep === step.num;

              return (
                <div key={step.num} className="flex flex-col items-center gap-1.5">
                  <div
                    className={cn(
                      'w-7.5 h-7.5 rounded-full border-2 flex items-center justify-center text-xs font-bold transition-all duration-200',
                      isCompleted 
                        ? 'border-emerald-600 bg-emerald-600 text-white' 
                        : isActive 
                        ? 'border-emerald-600 bg-white text-emerald-700 ring-2 ring-emerald-100' 
                        : 'border-gray-200 bg-white text-gray-400'
                    )}
                  >
                    {isCompleted ? (
                      <RiCheckLine className="text-sm stroke-2" />
                    ) : (
                      idx + 1
                    )}
                  </div>
                  <span className={cn(
                    'text-[10px] font-semibold tracking-wide uppercase',
                    isActive ? 'text-emerald-700 font-bold' : isCompleted ? 'text-gray-700' : 'text-gray-400'
                  )}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* MAIN SETUP CARD */}
        <Card variant="bordered" className="bg-white p-6 min-h-[360px] flex flex-col justify-between shadow-sm border-gray-200/80">
          
          {/* Step content wrapper */}
          <div className="w-full flex-1 mb-6">
            {renderStepContent()}
          </div>

          {/* NAVIGATION CONTROLS */}
          <div className="flex items-center justify-between border-t border-gray-100 pt-4">
            {/* Back button */}
            {currentStep > 1 ? (
              <Button 
                variant="secondary" 
                size="sm" 
                onClick={prevStep}
                disabled={isUploading || isProcessing}
                className="flex items-center gap-1.5"
              >
                <RiArrowLeftLine className="text-base" />
                Back
              </Button>
            ) : (
              <div /> // spacing placeholder
            )}

            {/* Continue / Start Button */}
            {currentStep === 5 ? (
              <Button 
                size="sm" 
                onClick={handleStartInterview}
                className="flex items-center gap-1.5"
              >
                Start Mock Interview
                <RiCheckLine className="text-base" />
              </Button>
            ) : (
              <Button 
                size="sm" 
                onClick={nextStep}
                disabled={isContinueDisabled}
                className="flex items-center gap-1.5"
              >
                Continue
                <RiArrowRightLine className="text-base" />
              </Button>
            )}
          </div>

        </Card>

      </div>

      {/* EXIT CONFIRMATION MODAL */}
      <Modal
        isOpen={isExitModalOpen}
        onClose={() => setIsExitModalOpen(false)}
        title="Leave interview setup?"
        footer={
          <>
            <Button 
              variant="secondary" 
              size="sm" 
              onClick={() => setIsExitModalOpen(false)}
            >
              Continue Setup
            </Button>
            <Button 
              variant="danger" 
              size="sm" 
              onClick={handleLeave}
            >
              Leave
            </Button>
          </>
        }
      >
        <p className="text-xs text-gray-500 leading-normal">
          Your selected preferences and setup progress will be saved temporarily in local storage. You can resume at any time.
        </p>
      </Modal>
    </PageContainer>
  );
};

/**
 * Main wrapper isolating Setup states inside Context Provider.
 */
const InterviewSetup = () => {
  return <InterviewSetupContent />;
};

export default InterviewSetup;
