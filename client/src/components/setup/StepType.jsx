import { RiCodeSSlashLine, RiUserVoiceLine } from 'react-icons/ri';
import cn from '../../utils/cn';
import { useInterviewSetup } from '../../context/InterviewSetupContext';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

/**
 * StepType — Wizard Step 1: Select between Technical and HR interviews.
 */
const StepType = () => {
  const { interviewType, updateSetupState } = useInterviewSetup();

  const handleSelect = (type) => {
    // If switching to HR, reset role safely to prevent stale configurations
    const updates = { interviewType: type };
    if (type === 'hr') {
      updates.role = '';
    }
    updateSetupState(updates);
  };

  const types = [
    {
      id: 'technical',
      title: 'Technical Interview',
      description: 'Practice programming fundamentals, system architecture, database design, and real-time coding questions.',
      icon: <RiCodeSSlashLine className="text-2xl text-emerald-700" />,
      tag: 'Coding · Architecture · Logic',
      bullets: [
        'Interactive code walkthroughs',
        'System architecture scenarios',
        'Data structure challenges',
      ],
    },
    {
      id: 'hr',
      title: 'HR & Behavioural Interview',
      description: 'Simulate situational challenges, leadership discussions, career alignments, and cultural fitment assessments.',
      icon: <RiUserVoiceLine className="text-2xl text-emerald-700" />,
      tag: 'Soft Skills · STAR Method · Fitment',
      bullets: [
        'Situational responses checks',
        'STAR method alignment audits',
        'Behavioral scenarios evaluation',
      ],
    },
  ];

  return (
    <div className="space-y-6">
      {/* Title & Microcopy */}
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-base font-bold text-gray-800 tracking-tight">Interview Category</h2>
        <p className="text-xs text-gray-400">
          Choose the type of interview you want to practice today.
        </p>
      </div>

      {/* Options Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {types.map((t) => {
          const isSelected = interviewType === t.id;

          return (
            <Card
              key={t.id}
              variant={isSelected ? 'interactive' : 'bordered'}
              onClick={() => handleSelect(t.id)}
              className={cn(
                'flex flex-col justify-between p-5 h-64 cursor-pointer text-left transition-all duration-150',
                isSelected 
                  ? 'border-emerald-600 ring-1 ring-emerald-600 bg-emerald-50/5/90 shadow-md' 
                  : 'hover:border-gray-300 hover:bg-gray-50/10'
              )}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className={cn(
                    'w-10 h-10 rounded-lg flex items-center justify-center border',
                    isSelected ? 'bg-emerald-50 border-emerald-200' : 'bg-gray-50 border-gray-100'
                  )}>
                    {t.icon}
                  </div>
                  {isSelected && (
                    <Badge variant="success" size="sm" dot>Selected</Badge>
                  )}
                </div>
                
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-gray-800">{t.title}</h3>
                  <p className="text-xs text-gray-400 leading-normal line-clamp-2">{t.description}</p>
                </div>
              </div>

              {/* Bullet list preview */}
              <ul className="space-y-1 mt-4 text-[10px] text-gray-500 list-disc list-inside">
                {t.bullets.map((bullet) => (
                  <li key={bullet}>{bullet}</li>
                ))}
              </ul>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default StepType;
