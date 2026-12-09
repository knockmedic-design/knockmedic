import React, { useEffect, useState } from 'react';
import { get } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import { Users, Shield, Landmark, Activity, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';

export const SuperAdminDashboard: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await get<any>('/dashboard');
        if (res.success) setStats(res.data);
      } catch (err) {
        console.error('Failed to load superadmin stats:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">
            Sales SuperAdmin Control Center
          </h2>
          <p className="text-slate-500 text-sm mt-1">
            Global management across partners, coordinators, managers, and finance teams.
          </p>
        </div>

        <Link
          to="/superadmin/team/new"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0D5C53] text-white font-semibold text-sm hover:bg-[#063B35] transition-colors shadow-sm"
        >
          <UserPlus className="w-4 h-4" />
          <span>Provision Sales User</span>
        </Link>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Leads</span>
            <Activity className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats?.totalLeads || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Platform-wide patient referrals</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Registered Partners</span>
            <Users className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600">{loading ? '...' : stats?.totalPartners || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Field partner accounts</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Completed Treatments</span>
            <Shield className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{loading ? '...' : stats?.completedLeads || 0}</div>
          <div className="text-xs text-slate-500 mt-1">Verified patient procedures</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Payouts</span>
            <Landmark className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-purple-700">
            {loading ? '...' : formatCurrency(stats?.totalPaid || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Commission disbursements</div>
        </div>
      </div>
    </div>
  );
};

