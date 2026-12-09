import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import {
  Bell,
  ChevronDown,
  User,
  LogOut,
  Menu,
  Shield,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getRoleLabel } from '../../lib/utils';
import { SalesRole } from '../../types/sales';

export interface TopbarProps {
  onMobileMenuClick?: () => void;
  pageTitle?: string;
}

export const Topbar: React.FC<TopbarProps> = ({
  onMobileMenuClick,
  pageTitle,
}) => {
  const { user, profile, logout } = useAuth();
  const location = useLocation();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Compute breadcrumb / page title from URL pathname if not provided
  const getBreadcrumb = (): string => {
    if (pageTitle) return pageTitle;
    const path = location.pathname.split('/').filter(Boolean);
    if (path.length === 0) return 'Dashboard';
    const last = path[path.length - 1];
    return last
      .split('-')
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(' ');
  };

  const role = (profile?.role || user?.role) as SalesRole;
  const fullName = profile?.fullName || user?.name || 'Sales Staff';

  return (
    <header className="h-16 px-6 sm:px-8 flex items-center justify-between border-b border-[#E2E8F0] bg-white sticky top-0 z-30 select-none">
      {/* Left: Mobile Toggle & Breadcrumbs */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMobileMenuClick}
          className="lg:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="lg:hidden flex items-center shrink-0">
          <img
            src="/knockmedic_mark.png"
            alt="KnockMedic"
            className="h-6 w-6 object-contain"
          />
        </div>

        <nav aria-label="Breadcrumb" className="flex items-center gap-2">
          <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider hidden sm:inline">
            KnockMedic Sales
          </span>
          <span className="text-slate-300 hidden sm:inline">/</span>
          <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight font-heading">
            {getBreadcrumb()}
          </h1>
        </nav>
      </div>

      {/* Right: Notification & User Dropdown */}
      <div className="flex items-center gap-4">
        {/* Territory pill if present */}
        {profile?.territory && (
          <div className="hidden md:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#E6F4F1] text-[#0D5C53] border border-[#0D5C53]/20">
            <span className="w-1.5 h-1.5 rounded-full bg-[#0D5C53]" />
            <span>{profile.territory}</span>
          </div>
        )}

        {/* Notifications Bell */}
        <button
          type="button"
          className="relative p-2 rounded-[10px] text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          aria-label="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-[#FF5A36] ring-2 ring-white" />
        </button>

        <div className="h-6 w-px bg-slate-200" />

        {/* User Dropdown */}
        <div className="relative" ref={dropdownRef}>
          <button
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2.5 p-1 rounded-xl hover:bg-slate-50 transition-colors focus:outline-none"
          >
            <div className="w-8 h-8 rounded-full bg-[#0D5C53] text-white font-semibold text-xs flex items-center justify-center shrink-0 shadow-xs">
              {fullName.charAt(0).toUpperCase()}
            </div>
            <div className="text-left hidden sm:block">
              <div className="text-xs font-bold text-slate-900 font-heading leading-tight truncate max-w-[120px]">
                {fullName}
              </div>
              <div className="text-[10px] text-slate-500 font-medium">
                {getRoleLabel(role)}
              </div>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${
                dropdownOpen ? 'rotate-180' : ''
              }`}
            />
          </button>

          {/* Animated Dropdown Menu */}
          {dropdownOpen && (
            <div
              className="absolute right-0 mt-2 w-56 bg-white rounded-[16px] border border-[#E2E8F0] shadow-xl py-2 z-50 animate-fade-in"
              style={{ boxShadow: 'var(--shadow-dropdown)' }}
            >
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 font-heading">
                  {fullName}
                </p>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {profile?.email || user?.email}
                </p>
                <div className="mt-1.5 inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#E6F4F1] text-[#0D5C53]">
                  {getRoleLabel(role)}
                </div>
              </div>

              <div className="py-1">
                <Link
                  to="/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
                >
                  <User className="w-4 h-4 text-slate-400" />
                  <span>My Profile</span>
                </Link>

                <div className="px-4 py-1.5 text-[11px] text-slate-400 flex items-center gap-2">
                  <Shield className="w-3.5 h-3.5" />
                  <span>ID: {profile?.employeeCode || 'KM-SALES'}</span>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  onClick={() => {
                    setDropdownOpen(false);
                    logout();
                  }}
                  className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-[#FF5A36] hover:bg-red-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

