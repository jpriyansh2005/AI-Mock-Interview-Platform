import { RiTimerLine, RiCheckLine } from 'react-icons/ri';
import cn from '../../utils/cn';
import { useInterviewSetup } from '../../context/InterviewSetupContext';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

/**
 * StepDuration — Wizard Step 3: Select duration of the interview mock session.
 */
const StepDuration = () => {
  const { duration, updateSetupState } = useInterviewSetup();

  const handleSelect = (timeValue) => {
    updateSetupState({ duration: timeValue });
  };

  const options = [
    {
      value: '10',
      title: '10 Minutes',
      description: 'Ideal for quick practice, refresher questions, or targeted skill drills.',
      est: '5–7 questions',
      recommended: false,
    },
    {
      value: '20',
      title: '20 Minutes',
      description: 'Provides a balanced, realistic interview pacing. Highly structured.',
      est: '8–12 questions',
      recommended: true,
    },
    {
      value: '30',
      title: '30 Minutes',
      description: 'Deep practice simulating standard screening rounds and in-depth scenarios.',
      est: '12–18 questions',
      recommended: false,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Microcopy */}
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-base font-bold text-gray-800 tracking-tight">Practice Duration</h2>
        <p className="text-xs text-gray-400">
          Choose a duration that feels comfortable. You can always practice again.
        </p>
      </div>

      {/* Options Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {options.map((opt) => {
          const isSelected = duration === opt.value;

          return (
            <Card
              key={opt.value}
              variant={isSelected ? 'interactive' : 'bordered'}
              onClick={() => handleSelect(opt.value)}
              className={cn(
                'flex flex-col justify-between p-5 h-60 cursor-pointer text-left transition-all duration-150 relative border',
                isSelected 
                  ? 'border-emerald-600 ring-1 ring-emerald-600 bg-emerald-50/5/90 shadow-md' 
                  : 'hover:border-gray-300 hover:bg-gray-50/10 bg-white',
                opt.recommended && !isSelected && 'border-emerald-600/30'
              )}
            >
              {/* Top Row: badge or status */}
              <div className="flex items-start justify-between">
                <div className={cn(
                  'w-9 h-9 rounded-lg flex items-center justify-center border',
                  isSelected ? 'bg-emerald-50 border-emerald-200 text-emerald-700' : 'bg-gray-50 border-gray-100 text-gray-400'
                )}>
                  <RiTimerLine className="text-lg" />
                </div>
                {opt.recommended && (
                  <Badge variant="success" size="sm">Recommended</Badge>
                )}
                {isSelected && !opt.recommended && (
                  <Badge variant="success" size="sm" dot>Selected</Badge>
                )}
              </div>

              {/* Title & Description */}
              <div className="space-y-1 mt-4">
                <h3 className="text-xs font-bold text-gray-800">{opt.title}</h3>
                <p className="text-[11px] text-gray-400 leading-normal line-clamp-3">{opt.description}</p>
              </div>

              {/* Bottom Row: Estimated Questions */}
              <div className="border-t border-gray-100 mt-4 pt-3 flex items-center justify-between">
                <span className="text-[10px] text-gray-400 font-medium">Estimated Length</span>
                <span className="text-xs font-bold text-emerald-700">{opt.est}</span>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default StepDuration;
