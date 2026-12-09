import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  FileText,
  Activity,
  CalendarCheck,
  CheckCircle,
  TrendingUp,
  IndianRupee,
  Wallet,
  Plus,
  ArrowRight,
  Download,
  Users,
  Coins,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { get } from '../../lib/api';
import { formatCurrency, formatDate, maskName } from '../../lib/utils';
import { SalesLead } from '../../types/sales';
import { StatCard } from '../../components/ui/StatCard';
import { Card } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Table, Column } from '../../components/ui/Table';
import { toast } from '../../components/ui/Toast';

export const Dashboard: React.FC = () => {
  const { profile, user } = useAuth();
  const navigate = useNavigate();

  const [stats, setStats] = useState<any>(null);
  const [recentLeads, setRecentLeads] = useState<SalesLead[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(true);
  const [isLoadingLeads, setIsLoadingLeads] = useState(true);

  const fullName = profile?.fullName || user?.name || 'Partner';
  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  useEffect(() => {
    let isMounted = true;

    const fetchDashboardStats = async () => {
      try {
        const res = await get<any>('/dashboard');
        if (isMounted && res.success && res.data) {
          setStats(res.data);
        }
      } catch (err) {
        console.error('Failed to fetch partner dashboard stats:', err);
      } finally {
        if (isMounted) setIsLoadingStats(false);
      }
    };

    const fetchRecentLeads = async () => {
      try {
        const res = await get<{ leads: SalesLead[] }>('/leads/my?page=1&limit=5');
        if (isMounted && res.success && res.data) {
          setRecentLeads(res.data.leads || []);
        }
      } catch (err) {
        console.error('Failed to fetch recent leads:', err);
      } finally {
        if (isMounted) setIsLoadingLeads(false);
      }
    };

    fetchDashboardStats();
    fetchRecentLeads();

    return () => {
      isMounted = false;
    };
  }, []);

  // Compute stats metrics
  const leadCounts = stats?.leads || {};
  const commCounts = stats?.commissions || {};

  const totalLeads: number = Object.values(leadCounts).reduce(
    (acc: number, val: any) => acc + (Number(val) || 0),
    0
  );

  const activeLeads: number =
    (leadCounts.submitted || 0) +
    (leadCounts.verification_pending || 0) +
    (leadCounts.accepted || 0) +
    (leadCounts.patient_contacted || 0) +
    (leadCounts.appointment_scheduled || 0);

  const appointments: number = leadCounts.appointment_scheduled || 0;

  const completed: number =
    (leadCounts.service_completed || 0) +
    (leadCounts.commission_review || 0) +
    (leadCounts.approved || 0) +
    (leadCounts.paid || 0);

  const conversionRate =
    totalLeads > 0 ? Math.round((completed / totalLeads) * 100) : 0;

  const pendingEarnings: number =
    (commCounts.pending || 0) + (commCounts.under_review || 0);
  const approvedEarnings: number = commCounts.approved || 0;
  const paidEarnings: number = commCounts.paid || 0;

  // Table columns definition
  const columns: Column<SalesLead>[] = [
    {
      key: 'leadId',
      header: 'Lead ID',
      className: 'font-mono text-xs font-semibold text-slate-900',
    },
    {
      key: 'patientName',
      header: 'Patient Name',
      render: (lead) => (
        <span className="font-semibold text-slate-900">
          {maskName(lead.patientName)}
        </span>
      ),
    },
    {
      key: 'serviceCategory',
      header: 'Service',
      render: (lead) => (
        <span className="text-slate-700 font-medium">
          {lead.serviceCategory}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (lead) => <Badge status={lead.status} />,
    },
    {
      key: 'createdAt',
      header: 'Submitted Date',
      className: 'text-xs text-slate-500 whitespace-nowrap',
      render: (lead) => formatDate(lead.createdAt),
    },
  ];

  const handleDownloadStatement = () => {
    toast.success('Your statement request has been queued. Download will begin shortly.');
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 pb-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-heading">
            Welcome back, {fullName}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1 font-normal">
            {todayFormatted} • Healthcare Referral Partner Portal
          </p>
        </div>

        <Button
          onClick={() => navigate('/partner/leads/new')}
          leftIcon={<Plus className="w-4 h-4" />}
          className="shadow-md"
        >
          Generate New Lead
        </Button>
      </div>

      {/* STAT CARDS ROW (6/7 cards: 3 per row on desktop, 2 on tablet, 1 on mobile) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <StatCard
          icon={FileText}
          label="Total Leads"
          value={totalLeads}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={Activity}
          label="Active Leads"
          value={activeLeads}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={CalendarCheck}
          label="Appointments"
          value={appointments}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={CheckCircle}
          label="Completed"
          value={completed}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={TrendingUp}
          label="Conversion Rate"
          value={conversionRate}
          suffix="%"
          trend={{ value: conversionRate, isUp: conversionRate >= 30 }}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={IndianRupee}
          label="Pending Earnings"
          value={formatCurrency(pendingEarnings)}
          isLoading={isLoadingStats}
        />
        <StatCard
          icon={Wallet}
          label="Approved Earnings"
          value={formatCurrency(approvedEarnings)}
          isLoading={isLoadingStats}
        />
      </div>

      {/* 2-Column Section: Recent Leads (Left) + Sidebar Cards (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* RECENT LEADS SECTION (8 columns on desktop) */}
        <div className="lg:col-span-8 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 tracking-tight font-heading">
                Recent Referrals
              </h2>
              <p className="text-xs text-slate-500">
                Latest 5 patient requests submitted by you
              </p>
            </div>
            <Link
              to="/partner/leads"
              className="text-xs font-semibold text-[#0D5C53] hover:text-[#063B35] flex items-center gap-1 group transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>

          <Table
            columns={columns}
            data={recentLeads}
            isLoading={isLoadingLeads}
            emptyTitle="No leads generated yet"
            emptySubtitle="Start creating patient referral leads to earn commission upon service completion."
            emptyActionText="+ Generate First Lead"
            onEmptyAction={() => navigate('/partner/leads/new')}
            onRowClick={(lead) => navigate(`/partner/leads/${lead.leadId || lead._id}`)}
          />
        </div>

        {/* SIDEBAR CARDS (4 columns on desktop) */}
        <div className="lg:col-span-4 space-y-6">
          {/* QUICK ACTIONS CARD */}
          <Card
            title="Quick Actions"
            subtitle="Frequent partner operations"
            className="border-slate-200"
          >
            <div className="space-y-3">
              <Button
                variant="primary"
                onClick={() => navigate('/partner/leads/new')}
                leftIcon={<Plus className="w-4 h-4" />}
                className="w-full justify-center shadow-xs"
              >
                + Generate New Lead
              </Button>

              <div className="pt-2 divide-y divide-slate-100">
                <Link
                  to="/partner/leads"
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D5C53] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>My Leads</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>

                <Link
                  to="/partner/earnings"
                  className="flex items-center justify-between py-2.5 px-3 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D5C53] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Coins className="w-4 h-4 text-slate-400" />
                    <span>My Earnings & Payouts</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </Link>

                <button
                  type="button"
                  onClick={handleDownloadStatement}
                  className="w-full flex items-center justify-between py-2.5 px-3 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-[#0D5C53] transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-slate-400" />
                    <span>Download Statement</span>
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
                </button>
              </div>
            </div>
          </Card>

          {/* EARNINGS PREVIEW CARD */}
          <Card
            title="Earnings Preview"
            subtitle="Commission settlement summary"
            action={
              <Link
                to="/partner/earnings"
                className="text-xs font-semibold text-[#0D5C53] hover:underline"
              >
                Details
              </Link>
            }
          >
            <div className="grid grid-cols-3 gap-2 py-2 text-center border-y border-slate-100 my-2">
              <div className="p-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-amber-600">
                  Pending
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums font-heading">
                  {formatCurrency(pendingEarnings)}
                </div>
              </div>

              <div className="p-2 border-x border-slate-100">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-600">
                  Approved
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums font-heading">
                  {formatCurrency(approvedEarnings)}
                </div>
              </div>

              <div className="p-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0D5C53]">
                  Paid
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-900 mt-1 tabular-nums font-heading">
                  {formatCurrency(paidEarnings)}
                </div>
              </div>
            </div>

            <div className="mt-4 pt-1">
              <Link
                to="/partner/earnings"
                className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-[10px] text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] hover:bg-[#d8ece8] transition-colors"
              >
                <span>View Full Earnings Ledger</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;

