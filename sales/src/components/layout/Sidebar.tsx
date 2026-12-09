import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  UserPlus,
  Users,
  Compass,
  BadgeDollarSign,
  Briefcase,
  CheckSquare,
  Landmark,
  ShieldCheck,
  FileSpreadsheet,
  History,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel } from '../../lib/utils';
import { SalesRole } from '../../types/sales';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  highlight?: boolean;
}

export interface SidebarProps {
  isMobileOpen?: boolean;
  onMobileClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  isMobileOpen = false,
  onMobileClose,
}) => {
  const { user, profile } = useAuth();
  const role = (profile?.role || user?.role) as SalesRole;

  // Collapsed state stored in localStorage (desktop only)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return localStorage.getItem('km_sales_sidebar_collapsed') === 'true';
  });

  const toggleCollapse = () => {
    setIsCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('km_sales_sidebar_collapsed', String(next));
      return next;
    });
  };

  // Close mobile drawer on route change
  useEffect(() => {
    if (isMobileOpen && onMobileClose) {
      onMobileClose();
    }
  }, [window.location.pathname]);

  const getNavItems = (): NavItem[] => {
    switch (role) {
      case 'sales_partner':
        return [
          { label: 'Dashboard', path: '/partner/dashboard', icon: LayoutDashboard },
          { label: 'Generate Lead', path: '/partner/leads/new', icon: UserPlus, highlight: true },
          { label: 'My Leads', path: '/partner/leads', icon: Users },
          { label: 'Journey Tracker', path: '/partner/journey', icon: Compass },
          { label: 'My Earnings', path: '/partner/earnings', icon: BadgeDollarSign },
        ];
      case 'sales_coordinator':
        return [
          { label: 'Dashboard', path: '/coordinator/dashboard', icon: LayoutDashboard },
          { label: 'All Leads', path: '/coordinator/leads', icon: Users },
          { label: 'My Team', path: '/coordinator/team', icon: Briefcase },
        ];
      case 'sales_manager':
        return [
          { label: 'Dashboard', path: '/manager/dashboard', icon: LayoutDashboard },
          { label: 'Pipeline', path: '/manager/pipeline', icon: Compass },
          { label: 'My Team', path: '/manager/team', icon: Users },
          { label: 'Approvals', path: '/manager/approvals', icon: CheckSquare },
        ];
      case 'sales_finance':
        return [
          { label: 'Dashboard', path: '/finance/dashboard', icon: LayoutDashboard },
          { label: 'Commissions', path: '/finance/commissions', icon: BadgeDollarSign },
          { label: 'Payouts', path: '/finance/payouts', icon: Landmark },
        ];
      case 'sales_super_admin':
        return [
          { label: 'Dashboard', path: '/superadmin/dashboard', icon: LayoutDashboard },
          { label: 'All Leads', path: '/superadmin/leads', icon: Users },
          { label: 'Team Management', path: '/superadmin/team', icon: Briefcase },
          { label: 'Commissions', path: '/superadmin/commissions', icon: BadgeDollarSign },
          { label: 'Payouts', path: '/superadmin/payouts', icon: Landmark },
          { label: 'Commission Slabs', path: '/superadmin/slabs', icon: FileSpreadsheet },
          { label: 'Audit Log', path: '/superadmin/audit', icon: History },
        ];
      default:
        return [];
    }
  };

  const navItems = getNavItems();

  const getInitials = (name?: string) => {
    if (!name) return 'KM';
    const parts = name.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };

  const fullName = profile?.fullName || user?.name || 'Sales Officer';
  const initials = getInitials(fullName);

  return (
    <>
      {/* Mobile Drawer Overlay */}
      {isMobileOpen && (
        <div
          onClick={onMobileClose}
          className="fixed inset-0 bg-black/60 backdrop-blur-xs z-40 lg:hidden transition-opacity"
        />
      )}

      {/* Main Sidebar Element */}
      <aside
        className={`fixed inset-y-0 left-0 z-50 flex flex-col justify-between transition-all duration-300 ease-in-out border-r border-[#132623] select-none ${
          isMobileOpen
            ? 'translate-x-0 w-[240px]'
            : '-translate-x-full lg:translate-x-0'
        } ${isCollapsed ? 'lg:w-[64px]' : 'lg:w-[240px]'}`}
        style={{ backgroundColor: 'var(--sidebar-bg)' }}
      >
        {/* Top Header */}
        <div>
          <div className="h-16 flex items-center justify-between px-3.5 border-b border-[#132623]">
            <div className="flex items-center gap-2.5 overflow-hidden">
              {isCollapsed && !isMobileOpen ? (
                <div
                  className="w-9 h-9 rounded-xl bg-white flex items-center justify-center p-1.5 shadow-xs shrink-0 border border-white/20"
                  title="KnockMedic Sales"
                >
                  <img
                    src="/knockmedic_mark.png"
                    alt="KnockMedic"
                    className="h-full w-full object-contain"
                  />
                </div>
              ) : (
                <div className="flex items-center gap-2 overflow-hidden">
                  <div className="h-8 px-2 py-1 rounded-lg bg-white flex items-center justify-center shadow-xs shrink-0 border border-white/20">
                    <img
                      src="/knockmedic_logo.png"
                      alt="KnockMedic"
                      className="h-5 w-auto object-contain"
                    />
                  </div>
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-[#0D5C53] text-[#10B981] border border-[#10B981]/30 uppercase tracking-wider shrink-0">
                    Sales
                  </span>
                </div>
              )}
            </div>

            {/* Mobile close button */}
            <button
              onClick={onMobileClose}
              className="lg:hidden text-slate-400 hover:text-white p-1 rounded-md"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation links */}
          <nav className="p-2.5 space-y-1.5 mt-3">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  title={isCollapsed && !isMobileOpen ? item.label : undefined}
                  className={({ isActive }) =>
                    `group relative flex items-center gap-3 px-3 py-2.5 rounded-[10px] text-sm font-medium transition-all duration-150 ${
                      item.highlight && !isActive
                        ? 'bg-[#0D5C53] text-white hover:bg-[#063B35] shadow-xs'
                        : isActive
                        ? 'bg-[#0D5C53]/20 text-white font-semibold'
                        : 'text-slate-400 hover:text-white hover:bg-[#132B28]'
                    } ${isCollapsed && !isMobileOpen ? 'justify-center px-0' : ''}`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {/* Left teal border active indicator */}
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-[3px] rounded-r-md bg-[#10B981]" />
                      )}

                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive
                            ? 'text-[#10B981]'
                            : item.highlight
                            ? 'text-white'
                            : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      />

                      {(!isCollapsed || isMobileOpen) && (
                        <span className="truncate">{item.label}</span>
                      )}
                    </>
                  )}
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* Bottom User Area & Collapse Button */}
        <div className="p-3 border-t border-[#132623] space-y-2">
          {/* User badge */}
          <div
            className={`flex items-center gap-3 p-2 rounded-[12px] bg-[#0E1513] border border-[#162e29] ${
              isCollapsed && !isMobileOpen ? 'justify-center p-1.5' : ''
            }`}
          >
            <div className="w-8 h-8 rounded-full bg-[#132B28] text-[#10B981] font-semibold text-xs flex items-center justify-center shrink-0 border border-[#0D5C53]/50">
              {initials}
            </div>
            {(!isCollapsed || isMobileOpen) && (
              <div className="overflow-hidden flex-1 min-w-0">
                <div className="text-xs font-semibold text-white truncate font-heading">
                  {fullName}
                </div>
                <div className="text-[10px] text-[#10B981] font-medium uppercase tracking-wider truncate">
                  {getRoleLabel(role)}
                </div>
              </div>
            )}
          </div>

          {/* Desktop Collapse Toggle */}
          <button
            onClick={toggleCollapse}
            className="hidden lg:flex w-full items-center justify-center gap-2 py-1.5 text-xs text-slate-400 hover:text-white hover:bg-[#132B28] rounded-[8px] transition-colors"
            title={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <>
                <ChevronLeft className="w-4 h-4" />
                <span className="text-[11px] font-medium tracking-wide">Collapse</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
};
