import { useRef, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { 
  RiMenu3Line, 
  RiBriefcaseLine, 
  RiNotification3Line, 
  RiLogoutBoxRLine, 
  RiUserLine, 
  RiSettings4Line,
  RiVideoLine,
  RiFileList3Line,
  RiPieChartLine,
  RiAwardLine,
  RiTimeLine
} from 'react-icons/ri';
import cn from '../../utils/cn';
import useAuth from '../../hooks/useAuth';
import { useDashboard } from '../../context/DashboardContext';
import Avatar from '../ui/Avatar';
import { useToast } from '../../context/ToastContext';

/**
 * Navbar — Top navigation bar with dynamic greetings, dates, notifications, and profile menus.
 */
const Navbar = () => {
  const { user, logout } = useAuth();
  const { toggleMobileDrawer, isDropdownOpen, toggleDropdown, closeDropdown, dashboardData } = useDashboard();
  const navigate = useNavigate();
  const dropdownRef = useRef(null);
  const toast = useToast();

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const notificationsRef = useRef(null);

  // Close notifications dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationsRef.current && !notificationsRef.current.contains(event.target)) {
        setIsNotificationsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Sync notifications with shared dashboardData
  useEffect(() => {
    if (!dashboardData) return;
    
    const list = [];
    
    // 1. Resume Parsed
    if (dashboardData.resumeStatus?.uploaded) {
      list.push({
        id: 'resume-parsed',
        type: 'resume',
        title: 'Resume Successfully Processed',
        text: `${dashboardData.resumeStatus.skillsCount} skills detected.`,
        ctaText: 'View Resume',
        link: '/dashboard/resume',
        unread: false,
        time: 'Just now'
      });
    } else {
      list.push({
        id: 'resume-missing',
        type: 'reminder',
        title: 'Complete Profile Setup',
        text: 'Upload your resume to unlock personalized mock interview stages.',
        ctaText: 'Upload Resume',
        link: '/dashboard/resume',
        unread: true,
        time: '1d ago'
      });
    }

    // 2. Latest Completed Interview
    const completedCount = dashboardData.performance?.interviewsCompleted || 0;
    const latestScore = dashboardData.performance?.latestScore || 0;
    const latestInt = dashboardData.recentInterviews?.find(i => i.status === 'completed');

    if (completedCount > 0) {
      list.push({
        id: 'latest-completed',
        type: 'completed',
        title: `${latestInt?.interviewType === 'hr' ? 'Behavioral' : 'Technical'} Interview Completed`,
        text: `Score: ${latestInt?.overallScore || latestScore}/100. View your full report and feedback timeline.`,
        ctaText: 'View Report',
        link: latestInt?.reportId ? `/report/${latestInt.reportId}` : '/dashboard/reports',
        unread: true,
        time: '2h ago'
      });
    } else {
      list.push({
        id: 'first-session-reminder',
        type: 'reminder',
        title: 'Welcome to InterviewAI',
        text: 'Start your first mock interview to get detailed diagnostic reports.',
        ctaText: 'Start Interview',
        link: '/interview/setup',
        unread: true,
        time: 'Just now'
      });
    }

    // 3. AI Insights weak area suggestion
    if (dashboardData.weaknesses?.length > 0) {
      const topWeakness = dashboardData.weaknesses[0].name;
      list.push({
        id: 'ai-insight-weakness',
        type: 'insight',
        title: 'AI Practice Recommendation',
        text: `"${topWeakness}" appeared repeatedly in recent weak areas. Practice recommended.`,
        ctaText: 'View Details',
        link: `/interview/setup?topic=${encodeURIComponent(topWeakness)}`,
        unread: true,
        time: '1h ago'
      });
    }

    // 4. Achievement for score
    if (dashboardData.performance?.bestScore >= 90) {
      list.push({
        id: 'achievement-best',
        type: 'achievement',
        title: 'New Personal Best',
        text: `Score: ${dashboardData.performance.bestScore}/100`,
        ctaText: 'View Interview',
        link: '/dashboard/reports',
        unread: false,
        time: 'Yesterday'
      });
    }

    // 5. Practice Reminder (No interview completed in 5 days)
    if (completedCount > 0 && latestInt) {
      const lastDate = new Date(latestInt.completedAt || latestInt.createdAt);
      const diffTime = Math.abs(new Date() - lastDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays >= 5) {
        list.push({
          id: 'practice-reminder',
          type: 'reminder',
          title: 'Practice Reminder',
          text: 'No interview completed in 5 days.',
          ctaText: 'Start Interview',
          link: '/interview/setup',
          unread: true,
          time: `${diffDays}d ago`
        });
      }
    }

    setNotifications(list);
    setUnreadCount(list.filter(n => n.unread).length);
  }, [dashboardData]);

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        closeDropdown();
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [closeDropdown]);

  // Close dropdown on Escape key press
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        closeDropdown();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [closeDropdown]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  // Get current formatted date
  const formattedDate = new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });

  return (
    <header className="h-16 bg-white border-b border-gray-200 sticky top-0 z-30 flex-shrink-0">
      <div className="h-full flex items-center justify-between px-4 md:px-6">

        {/* Left: mobile hamburger & logo OR desktop greeting & date */}
        <div className="flex items-center gap-3 min-w-0">
          {/* Mobile hamburger */}
          <button
            type="button"
            onClick={toggleMobileDrawer}
            className={cn(
              'lg:hidden p-2 rounded-lg text-gray-500',
              'hover:bg-gray-100 hover:text-gray-900',
              'transition-colors duration-150',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700'
            )}
            aria-label="Open navigation menu"
          >
            <RiMenu3Line className="text-lg" aria-hidden="true" />
          </button>

          {/* Mobile Brand */}
          <Link
            to="/dashboard"
            className="flex items-center gap-2 lg:hidden flex-shrink-0"
            aria-label="InterviewAI home"
          >
            <span className="w-7.5 h-7.5 rounded-lg bg-emerald-700 flex items-center justify-center flex-shrink-0">
              <RiBriefcaseLine className="text-white text-base" aria-hidden="true" />
            </span>
            <span className="font-semibold text-gray-900 text-sm tracking-tight">
              InterviewAI
            </span>
          </Link>

          {/* Desktop Greeting & Date */}
          <div className="hidden lg:flex lg:flex-col lg:items-start min-w-0">
            <h1 className="text-sm font-semibold text-gray-900 truncate max-w-[280px]">
              {user?.name ? `Welcome back, ${user.name.split(' ')[0]} 👋` : 'Welcome back 👋'}
            </h1>
            <span className="text-[11px] text-gray-400 font-semibold tracking-wide uppercase mt-0.5">
              {formattedDate}
            </span>
          </div>
        </div>

        {/* Right: Notifications & Profile Dropdown */}
        <div className="flex items-center gap-3">
          {/* Notifications UI Dropdown and Bell */}
          <div className="relative" ref={notificationsRef}>
            <button
              type="button; shadow-none"
              onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
              className={cn(
                'p-2 rounded-lg text-gray-400 hover:text-gray-900 hover:bg-gray-100',
                'transition-all duration-150 relative focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700',
                isNotificationsOpen && 'text-gray-900 bg-gray-100'
              )}
              aria-label="View notifications"
            >
              <RiNotification3Line className="text-lg" aria-hidden="true" />
              {/* Notification badge */}
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-4 h-4 rounded-full bg-emerald-600 border border-white flex items-center justify-center text-[8px] font-bold text-white px-0.5 animate-pulse">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Notifications Dropdown Panel */}
            {isNotificationsOpen && (
              <div
                className={cn(
                  'absolute right-0 top-full mt-2.5 w-80 sm:w-96 bg-white border border-gray-200/80 rounded-xl shadow-xl z-50 overflow-hidden',
                  'transform origin-top-right transition-all duration-150 ease-out animate-fadeIn'
                )}
                role="menu"
                aria-label="Notifications menu"
              >
                <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between bg-gray-50/50">
                  <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wider">Notifications</h4>
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setNotifications(prev => prev.map(n => ({ ...n, unread: false })));
                        setUnreadCount(0);
                        toast.success('All notifications marked as read.');
                      }}
                      className="text-[10px] font-semibold text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer border-none bg-transparent"
                    >
                      Mark all read
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-gray-50">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-xs text-gray-400">
                      No notifications available.
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => {
                          setNotifications(prev => prev.map(item => item.id === n.id ? { ...item, unread: false } : item));
                          setUnreadCount(prev => Math.max(0, prev - (n.unread ? 1 : 0)));
                          setIsNotificationsOpen(false);
                          navigate(n.link);
                        }}
                        className={cn(
                          'p-4 hover:bg-gray-50/50 transition-colors cursor-pointer text-left flex gap-3 items-start relative',
                          n.unread && 'bg-emerald-50/10'
                        )}
                      >
                        {n.unread && (
                          <span className="absolute left-0 top-0 bottom-0 w-0.5 bg-emerald-600" />
                        )}
                        
                        <div className="mt-0.5 flex-shrink-0">
                          {n.type === 'resume' && <RiFileList3Line className="text-base text-emerald-600" />}
                          {n.type === 'completed' && <RiVideoLine className="text-base text-emerald-650" />}
                          {n.type === 'insight' && <RiPieChartLine className="text-base text-amber-600" />}
                          {n.type === 'achievement' && <RiAwardLine className="text-base text-purple-600" />}
                          {n.type === 'reminder' && <RiTimeLine className="text-base text-blue-500" />}
                        </div>

                        <div className="space-y-1.5 min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-bold text-gray-800 truncate">{n.title}</p>
                            <span className="text-[9px] text-gray-400 flex-shrink-0">{n.time}</span>
                          </div>
                          <p className="text-[11px] text-gray-500 leading-normal">{n.text}</p>
                          <div className="pt-0.5">
                            <span className="inline-flex items-center text-[10px] font-bold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 px-2 py-0.5 rounded transition-all border border-emerald-100/50">
                              {n.ctaText || 'View'}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User profile dropdown container */}
          <div className="relative" ref={dropdownRef}>
            <button
              type="button"
              onClick={toggleDropdown}
              aria-expanded={isDropdownOpen}
              aria-haspopup="true"
              className={cn(
                'flex items-center gap-1.5 p-1 rounded-full hover:bg-gray-100 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-700 focus-visible:ring-offset-1'
              )}
              aria-label="User profile menu"
            >
              <Avatar
                name={user?.name}
                src={user?.avatar}
                size="sm"
              />
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div
                className={cn(
                  'absolute right-0 top-full mt-2.5 w-56 bg-white border border-gray-200/80 rounded-xl shadow-xl py-1.5 z-50',
                  'transform origin-top-right transition-all duration-150 ease-out animate-fadeIn'
                )}
                role="menu"
                aria-label="User menu options"
              >
                {/* Profile Header */}
                <div className="px-3.5 py-2 border-b border-gray-100">
                  <p className="text-xs text-gray-400 font-semibold uppercase tracking-wider mb-0.5">Account</p>
                  <p className="text-sm font-semibold text-gray-800 truncate">{user?.name || 'User'}</p>
                  <p className="text-xs text-gray-500 truncate">{user?.email || 'user@example.com'}</p>
                </div>

                {/* Menu items */}
                <div className="p-1">
                  <Link
                    to="/dashboard/profile"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors font-medium"
                    role="menuitem"
                  >
                    <RiUserLine className="text-base text-gray-400" />
                    Profile Settings
                  </Link>
                  <Link
                    to="/dashboard/settings"
                    onClick={closeDropdown}
                    className="flex items-center gap-2.5 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-50 rounded-lg transition-colors font-medium"
                    role="menuitem"
                  >
                    <RiSettings4Line className="text-base text-gray-400" />
                    Preferences
                  </Link>
                </div>

                <div className="border-t border-gray-100 p-1">
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors font-medium text-left"
                    role="menuitem"
                  >
                    <RiLogoutBoxRLine className="text-base" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

      </div>
    </header>
  );
};

export default Navbar;
