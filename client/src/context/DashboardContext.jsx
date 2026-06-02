import { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { getDashboardOverview } from '../services/dashboardApi';
import { STORAGE_KEYS } from '../constants';

const DashboardContext = createContext(null);

export const DashboardProvider = ({ children }) => {
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [dashboardData, setDashboardData] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const location = useLocation();

  // Reset mobile drawer and dropdown on route change
  useEffect(() => {
    setIsMobileDrawerOpen(false);
    setIsDropdownOpen(false);
  }, [location.pathname]);

  const refreshDashboardData = async () => {
    try {
      setDashboardLoading(true);
      const res = await getDashboardOverview();
      setDashboardData(res);
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setDashboardLoading(false);
    }
  };

  useEffect(() => {
    // Only fetch if token exists in localStorage (safety check)
    const token = localStorage.getItem(STORAGE_KEYS.TOKEN);
    if (token) {
      refreshDashboardData();
    }
  }, [location.pathname]);

  const toggleSidebar = () => {
    setIsSidebarCollapsed((v) => !v);
  };

  const toggleMobileDrawer = () => {
    setIsMobileDrawerOpen((v) => !v);
  };

  const closeMobileDrawer = () => {
    setIsMobileDrawerOpen(false);
  };

  const toggleDropdown = () => {
    setIsDropdownOpen((v) => !v);
  };

  const closeDropdown = () => {
    setIsDropdownOpen(false);
  };

  const value = {
    isSidebarCollapsed,
    isMobileDrawerOpen,
    isDropdownOpen,
    dashboardData,
    dashboardLoading,
    refreshDashboardData,
    toggleSidebar,
    toggleMobileDrawer,
    closeMobileDrawer,
    toggleDropdown,
    closeDropdown,
    setDropdownOpen: setIsDropdownOpen,
    setSidebarCollapsed: setIsSidebarCollapsed,
  };

  return (
    <DashboardContext.Provider value={value}>
      {children}
    </DashboardContext.Provider>
  );
};

export const useDashboard = () => {
  const ctx = useContext(DashboardContext);
  if (!ctx) throw new Error('useDashboard must be used within DashboardProvider');
  return ctx;
};

export default DashboardContext;
