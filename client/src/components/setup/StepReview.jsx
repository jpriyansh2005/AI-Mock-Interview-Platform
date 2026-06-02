import { useInterviewSetup } from '../../context/InterviewSetupContext';
import Card from '../ui/Card';
import Badge from '../ui/Badge';
import { 
  RiBriefcaseLine, 
  RiTimerLine, 
  RiFileTextLine, 
  RiCheckLine,
  RiMicLine,
  RiVolumeUpLine,
  RiWifiLine,
  RiMoonLine,
  RiSparklingLine
} from 'react-icons/ri';
import cn from '../../utils/cn';

/**
 * StepReview — Wizard Step 5: Review selections, show interview preview syllabus, environment checklists.
 */
const StepReview = () => {
  const { 
    interviewType, 
    role, 
    duration, 
    estimatedQuestions, 
    resumeUploaded,
    responseMode = 'hybrid',
    updateSetupState
  } = useInterviewSetup();

  const isTechnical = interviewType === 'technical';

  const previewItems = isTechnical
    ? [
        'Self Introduction',
        'Resume & Project Discussion',
        'Technical Concepts & Trivia',
        'Scenario-Based Problems',
        'Follow-Up Auditor Questions',
        'Closing & Q&A',
      ]
    : [
        'Tell Me About Yourself',
        'Behavioural Questions',
        'Situational Scenarios',
        'Strengths & Weaknesses',
        'Follow-Up Alignment Questions',
        'Closing Questions',
      ];

  const envNotice = [
    { icon: <RiMicLine className="text-emerald-700" />, text: 'Ensure browser microphone access' },
    { icon: <RiMoonLine className="text-emerald-700" />, text: 'Sit in a quiet environment' },
    { icon: <RiVolumeUpLine className="text-emerald-700" />, text: 'Set speaker volume to speak clearly' },
    { icon: <RiWifiLine className="text-emerald-700" />, text: 'Stable internet connection recommended' },
  ];

  const modes = [
    {
      id: 'hybrid',
      title: 'Hybrid Mode',
      desc: 'Type or speak your answers (Default)',
      icon: <RiSparklingLine className="text-emerald-700" />,
    },
    {
      id: 'voice',
      title: 'Voice Only',
      desc: 'Answer questions using your mic',
      icon: <RiMicLine className="text-emerald-700" />,
    },
    {
      id: 'text',
      title: 'Text Only',
      desc: 'Type your answers in text mode',
      icon: <RiFileTextLine className="text-emerald-700" />,
    },
  ];

  return (
    <div className="space-y-6 select-none animate-fadeIn">
      {/* Title & microcopy */}
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-base font-bold text-gray-800 tracking-tight">Review Configuration</h2>
        <p className="text-xs text-gray-400">
          Confirm your selections before starting the mock session.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* Left Column: Summary Widget */}
        <div className="md:col-span-1 space-y-4">
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Session Summary</h3>
          <Card variant="bordered" className="p-4 bg-gray-50/20 space-y-4">
            
            {/* Type & Role */}
            <div className="space-y-1 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                <RiBriefcaseLine className="text-lg" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Role Category</span>
                <p className="text-xs font-bold text-gray-800 capitalize mt-0.5">{interviewType} Interview</p>
                {isTechnical && (
                  <p className="text-[10px] text-emerald-700 font-semibold truncate mt-0.5">{role}</p>
                )}
              </div>
            </div>

            {/* Duration */}
            <div className="space-y-1 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                <RiTimerLine className="text-lg" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Duration Length</span>
                <p className="text-xs font-bold text-gray-800 mt-0.5">{duration} Minutes</p>
                <p className="text-[10px] text-emerald-700 font-semibold mt-0.5">~{estimatedQuestions} questions</p>
              </div>
            </div>

            {/* Resume Upload Status */}
            <div className="space-y-1 flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 flex-shrink-0 mt-0.5">
                <RiFileTextLine className="text-lg" />
              </div>
              <div className="min-w-0">
                <span className="text-[10px] font-semibold text-gray-400 uppercase leading-none">Resume Personalization</span>
                <p className="text-xs font-bold text-gray-800 mt-0.5">
                  {resumeUploaded ? 'Resume Uploaded' : 'No Resume Uploaded'}
                </p>
                <Badge variant={resumeUploaded ? 'success' : 'default'} size="sm" className="text-[9px] mt-1.5 px-1.5 py-0.2">
                  {resumeUploaded ? 'Personalized' : 'Standard Session'}
                </Badge>
              </div>
            </div>

          </Card>

          {/* Response Mode Selection */}
          <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">Response Mode</h3>
          <Card variant="bordered" className="p-4 bg-white space-y-2.5">
            <div className="space-y-2.5">
              {modes.map((mode) => {
                const isSelected = responseMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    onClick={() => updateSetupState({ responseMode: mode.id })}
                    className={cn(
                      "w-full text-left p-2.5 rounded-xl border-2 transition-all flex items-start gap-2.5",
                      isSelected
                        ? "border-emerald-600 bg-emerald-50/10 text-emerald-850"
                        : "border-gray-100 hover:border-gray-200 bg-gray-50/30 text-gray-700"
                    )}
                  >
                    <div className="w-7 h-7 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center flex-shrink-0 mt-0.5">
                      {mode.icon}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold text-gray-800 leading-tight">
                        {mode.title}
                      </p>
                      <p className="text-[9px] text-gray-400 mt-0.5 leading-normal">
                        {mode.desc}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </Card>
        </div>

        {/* Right Column: Syllabus Preview & Env Notice */}
        <div className="md:col-span-2 space-y-6">
          
          {/* Syllabus checklist */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">What to expect</h3>
            <Card variant="bordered" className="p-4 bg-white grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {previewItems.map((item, idx) => (
                <div key={item} className="flex items-center gap-2 text-xs font-medium text-gray-700">
                  <span className="w-5 h-5 rounded-full bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center flex-shrink-0 text-[10px]">
                    {idx + 1}
                  </span>
                  <span>{item}</span>
                </div>
              ))}
            </Card>
          </div>

          {/* Environmental checklist */}
          <div className="space-y-3">
            <h3 className="text-[10px] font-bold text-gray-400 uppercase tracking-wider px-1">
              {responseMode === 'text' ? 'Text Interview Checklist' : 'Voice Interview Checklist'}
            </h3>
            <Card variant="bordered" className="p-4 bg-amber-50/15 border-amber-100/50 space-y-3">
              <p className="text-[11px] text-amber-800 font-medium">
                {responseMode === 'text'
                  ? 'This is a text-focused interview experience. Please prepare:'
                  : 'This is a voice-first interview experience. Please prepare:'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 mt-2">
                {responseMode === 'text' ? (
                  <>
                    <div className="flex items-start gap-2.5 text-xs text-gray-600">
                      <div className="w-5.5 h-5.5 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <RiFileTextLine className="text-emerald-700" />
                      </div>
                      <span className="leading-snug">Type detailed answers in the textarea</span>
                    </div>
                    <div className="flex items-start gap-2.5 text-xs text-gray-600">
                      <div className="w-5.5 h-5.5 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        <RiWifiLine className="text-emerald-700" />
                      </div>
                      <span className="leading-snug">Stable internet connection recommended</span>
                    </div>
                  </>
                ) : (
                  envNotice.map((item) => (
                    <div key={item.text} className="flex items-start gap-2.5 text-xs text-gray-600">
                      <div className="w-5.5 h-5.5 rounded-lg bg-emerald-50 flex items-center justify-center flex-shrink-0 mt-0.5">
                        {item.icon}
                      </div>
                      <span className="leading-snug">{item.text}</span>
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

        </div>

      </div>
    </div>
  );
};

export default StepReview;
