import React from 'react';
import { Sidebar } from '../components/common/Sidebar.tsx';

interface DashboardLayoutProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  onNavigate: (page: string) => void;
  children: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  activeTab,
  onTabChange,
  onNavigate,
  children,
}) => {
  return (
    <div className="flex-1 flex flex-col md:flex-row max-w-7xl w-full mx-auto">
      {/* Desktop & Tablet Sidebar */}
      <div className="hidden md:block">
        <Sidebar activeTab={activeTab} onTabChange={onTabChange} onNavigate={onNavigate} />
      </div>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto bg-slate-50/50">
        {children}
      </main>
    </div>
  );
};
