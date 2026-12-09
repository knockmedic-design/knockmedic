import React from 'react';
import { Bell, UserCircle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export const Navbar: React.FC<{ title?: string }> = ({ title }) => {
  const { user, profile } = useAuth();

  return (
    <header className="h-16 px-8 flex items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur sticky top-0 z-20">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight">
          {title || 'Dashboard'}
        </h1>
      </div>

      <div className="flex items-center gap-4">
        {profile?.territory && (
          <div className="px-3 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-700 border border-slate-200">
            Territory: <span className="font-semibold text-slate-900">{profile.territory}</span>
          </div>
        )}

        <button
          type="button"
          className="p-2 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 transition-colors relative"
          title="Notifications"
        >
          <Bell className="w-5 h-5" />
          <span className="w-2 h-2 rounded-full bg-[#FF5A36] absolute top-1.5 right-1.5" />
        </button>

        <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
          <UserCircle className="w-8 h-8 text-slate-400" />
          <div className="text-left hidden sm:block">
            <div className="text-xs font-semibold text-slate-900">
              {profile?.fullName || user?.name}
            </div>
            <div className="text-[11px] text-slate-500">
              {profile?.employeeCode || user?.email}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
};

