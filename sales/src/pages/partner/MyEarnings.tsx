import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import * as Tooltip from '@radix-ui/react-tooltip';
import {
  Wallet,
  IndianRupee,
  CheckCircle2,
  Clock,
  Download,
  AlertCircle,
  FileText,
  Calendar,
  ArrowRight,
  ShieldCheck,
  Info,
  Layers,
  Banknote,
  RotateCcw,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesCommission } from '../../types/sales';
import { formatCurrency, formatDate, cn } from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

type StatusFilterType = '' | 'pending' | 'approved' | 'paid';

export const MyEarnings: React.FC = () => {
  const [commissions, setCommissions] = useState<SalesCommission[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);
  const [statusFilter, setStatusFilter] = useState<StatusFilterType>('');

  // Summary object from backend or calculated
  const [summary, setSummary] = useState({
    pending: 0,
    under_review: 0,
    approved: 0,
    paid: 0,
  });

  const fetchEarnings = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '15');
      if (statusFilter) params.set('status', statusFilter);

      const res = await get<{
        commissions: SalesCommission[];
        total: number;
        page: number;
        totalPages: number;
        summary?: {
          pending: number;
          under_review: number;
          approved: number;
          paid: number;
        };
      }>(`/earnings/my?${params.toString()}`);

      if (res.success && res.data) {
        setCommissions(res.data.commissions || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);

        if (res.data.summary) {
          setSummary(res.data.summary);
        } else {
          // Fallback calculation from items
          let p = 0;
          let u = 0;
          let a = 0;
          let pd = 0;
          (res.data.commissions || []).forEach((c) => {
            const amt = c.finalAmount || c.calculatedAmount || 0;
            if (c.status === 'paid') pd += amt;
            else if (c.status === 'approved') a += amt;
            else if (c.status === 'under_review') u += amt;
            else p += amt;
          });
          setSummary({ pending: p, under_review: u, approved: a, paid: pd });
        }
      }
    } catch (err: any) {
      toast.error('Failed to load earnings records');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchEarnings();
  }, [fetchEarnings]);

  // Client-side statement CSV generator
  const handleDownloadStatement = () => {
    if (commissions.length === 0) {
      toast.error('No earnings data to download for the current filter');
      return;
    }

    const currentMonth = new Date().toLocaleString('en-US', { month: 'long' });
    const currentYear = new Date().getFullYear();
    const filename = `KnockMedic-Earnings-${currentMonth}.csv`;

    const headers = [
      'Commission ID',
      'Lead ID',
      'Service Category',
      'Calculated Amount (INR)',
      'Final Amount (INR)',
      'Status',
      'Adjustments Count',
      'Approved Date',
      'Record Created Date',
    ];

    const rows = commissions.map((c) => {
      const lead = typeof c.leadId === 'object' ? (c.leadId as any) : null;
      const leadIdStr = lead?.leadId || (typeof c.leadId === 'string' ? c.leadId : 'N/A');
      const category = c.serviceCategory || lead?.serviceCategory || 'Healthcare Service';

      return [
        c._id,
        leadIdStr,
        `"${category}"`,
        c.calculatedAmount,
        c.finalAmount || c.calculatedAmount,
        c.status,
        (c.adjustments || []).length,
        c.approvedAt ? new Date(c.approvedAt).toLocaleDateString('en-IN') : 'N/A',
        c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-IN') : 'N/A',
      ];
    });

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    toast.success(`Statement downloaded as ${filename}`);
  };

  const getEmptyStateMessage = () => {
    switch (statusFilter) {
      case 'pending':
        return {
          title: 'No pending earnings',
          desc: 'Potential referral commissions appear here as soon as patient appointments are logged.',
        };
      case 'approved':
        return {
          title: 'No approved earnings queued',
          desc: 'Verified patient services will appear here once care coordinators confirm procedure completion.',
        };
      case 'paid':
        return {
          title: 'No paid disbursements yet',
          desc: 'Disbursed commissions with bank UTR settlements will populate here.',
        };
      default:
        return {
          title: 'No earnings records found',
          desc: 'Start referring patients to generate milestone commissions across clinical departments.',
        };
    }
  };

  const emptyMsg = getEmptyStateMessage();

  return (
    <DashboardLayout pageTitle="My Earnings">
      <div className="space-y-6">
        {/* Page Title */}
        <div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
            My Earnings & Settlements
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Real-time ledger of referral remuneration, verification statuses, and payout cycles.
          </p>
        </div>

        {/* SUMMARY CARDS ROW (4 cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Potential Earnings (amber) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Potential Earnings
              </span>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-600 font-heading">
                {formatCurrency(summary.pending)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Pending clinical delivery</div>
            </div>
          </div>

          {/* 2. Pending Verification (orange) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-orange-700">
                Pending Verification
              </span>
              <div className="w-8 h-8 rounded-full bg-orange-50 text-orange-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-orange-600 font-heading">
                {formatCurrency(summary.under_review)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Under coordinator audit</div>
            </div>
          </div>

          {/* 3. Approved for Payment (blue) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Approved for Payment
              </span>
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <Banknote className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600 font-heading">
                {formatCurrency(summary.approved)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Queued for next payout batch</div>
            </div>
          </div>

          {/* 4. Total Paid (emerald) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Total Paid
              </span>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-600 font-heading">
                {formatCurrency(summary.paid)}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Disbursed to bank account</div>
            </div>
          </div>
        </div>

        {/* COMMISSION LEDGER CARD */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Card Header & Controls */}
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="font-bold text-slate-900 text-base font-heading">
                Commission Ledger
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Breakdown of referral incentives, adjustments, and disbursement states.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Status Filter Buttons */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-[10px] text-xs">
                {(
                  [
                    { label: 'All', value: '' },
                    { label: 'Pending', value: 'pending' },
                    { label: 'Approved', value: 'approved' },
                    { label: 'Paid', value: 'paid' },
                  ] as { label: string; value: StatusFilterType }[]
                ).map((tab) => {
                  const isActive = statusFilter === tab.value;
                  return (
                    <button
                      key={tab.value}
                      type="button"
                      onClick={() => {
                        setStatusFilter(tab.value);
                        setPage(1);
                      }}
                      className={cn(
                        'px-3 py-1.5 rounded-[8px] font-medium transition-all',
                        isActive
                          ? 'bg-white text-slate-900 shadow-xs font-semibold'
                          : 'text-slate-600 hover:text-slate-900'
                      )}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              {/* DOWNLOAD STATEMENT BUTTON */}
              <Button
                variant="outline"
                size="sm"
                onClick={handleDownloadStatement}
                className="gap-1.5 text-xs text-slate-700 hover:text-[#0D5C53]"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download Statement</span>
              </Button>
            </div>
          </div>

          {/* Ledger Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Lead ID</th>
                  <th className="px-6 py-3.5">Service Category</th>
                  <th className="px-6 py-3.5">Calculated Amount</th>
                  <th className="px-6 py-3.5">Final Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Approved On</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  // Skeleton rows
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-32 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-100 rounded-full w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-7 bg-slate-100 rounded w-16 ml-auto animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : commissions.length === 0 ? (
                  // Empty state per filter
                  <tr>
                    <td colSpan={7} className="p-12 text-center">
                      <div className="flex flex-col items-center justify-center max-w-sm mx-auto space-y-2.5">
                        <div className="w-14 h-14 rounded-2xl bg-[#E6F4F1] flex items-center justify-center text-[#0D5C53] mb-1">
                          <IndianRupee className="w-7 h-7" />
                        </div>
                        <h4 className="font-bold text-slate-900 text-sm font-heading">
                          {emptyMsg.title}
                        </h4>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {emptyMsg.desc}
                        </p>
                        {statusFilter && (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => {
                              setStatusFilter('');
                              setPage(1);
                            }}
                            className="mt-1"
                          >
                            View All Commissions
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  commissions.map((c) => {
                    const lead = typeof c.leadId === 'object' ? (c.leadId as any) : null;
                    const leadIdStr = lead?.leadId || (typeof c.leadId === 'string' ? c.leadId : 'KM-REF');
                    const hasAdjustments = Boolean(c.adjustments && c.adjustments.length > 0);
                    const detailUrl = `/partner/leads/${leadIdStr}`;

                    return (
                      <tr key={c._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Lead ID */}
                        <td className="px-6 py-4 font-mono font-semibold text-xs text-[#0D5C53]">
                          <Link
                            to={detailUrl}
                            className="bg-[#E6F4F1] px-2 py-1 rounded-[6px] hover:underline"
                          >
                            {leadIdStr}
                          </Link>
                        </td>

                        {/* Service Category */}
                        <td className="px-6 py-4 text-xs font-medium text-slate-800">
                          {c.serviceCategory || lead?.serviceCategory || 'Healthcare Service'}
                        </td>

                        {/* Calculated Amount */}
                        <td className="px-6 py-4 text-xs font-semibold text-slate-600 font-heading">
                          {formatCurrency(c.calculatedAmount)}
                        </td>

                        {/* Final Amount with Adjustments Tooltip */}
                        <td className="px-6 py-4">
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs font-bold text-slate-900 font-heading">
                              {formatCurrency(c.finalAmount || c.calculatedAmount)}
                            </span>

                            {/* ADJUSTMENTS TOOLTIP */}
                            {hasAdjustments && (
                              <Tooltip.Provider delayDuration={150}>
                                <Tooltip.Root>
                                  <Tooltip.Trigger asChild>
                                    <button
                                      type="button"
                                      aria-label="Commission adjustment details"
                                      className="text-amber-600 hover:text-amber-700 p-0.5 rounded focus:outline-none"
                                    >
                                      <Info className="w-3.5 h-3.5" />
                                    </button>
                                  </Tooltip.Trigger>
                                  <Tooltip.Portal>
                                    <Tooltip.Content
                                      className="z-50 bg-slate-900 text-white rounded-lg p-2.5 text-xs max-w-xs shadow-xl animate-in fade-in-50"
                                      sideOffset={5}
                                    >
                                      <div className="font-semibold text-[11px] text-amber-300 mb-1 flex items-center gap-1">
                                        <Info className="w-3 h-3" />
                                        <span>Adjustment Details</span>
                                      </div>
                                      <div className="space-y-1">
                                        {c.adjustments?.map((adj, i) => (
                                          <div key={i} className="text-[11px] text-slate-200">
                                            <span className="font-medium text-slate-100">
                                              {adj.reason || 'Commission revision'}:
                                            </span>{' '}
                                            <span>
                                              {adj.amount > 0 ? `+${formatCurrency(adj.amount)}` : `-${formatCurrency(Math.abs(adj.amount))}`}
                                            </span>
                                          </div>
                                        ))}
                                      </div>
                                      <Tooltip.Arrow className="fill-slate-900" />
                                    </Tooltip.Content>
                                  </Tooltip.Portal>
                                </Tooltip.Root>
                              </Tooltip.Provider>
                            )}
                          </div>
                        </td>

                        {/* Status badge */}
                        <td className="px-6 py-4">
                          <Badge status={c.status}>
                            {c.status.replace('_', ' ')}
                          </Badge>
                        </td>

                        {/* Approved On */}
                        <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {c.approvedAt ? formatDate(c.approvedAt) : '—'}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          <Link
                            to={detailUrl}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold text-[#0D5C53] hover:bg-[#E6F4F1] transition-colors"
                          >
                            <span>View Lead</span>
                            <ArrowRight className="w-3 h-3" />
                          </Link>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* PAGINATION BAR */}
          {!loading && total > 0 && (
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing <span className="font-semibold text-slate-800">{(page - 1) * 15 + 1}–{Math.min(page * 15, total)}</span> of{' '}
                <span className="font-semibold text-slate-800">{total}</span> commission records
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 px-2.5 text-xs text-slate-700"
                >
                  Previous
                </Button>

                {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
                  let pageNum = idx + 1;
                  if (totalPages > 5 && page > 3) {
                    pageNum = page - 2 + idx;
                    if (pageNum > totalPages) pageNum = totalPages - 4 + idx;
                  }

                  const isActive = pageNum === page;

                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => setPage(pageNum)}
                      className={cn(
                        'w-8 h-8 rounded-[8px] text-xs font-semibold transition-all',
                        isActive
                          ? 'bg-[#0D5C53] text-white shadow-xs'
                          : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}

                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 px-2.5 text-xs text-slate-700"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
};

export default MyEarnings;
