import React, { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  LabelList,
  Cell,
} from 'recharts';
import {
  Compass,
  Users,
  CheckCircle,
  TrendingUp,
  AlertTriangle,
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  Clock,
  IndianRupee,
  ShieldCheck,
  ChevronRight,
  Eye,
} from 'lucide-react';
import { get, patch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { SalesProfile, SalesLead, SalesCommission } from '../../types/sales';
import {
  formatCurrency,
  formatDate,
  getRoleLabel,
  getStatusLabel,
  cn,
} from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

interface TeamMemberPerformance {
  profileId: string;
  name: string;
  role: string;
  territory: string;
  totalLeads: number;
  completed: number;
  conversionRate: number;
  earnings: number;
}

type SortField =
  | 'name'
  | 'role'
  | 'territory'
  | 'totalLeads'
  | 'completed'
  | 'conversionRate'
  | 'earnings';

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();

  const [stats, setStats] = useState<any>(null);
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [teamProfiles, setTeamProfiles] = useState<SalesProfile[]>([]);
  const [underReviewCommissions, setUnderReviewCommissions] = useState<SalesCommission[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Sorting state for team table
  const [sortField, setSortField] = useState<SortField>('totalLeads');
  const [sortAsc, setSortAsc] = useState<boolean>(false);

  useEffect(() => {
    const fetchManagerData = async () => {
      try {
        setLoading(true);
        const [dashRes, teamRes, leadsRes, commsRes] = await Promise.all([
          get<any>('/dashboard'),
          get<{ profiles: SalesProfile[] }>('/team'),
          get<{ leads: SalesLead[] }>('/leads?limit=100'),
          get<{ commissions: SalesCommission[] }>('/commissions?status=under_review'),
        ]);

        if (dashRes.success) setStats(dashRes.data);
        if (teamRes.success) setTeamProfiles(teamRes.data?.profiles || []);
        if (leadsRes.success) setLeads(leadsRes.data?.leads || []);
        if (commsRes.success) setUnderReviewCommissions(commsRes.data?.commissions || []);
      } catch (err: any) {
        console.error('Failed to load manager dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchManagerData();
  }, []);

  // Compute status counts for horizontal funnel chart
  const pipelineChartData = useMemo(() => {
    const counts = stats?.leadStatusCounts || {};

    const rawStages = [
      { key: 'submitted', label: 'Submitted', defaultVal: 0 },
      { key: 'verification_pending', label: 'Pending Verification', defaultVal: 0 },
      { key: 'accepted', label: 'Accepted', defaultVal: 0 },
      { key: 'patient_contacted', label: 'Patient Contacted', defaultVal: 0 },
      { key: 'appointment_scheduled', label: 'Scheduled', defaultVal: 0 },
      { key: 'service_completed', label: 'Service Completed', defaultVal: 0 },
      { key: 'commission_review', label: 'Commission Review', defaultVal: 0 },
      { key: 'approved', label: 'Approved', defaultVal: 0 },
      { key: 'paid', label: 'Paid', defaultVal: 0 },
    ];

    return rawStages.map((st) => ({
      name: st.label,
      count: counts[st.key] || leads.filter((l) => l.status === st.key).length || 0,
    }));
  }, [stats, leads]);

  // Compute performance metrics for each team member
  const teamPerformance = useMemo<TeamMemberPerformance[]>(() => {
    return teamProfiles.map((member) => {
      const memberLeads = leads.filter((l) => {
        const partnerId = typeof l.partnerId === 'object' ? (l.partnerId as any)?._id : l.partnerId;
        const coordId = typeof l.coordinatorId === 'object' ? (l.coordinatorId as any)?._id : l.coordinatorId;
        return String(partnerId) === String(member._id) || String(coordId) === String(member._id);
      });

      const total = memberLeads.length;
      const completed = memberLeads.filter((l) =>
        ['service_completed', 'commission_review', 'approved', 'paid'].includes(l.status)
      ).length;

      const conversion = total > 0 ? Math.round((completed / total) * 100) : 0;

      // Approximate earnings (each completed lead ~ ₹1,000 base)
      const earnings = completed * 1000;

      return {
        profileId: member._id,
        name: member.fullName,
        role: member.role,
        territory: member.territory || 'Unassigned',
        totalLeads: total,
        completed,
        conversionRate: conversion,
        earnings,
      };
    });
  }, [teamProfiles, leads]);

  // Sort team performance table
  const sortedTeam = useMemo(() => {
    return [...teamPerformance].sort((a, b) => {
      let valA: any = a[sortField];
      let valB: any = b[sortField];

      if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = valB.toLowerCase();
      }

      if (valA < valB) return sortAsc ? -1 : 1;
      if (valA > valB) return sortAsc ? 1 : -1;
      return 0;
    });
  }, [teamPerformance, sortField, sortAsc]);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc((prev) => !prev);
    } else {
      setSortField(field);
      setSortAsc(false);
    }
  };

  const renderSortIndicator = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="w-3 h-3 text-slate-300 ml-1 inline" />;
    }
    return sortAsc ? (
      <ArrowUp className="w-3 h-3 text-[#0D5C53] ml-1 inline" />
    ) : (
      <ArrowDown className="w-3 h-3 text-[#0D5C53] ml-1 inline" />
    );
  };

  // Quick sign-off on a pending commission
  const handleApproveCommission = async (commId: string) => {
    try {
      const res = await patch<any>(`/commissions/${commId}`, {
        status: 'approved',
        note: 'Approved by Sales Manager sign-off',
      });
      if (res.success) {
        toast.success('Commission sign-off approved!');
        setUnderReviewCommissions((prev) => prev.filter((c) => c._id !== commId));
      }
    } catch (err: any) {
      toast.error('Failed to sign off commission');
    }
  };

  // Teal shades for funnel bars
  const TEAL_SHADES = [
    '#1A7A6F',
    '#166D63',
    '#126057',
    '#0F544C',
    '#0D5C53',
    '#0B4F47',
    '#08423B',
    '#063630',
    '#042924',
  ];

  return (
    <DashboardLayout pageTitle="Sales Manager Overview">
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
            Territory Performance & Oversight
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Regional funnel velocity, team rankings, and manager sign-off queue.
          </p>
        </div>

        {/* PIPELINE OVERVIEW (Top Section: Horizontal Funnel / Bar Chart) */}
        <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Pipeline Funnel Velocity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Horizontal distribution of referrals through clinical intake to payment.
              </p>
            </div>
            <span className="text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] px-2.5 py-1 rounded-full">
              {stats?.totalLeads || leads.length} Total Leads
            </span>
          </div>

          <div className="h-72 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                layout="vertical"
                data={pipelineChartData}
                margin={{ top: 10, right: 35, left: 20, bottom: 5 }}
              >
                {/* Clean minimal chart with no grid lines */}
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={150}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 11, fill: '#475569', fontWeight: 500 }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(13, 92, 83, 0.05)' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      const data = payload[0].payload;
                      return (
                        <div className="p-2.5 bg-slate-900 text-white rounded-xl text-xs shadow-lg space-y-1">
                          <div className="font-semibold text-slate-200">{data.name}</div>
                          <div className="text-emerald-400 font-bold font-mono">
                            {data.count} referrals
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {pipelineChartData.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={TEAL_SHADES[index % TEAL_SHADES.length]}
                    />
                  ))}
                  <LabelList
                    dataKey="count"
                    position="right"
                    style={{ fill: '#0D5C53', fontWeight: 700, fontSize: 11 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* TEAM PERFORMANCE TABLE */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Team Performance Leaderboard
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Field partners and territory coordinators reporting under your management.
              </p>
            </div>
            <span className="text-xs text-slate-400">
              {teamPerformance.length} Team Members
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider select-none">
                <tr>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800"
                    onClick={() => handleSort('name')}
                  >
                    Name {renderSortIndicator('name')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800"
                    onClick={() => handleSort('role')}
                  >
                    Role {renderSortIndicator('role')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800"
                    onClick={() => handleSort('territory')}
                  >
                    Territory {renderSortIndicator('territory')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800 text-right"
                    onClick={() => handleSort('totalLeads')}
                  >
                    Total Leads {renderSortIndicator('totalLeads')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800 text-right"
                    onClick={() => handleSort('completed')}
                  >
                    Completed {renderSortIndicator('completed')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800 text-right"
                    onClick={() => handleSort('conversionRate')}
                  >
                    Conversion % {renderSortIndicator('conversionRate')}
                  </th>
                  <th
                    className="px-6 py-3.5 cursor-pointer hover:text-slate-800 text-right"
                    onClick={() => handleSort('earnings')}
                  >
                    Earnings {renderSortIndicator('earnings')}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-28 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-100 rounded-full w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-4 bg-slate-200 rounded w-12 ml-auto animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-4 bg-slate-200 rounded w-12 ml-auto animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-4 bg-slate-200 rounded w-14 ml-auto animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-4 bg-slate-200 rounded w-16 ml-auto animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : sortedTeam.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400">
                      No team members assigned under this territory.
                    </td>
                  </tr>
                ) : (
                  sortedTeam.map((member) => (
                    <tr key={member.profileId} className="hover:bg-slate-50/70 transition-colors">
                      <td className="px-6 py-4 font-semibold text-xs text-slate-900">
                        {member.name}
                      </td>
                      <td className="px-6 py-4">
                        <Badge
                          variant={
                            member.role === 'sales_coordinator'
                              ? 'primary'
                              : member.role === 'sales_partner'
                              ? 'success'
                              : 'neutral'
                          }
                        >
                          {getRoleLabel(member.role)}
                        </Badge>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {member.territory}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-slate-800 text-right">
                        {member.totalLeads}
                      </td>
                      <td className="px-6 py-4 text-xs font-semibold text-emerald-700 text-right">
                        {member.completed}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <span
                          className={cn(
                            'text-xs font-bold px-2 py-0.5 rounded-md inline-block font-heading',
                            member.conversionRate >= 50
                              ? 'bg-emerald-50 text-emerald-700'
                              : member.conversionRate >= 25
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-600'
                          )}
                        >
                          {member.conversionRate}%
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs font-bold text-slate-900 font-heading text-right">
                        {formatCurrency(member.earnings)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* PENDING APPROVALS SECTION */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0D5C53]" />
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Pending Manager Sign-off
              </h2>
            </div>
            <span className="text-xs text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full font-semibold border border-amber-200">
              {underReviewCommissions.length} Under Review
            </span>
          </div>

          {underReviewCommissions.length === 0 ? (
            <div className="p-8 text-center text-slate-400">
              <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-2" />
              <p className="text-xs">
                No commission reviews currently awaiting manager sign-off.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {underReviewCommissions.map((comm) => {
                const lead = typeof comm.leadId === 'object' ? (comm.leadId as any) : null;
                const leadIdStr = lead?.leadId || 'KM-LEAD';
                const partner = typeof comm.partnerId === 'object' ? (comm.partnerId as any) : null;

                return (
                  <div
                    key={comm._id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-[#0D5C53] bg-[#E6F4F1] px-2 py-0.5 rounded">
                          {leadIdStr}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {comm.serviceCategory || lead?.serviceCategory || 'Clinical Consultation'}
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">
                        Referred by <span className="font-medium text-slate-700">{partner?.fullName || 'Sales Partner'}</span>
                        {lead?.patientName && ` • Patient: ${lead.patientName}`}
                      </div>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <span className="text-[11px] text-slate-400 block">Commission Amount</span>
                        <span className="text-sm font-bold text-slate-900 font-heading">
                          {formatCurrency(comm.finalAmount || comm.calculatedAmount)}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        onClick={() => handleApproveCommission(comm._id)}
                        className="bg-[#0D5C53] hover:bg-[#063B35] text-xs h-8"
                      >
                        Sign Off
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;

