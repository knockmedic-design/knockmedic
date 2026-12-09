import React, { useState, useEffect, createContext, useContext } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';

const DashboardLayoutContext = createContext<boolean>(false);

export interface DashboardLayoutProps {
  title?: string;
  pageTitle?: string;
  children?: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  title,
  pageTitle,
  children,
}) => {
  const isNested = useContext(DashboardLayoutContext);

  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('km_sales_sidebar_collapsed') === 'true';
  });

  // Listen to collapse changes in localStorage or custom event
  useEffect(() => {
    const handleStorage = () => {
      setIsCollapsed(localStorage.getItem('km_sales_sidebar_collapsed') === 'true');
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, []);

  if (isNested) {
    return <>{children || <Outlet />}</>;
  }

  return (
    <DashboardLayoutContext.Provider value={true}>
      <div className="min-h-screen bg-[#F8FAFC] flex">
        {/* Sidebar Navigation */}
        <Sidebar
          isMobileOpen={isMobileOpen}
          onMobileClose={() => setIsMobileOpen(false)}
        />

        {/* Main Area */}
        <div
          className={`flex-1 flex flex-col min-w-0 transition-all duration-300 ease-in-out ${
            isCollapsed ? 'lg:pl-[64px]' : 'lg:pl-[240px]'
          }`}
        >
          <Topbar
            onMobileMenuClick={() => setIsMobileOpen(true)}
            pageTitle={pageTitle || title}
          />

          <main className="flex-1 p-6 sm:p-8 max-w-[1400px] w-full mx-auto">
            {children || <Outlet />}
          </main>
        </div>
      </div>
    </DashboardLayoutContext.Provider>
  );
};
