import { useState } from 'react';
import { RiSearchLine, RiAlertLine, RiCheckLine } from 'react-icons/ri';
import cn from '../../utils/cn';
import { useInterviewSetup } from '../../context/InterviewSetupContext';
import { MOCK_TECHNICAL_ROLES } from '../../constants/mockData';
import Card from '../ui/Card';
import Badge from '../ui/Badge';

/**
 * StepRole — Wizard Step 2: Search and select a target technical role (Technical only).
 */
const StepRole = () => {
  const { role, updateSetupState } = useInterviewSetup();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredRoles = MOCK_TECHNICAL_ROLES.filter((r) =>
    r.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  const handleSelect = (selectedRole) => {
    updateSetupState({ role: selectedRole });
  };

  return (
    <div className="space-y-6">
      {/* Title & Microcopy */}
      <div className="text-center md:text-left space-y-1">
        <h2 className="text-base font-bold text-gray-800 tracking-tight">Target Technical Role</h2>
        <p className="text-xs text-gray-400">
          Choose the role you want to practice for.
        </p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <RiSearchLine className="absolute left-3 text-gray-400 text-lg pointer-events-none" />
        <input
          type="text"
          placeholder="Search roles (e.g. Frontend, SDE)..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={cn(
            'w-full h-11 pl-10 pr-4 rounded-xl border border-gray-200 text-sm text-gray-800 placeholder:text-gray-400',
            'transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:border-emerald-600'
          )}
        />
      </div>

      {/* Grid List */}
      {filteredRoles.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-h-[300px] overflow-y-auto pr-1">
          {filteredRoles.map((r) => {
            const isSelected = role === r;

            return (
              <Card
                key={r}
                variant={isSelected ? 'interactive' : 'bordered'}
                onClick={() => handleSelect(r)}
                padding="sm"
                className={cn(
                  'flex items-center justify-between cursor-pointer border text-left transition-all duration-150',
                  isSelected 
                    ? 'border-emerald-600 bg-emerald-50/10 font-semibold' 
                    : 'hover:border-gray-300 bg-white'
                )}
              >
                <span className="text-xs font-semibold text-gray-700">{r}</span>
                {isSelected ? (
                  <span className="w-5 h-5 rounded-full bg-emerald-100 flex items-center justify-center flex-shrink-0">
                    <RiCheckLine className="text-emerald-700 text-xs" />
                  </span>
                ) : (
                  <span className="w-5 h-5 rounded-full bg-gray-50 border border-gray-100 flex-shrink-0" />
                )}
              </Card>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <Card variant="bordered" className="py-10 text-center flex flex-col items-center justify-center gap-3">
          <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center">
            <RiAlertLine className="text-amber-600 text-lg" />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-bold text-gray-700">No matching role found.</p>
            <p className="text-[11px] text-gray-400 max-w-xs leading-normal">
              Try another keyword or search for standard titles like "Developer" or "Engineer".
            </p>
          </div>
        </Card>
      )}
    </div>
  );
};

export default StepRole;
