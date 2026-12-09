import React, { useEffect, useState } from 'react';
import { get } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { formatCurrency, formatDate, getStatusColor, getStatusLabel } from '../../lib/utils';
import { SalesLead } from '../../types/sales';
import { Users, CheckCircle2, Clock, Wallet, Plus, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

export const PartnerDashboard: React.FC = () => {
  const { profile } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [recentLeads, setRecentLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, leadsRes] = await Promise.all([
          get<any>('/dashboard'),
          get<{ leads: SalesLead[] }>('/leads/my?limit=5'),
        ]);

        if (statsRes.success) setStats(statsRes.data);
        if (leadsRes.success) setRecentLeads(leadsRes.data?.leads || []);
      } catch (err) {
        console.error('Failed to load partner dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const totalLeads: number = stats?.leads
    ? (Object.values(stats.leads) as number[]).reduce((a: number, b: number) => a + b, 0)
    : 0;

  const totalApproved = stats?.commissions?.approved || 0;
  const totalPaid = stats?.commissions?.paid || 0;

  return (
    <div className="space-y-8">
      {/* Welcome Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-gradient-to-r from-[#0D5C53] to-[#1A7A6F] text-white shadow-lg">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Hello, {profile?.fullName}!
          </h2>
          <p className="text-emerald-100 text-sm mt-1">
            Empowering healthcare access. Track your patient referrals and commissions.
          </p>
        </div>
        <Link
          to="/partner/leads/new"
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-[#0D5C53] font-semibold text-sm hover:bg-emerald-50 transition-colors shadow-md shrink-0"
        >
          <Plus className="w-4 h-4" />
          <span>Submit New Lead</span>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Leads</span>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <div className="text-2xl font-bold text-slate-900">{loading ? '...' : totalLeads}</div>
          <div className="text-xs text-slate-500 mt-1">All-time submitted referrals</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">In Progress</span>
            <Clock className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? '...' : (stats?.leads?.appointment_scheduled || 0) + (stats?.leads?.patient_contacted || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Contacted & scheduled</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Completed</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? '...' : (stats?.leads?.service_completed || 0) + (stats?.leads?.approved || 0) + (stats?.leads?.paid || 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1">Procedures finalized</div>
        </div>

        <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider">Total Earned</span>
            <Wallet className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900">
            {loading ? '...' : formatCurrency(totalApproved + totalPaid)}
          </div>
          <div className="text-xs text-emerald-600 font-medium mt-1">
            Paid: {formatCurrency(totalPaid)}
          </div>
        </div>
      </div>

      {/* Recent Leads Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900 text-lg">Recent Referrals</h3>
          <Link
            to="/partner/leads"
            className="text-xs font-semibold text-[#0D5C53] hover:underline flex items-center gap-1"
          >
            <span>View All</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-600">
            <thead className="bg-slate-50/75 text-xs uppercase font-semibold text-slate-500 border-b border-slate-100">
              <tr>
                <th className="px-6 py-3.5">Lead ID</th>
                <th className="px-6 py-3.5">Patient</th>
                <th className="px-6 py-3.5">Category</th>
                <th className="px-6 py-3.5">Status</th>
                <th className="px-6 py-3.5">Submitted</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {recentLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                    {loading ? 'Loading leads...' : 'No referrals submitted yet.'}
                  </td>
                </tr>
              ) : (
                recentLeads.map((lead) => (
                  <tr key={lead._id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-6 py-4 font-mono font-semibold text-slate-900 text-xs">
                      {lead.leadId}
                    </td>
                    <td className="px-6 py-4 font-medium text-slate-900">
                      {lead.patientName}
                    </td>
                    <td className="px-6 py-4 text-slate-600">
                      {lead.serviceCategory}
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusColor(lead.status)}`}>
                        {getStatusLabel(lead.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs text-slate-500">
                      {formatDate(lead.createdAt)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

