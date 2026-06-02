import PageContainer from '../components/layout/PageContainer';
import Card, { CardHeader, CardBody, CardFooter } from '../components/ui/Card';
import Button from '../components/ui/Button';
import Avatar from '../components/ui/Avatar';
import useAuth from '../hooks/useAuth';
import { useToast } from '../context/ToastContext';
import { RiUserLine, RiMailLine, RiShieldLine, RiCalendarLine } from 'react-icons/ri';

/**
 * Profile — Polished placeholder page for user accounts.
 */
const Profile = () => {
  const { user } = useAuth();
  const toast = useToast();

  const handleUpdateProfile = (e) => {
    e.preventDefault();
    toast.success('Your profile settings were simulated and updated successfully!');
  };

  // Format date of registration
  const joinDate = user?.createdAt 
    ? new Date(user.createdAt).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })
    : 'May 30, 2026';

  return (
    <PageContainer
      title="My Profile"
      subtitle="View your account information, stats summaries, and registration parameters."
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Avatar & Account Summary Card */}
        <div className="lg:col-span-1 space-y-6">
          <Card variant="bordered" className="text-center p-6 flex flex-col items-center">
            <Avatar
              name={user?.name}
              src={user?.avatar}
              size="xl"
              className="shadow-inner border border-gray-100"
            />
            <h3 className="text-base font-bold text-gray-800 mt-4 leading-snug">{user?.name || 'User'}</h3>
            <p className="text-xs text-gray-400 mt-1">{user?.email || 'user@example.com'}</p>
            <div className="mt-4 flex items-center justify-center gap-1.5 bg-emerald-50 text-emerald-800 text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full">
              <RiShieldLine />
              {user?.role || 'User Account'}
            </div>

            <div className="w-full border-t border-gray-100 mt-6 pt-5 flex flex-col gap-2.5 text-left text-xs">
              <div className="flex justify-between items-center text-gray-500">
                <span className="flex items-center gap-1.5 font-medium">
                  <RiCalendarLine /> Member since
                </span>
                <span className="font-semibold text-gray-700">{joinDate}</span>
              </div>
            </div>
          </Card>
        </div>

        {/* Right Column: Account Forms & Settings */}
        <div className="lg:col-span-2 space-y-6">
          <form onSubmit={handleUpdateProfile}>
            <Card variant="bordered" padding="none">
              <CardHeader className="px-6 pt-5">
                <h3 className="text-sm font-semibold text-gray-800">Account Details</h3>
                <p className="text-xs text-gray-400 mt-0.5">Your email address and full login identity credentials.</p>
              </CardHeader>
              <CardBody className="px-6 pb-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-500">Full Name</label>
                    <div className="relative flex items-center">
                      <RiUserLine className="absolute left-3 text-gray-400" />
                      <input 
                        type="text" 
                        defaultValue={user?.name || ''} 
                        readOnly 
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-200 bg-gray-50/50 text-sm text-gray-800 focus:outline-none cursor-not-allowed"
                      />
                    </div>
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-gray-500">Email Address</label>
                    <div className="relative flex items-center">
                      <RiMailLine className="absolute left-3 text-gray-400" />
                      <input 
                        type="email" 
                        defaultValue={user?.email || ''} 
                        readOnly 
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-gray-200 bg-gray-50/50 text-sm text-gray-800 focus:outline-none cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              </CardBody>
              <CardFooter className="px-6 py-4 flex justify-end gap-2 bg-gray-50/50 rounded-b-xl">
                <Button variant="secondary" size="sm" type="button" disabled>
                  Cancel
                </Button>
                <Button size="sm" type="submit">
                  Save Changes
                </Button>
              </CardFooter>
            </Card>
          </form>
        </div>

      </div>
    </PageContainer>
  );
};

export default Profile;
