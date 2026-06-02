import { NavLink } from 'react-router-dom';
import {
  RiDashboardLine,
  RiVideoLine,
  RiFileList3Line,
  RiFileUserLine,
  RiBriefcaseLine,
  RiLogoutBoxRLine,
  RiUserLine,
  RiSettings4Line,
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from 'react-icons/ri';
import cn from '../../utils/cn';
import useAuth from '../../hooks/useAuth';
import { useDashboard } from '../../context/DashboardContext';
import Avatar from '../ui/Avatar';

/**
 * navItems — Sidebar navigation configuration.
 */
const navItems = [
  { label: 'Dashboard',  to: '/dashboard',            icon: RiDashboardLine, end: true },
  { label: 'Interviews', to: '/dashboard/interviews',   icon: RiVideoLine,     end: false },
  { label: 'Reports',    to: '/dashboard/reports',      icon: RiFileList3Line, end: false },
  { label: 'Resume',     to: '/dashboard/resume',       icon: RiFileUserLine,  end: false },
  { label: 'Profile',    to: '/dashboard/profile',      icon: RiUserLine,      end: false },
  { label: 'Settings',   to: '/dashboard/settings',     icon: RiSettings4Line,  end: false },
];

/**
 * NavItem — individual link item matching responsive sizes.
 */
const NavItem = ({ to, label, icon: Icon, end, onClose, collapsed }) => (
  <NavLink to={to} end={end} onClick={onClose}>
    {({ isActive }) => (
      <span
        title={collapsed ? label : undefined}
        className={cn(
          'flex items-center gap-3 px-3 py-2.5 text-sm font-medium transition-all duration-150 cursor-pointer',
          collapsed ? 'justify-center mx-1.5 rounded-lg' : 'justify-start px-4 mx-2 rounded-lg',
          isActive
            ? 'bg-emerald-50 text-emerald-700 font-semibold shadow-xs'
            : 'text-gray-500 hover:bg-gray-50 hover:text-gray-900'
        )}
        aria-current={isActive ? 'page' : undefined}
      >
        <Icon 
          className={cn(
            'text-lg flex-shrink-0 transition-colors',
            isActive ? 'text-emerald-750' : 'text-gray-400 group-hover:text-gray-600'
          )} 
          aria-hidden="true" 
        />
        {!collapsed && <span className="animate-fadeInFast truncate">{label}</span>}
      </span>
    )}
  </NavLink>
);

const SidebarContent = ({ onClose, collapsed }) => {
  const { user, logout } = useAuth();

  const handleLogout = () => {
    logout();
    onClose?.();
  };

  return (
    <div className="flex flex-col h-full bg-white select-none relative">
      {/* Brand area */}
      <div className={cn(
        "h-16 flex items-center border-b border-gray-100 flex-shrink-0 relative",
        collapsed ? "justify-center" : "justify-between px-4 lg:px-5"
      )}>
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-lg bg-emerald-700 flex items-center justify-center flex-shrink-0 shadow-md shadow-emerald-800/10">
            <RiBriefcaseLine className="text-white text-base" aria-hidden="true" />
          </span>
          {!collapsed && (
            <span className="font-semibold text-gray-950 text-sm tracking-tight truncate animate-fadeInFast">
              InterviewAI
            </span>
          )}
        </div>
      </div>

      {/* Navigation menu */}
      <nav className="flex-1 py-4 overflow-y-auto" aria-label="Sidebar navigation">
        <ul className="space-y-1" role="list">
          {navItems.map((item) => (
            <li key={item.to}>
              <NavItem {...item} onClose={onClose} collapsed={collapsed} />
            </li>
          ))}
        </ul>
      </nav>

      {/* Bottom user profile segment */}
      <div className="flex-shrink-0 p-3 border-t border-gray-100">
        <div className={cn(
          "flex items-center gap-2 p-1.5 rounded-lg bg-gray-50 border border-gray-100/50",
          collapsed ? "justify-center" : "justify-between px-2"
        )}>
          <div className="flex items-center gap-2.5 min-w-0">
            <Avatar 
              name={user?.name}
              src={user?.avatar}
              size="sm"
            />
            {!collapsed && (
              <div className="flex flex-col min-w-0 animate-fadeInFast">
                <span className="text-xs font-semibold text-gray-800 truncate leading-none mb-0.5">
                  {user?.name || 'User'}
                </span>
                <span className="text-[10px] text-gray-400 truncate leading-none">
                  {user?.email || ''}
                </span>
              </div>
            )}
          </div>
          
          {!collapsed && (
            <button
              type="button"
              onClick={handleLogout}
              className={cn(
                'p-1.5 rounded-md text-gray-400 hover:text-red-650 hover:bg-red-50',
                'transition-all duration-150 flex-shrink-0 cursor-pointer',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500'
              )}
              aria-label="Log out"
              title="Log out"
            >
              <RiLogoutBoxRLine className="text-base" aria-hidden="true" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const Sidebar = () => {
  const { isMobileDrawerOpen, toggleMobileDrawer, isSidebarCollapsed, toggleSidebar } = useDashboard();

  return (
    <>
      <aside 
        className={cn(
          'hidden md:flex md:flex-col flex-shrink-0 bg-white border-r border-gray-200 h-screen transition-all duration-200 ease-in-out relative',
          isSidebarCollapsed ? 'w-[68px]' : 'w-60'
        )}
      >
        {/* Floating Collapse Arrow (visible on desktop only) */}
        <button
          type="button"
          onClick={toggleSidebar}
          className="absolute -right-3 top-5 w-6 h-6 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-400 hover:text-gray-700 hover:border-gray-300 shadow-sm cursor-pointer z-20 hover:scale-110 transition-all hidden md:flex"
          title={isSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {isSidebarCollapsed ? (
            <RiArrowRightSLine className="text-base" />
          ) : (
            <RiArrowLeftSLine className="text-base" />
          )}
        </button>
        
        <SidebarContent collapsed={isSidebarCollapsed} />
      </aside>

      {/* ── Mobile Sidebar Drawer ── */}
      {isMobileDrawerOpen && (
        <>
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black/45 z-40 md:hidden animate-fadeIn"
            onClick={toggleMobileDrawer}
            aria-hidden="true"
          />
          {/* Drawer container */}
          <aside
            className={cn(
              'fixed inset-y-0 left-0 z-50 w-64 bg-white border-r border-gray-200 md:hidden',
              'shadow-2xl animate-slideIn'
            )}
            aria-label="Mobile navigation"
          >
            <SidebarContent collapsed={false} onClose={toggleMobileDrawer} />
          </aside>
        </>
      )}
    </>
  );
};

export default Sidebar;
