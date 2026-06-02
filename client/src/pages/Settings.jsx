import { useState } from 'react';
import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Badge from '../components/ui/Badge';
import { useToast } from '../context/ToastContext';
import { RiNotification3Line, RiVolumeUpLine, RiSettingsLine } from 'react-icons/ri';
import cn from '../utils/cn';

/**
 * Settings — Polished placeholder page for preferences.
 */
const Settings = () => {
  const toast = useToast();
  const [pref, setPref] = useState({
    emailNotif: true,
    audioVolume: true,
  });

  const handleSave = (e) => {
    e.preventDefault();
    toast.success('Your configurations and preferences were saved successfully!');
  };

  const handleToggle = (key) => {
    setPref((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  return (
    <PageContainer
      title="Settings & Preferences"
      subtitle="Configure application parameters, notifications, and audio volume thresholds."
    >
      <form onSubmit={handleSave} className="space-y-6">
        <Card variant="bordered" padding="none">
          <CardHeader className="px-6 pt-5">
            <h3 className="text-sm font-semibold text-gray-800">Mock Settings Panel</h3>
            <p className="text-xs text-gray-400 mt-0.5">Toggle mock notification systems for platform validation.</p>
          </CardHeader>
          <CardBody className="px-6 pb-6 space-y-6">
            
            {/* Toggle 1: Email notifications */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                  <RiNotification3Line className="text-emerald-700 text-lg" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-gray-800">Email Notifications</h4>
                  <p className="text-[11px] text-gray-400 max-w-sm leading-normal">
                    Receive summaries of feedback reports and scoring tips directly to your inbox.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('emailNotif')}
                className={cn(
                  'w-11 h-6 rounded-full transition-colors relative flex items-center',
                  pref.emailNotif ? 'bg-emerald-600' : 'bg-gray-200'
                )}
                aria-label="Toggle email notifications"
              >
                <span 
                  className={cn(
                    'w-4.5 h-4.5 rounded-full bg-white shadow-sm absolute transition-all duration-200 ease-in-out',
                    pref.emailNotif ? 'left-6' : 'left-1'
                  )}
                />
              </button>
            </div>

            {/* Toggle 2: Audio verification */}
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-gray-50 border border-gray-100 flex items-center justify-center flex-shrink-0">
                  <RiVolumeUpLine className="text-emerald-700 text-lg" />
                </div>
                <div className="space-y-0.5">
                  <h4 className="text-xs font-semibold text-gray-800">Audio Feedback Sounds</h4>
                  <p className="text-[11px] text-gray-400 max-w-sm leading-normal">
                    Play a chime notification at the start of question turns during voice mock rooms.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleToggle('audioVolume')}
                className={cn(
                  'w-11 h-6 rounded-full transition-colors relative flex items-center',
                  pref.audioVolume ? 'bg-emerald-600' : 'bg-gray-200'
                )}
                aria-label="Toggle audio feedback sounds"
              >
                <span 
                  className={cn(
                    'w-4.5 h-4.5 rounded-full bg-white shadow-sm absolute transition-all duration-200 ease-in-out',
                    pref.audioVolume ? 'left-6' : 'left-1'
                  )}
                />
              </button>
            </div>

          </CardBody>
          <CardFooter className="px-6 py-4 flex justify-end gap-2 bg-gray-50/50 rounded-b-xl">
            <Button variant="secondary" size="sm" type="button" disabled>
              Reset
            </Button>
            <Button size="sm" type="submit">
              Save Preferences
            </Button>
          </CardFooter>
        </Card>
      </form>
    </PageContainer>
  );
};

export default Settings;
