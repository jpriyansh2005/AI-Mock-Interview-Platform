import { Outlet } from 'react-router-dom';
import { DashboardProvider, useDashboard } from '../context/DashboardContext';
import Navbar from '../components/layout/Navbar';
import Sidebar from '../components/layout/Sidebar';
import cn from '../utils/cn';

/**
 * DashboardLayoutContent — Inner layout rendering logic.
 * Accesses UI states from DashboardContext.
 */
const DashboardLayoutContent = ({ children }) => {
  const { isSidebarCollapsed, isMobileDrawerOpen, toggleMobileDrawer, closeMobileDrawer } = useDashboard();

  return (
    <div className="min-h-screen flex bg-gray-50/50 overflow-hidden">
      {/* Sidebar: occupies full viewport height */}
      <Sidebar />

      {/* Right Content Area: Navbar and scrollable main page */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Navbar */}
        <Navbar />

        {/* Nested page content area */}
        <main 
          className={cn(
            'flex-1 overflow-y-auto transition-all duration-200 ease-in-out',
            'focus:outline-none'
          )}
          tabIndex={-1}
        >
          {/* Outlet renders the active nested route page or direct children wrapper */}
          {children || <Outlet />}
        </main>
      </div>
    </div>
  );
};

/**
 * DashboardLayout — Application shell wrapper.
 * Wraps downstream components in DashboardProvider.
 */
const DashboardLayout = ({ children }) => {
  return (
    <DashboardProvider>
      <DashboardLayoutContent>{children}</DashboardLayoutContent>
    </DashboardProvider>
  );
};

export default DashboardLayout;
