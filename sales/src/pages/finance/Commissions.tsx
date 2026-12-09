import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  BadgeDollarSign,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  ChevronDown,
  ChevronRight,
  Info,
  Calendar,
  IndianRupee,
  User,
  ArrowRight,
  FileText,
  RotateCcw,
} from 'lucide-react';
import { get, patch } from '../../lib/api';
import { SalesCommission, SalesProfile, CommissionAdjustment } from '../../types/sales';
import { formatCurrency, formatDate, cn } from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { toast } from '../../components/ui/Toast';

export const Commissions: React.FC = () => {
  const [commissions, setCommissions] = useState<SalesCommission[]>([]);
  const [total, setTotal] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [partnerFilter, setPartnerFilter] = useState<string>('');
  const [categoryFilter, setCategoryFilter] = useState<string>('');
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  // Expandable adjustments tracking
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());

  // Review Modal State
  const [activeCommission, setActiveCommission] = useState<SalesCommission | null>(null);
  const [finalAmountInput, setFinalAmountInput] = useState<string>('');
  const [reviewNote, setReviewNote] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchCommissions = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', String(page));
      params.set('limit', '20');
      if (statusFilter) params.set('status', statusFilter);

      const res = await get<{
        commissions: SalesCommission[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/commissions?${params.toString()}`);

      if (res.success && res.data) {
        setCommissions(res.data.commissions || []);
        setTotal(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: any) {
      toast.error('Failed to load commissions');
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchCommissions();
  }, [fetchCommissions]);

  // Client-side filter for partner, category, date range
  const filteredCommissions = useMemo(() => {
    return commissions.filter((c) => {
      const lead = typeof c.leadId === 'object' ? (c.leadId as any) : null;
      const partner = typeof c.partnerId === 'object' ? (c.partnerId as any) : null;
      const partnerName = (partner?.fullName || '').toLowerCase();
      const category = (c.serviceCategory || lead?.serviceCategory || '').toLowerCase();

      if (partnerFilter.trim() && !partnerName.includes(partnerFilter.toLowerCase().trim())) {
        return false;
      }

      if (categoryFilter && !category.includes(categoryFilter.toLowerCase())) {
        return false;
      }

      if (fromDate) {
        const itemDate = new Date(c.createdAt || '');
        if (itemDate < new Date(fromDate)) return false;
      }

      if (toDate) {
        const itemDate = new Date(c.createdAt || '');
        if (itemDate > new Date(toDate + 'T23:59:59')) return false;
      }

      return true;
    });
  }, [commissions, partnerFilter, categoryFilter, fromDate, toDate]);

  const toggleRowExpand = (id: string) => {
    setExpandedRows((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const openReviewModal = (c: SalesCommission) => {
    setActiveCommission(c);
    setFinalAmountInput(String(c.finalAmount || c.calculatedAmount || ''));
    setReviewNote('');
  };

  const closeReviewModal = () => {
    setActiveCommission(null);
    setFinalAmountInput('');
    setReviewNote('');
  };

  const handleUpdateCommission = async (targetStatus: 'approved' | 'under_review') => {
    if (!activeCommission) return;

    const parsedFinal = parseFloat(finalAmountInput);
    if (isNaN(parsedFinal) || parsedFinal < 0) {
      toast.error('Please enter a valid final amount');
      return;
    }

    try {
      setSubmitting(true);
      const res = await patch<any>(`/commissions/${activeCommission._id}`, {
        status: targetStatus,
        finalAmount: parsedFinal,
        note: reviewNote.trim() || undefined,
      });

      if (res.success) {
        toast.success(
          targetStatus === 'approved'
            ? 'Commission successfully approved!'
            : 'Commission sent back for verification review.'
        );
        closeReviewModal();
        fetchCommissions();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update commission');
    } finally {
      setSubmitting(false);
    }
  };

  const clearFilters = () => {
    setStatusFilter('');
    setPartnerFilter('');
    setCategoryFilter('');
    setFromDate('');
    setToDate('');
    setPage(1);
  };

  const hasFilters = Boolean(
    statusFilter || partnerFilter || categoryFilter || fromDate || toDate
  );

  return (
    <DashboardLayout pageTitle="Commissions Ledger">
      <div className="space-y-6 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Commission Ledger & Review
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Verify referral service fees, apply rate adjustments, and approve partner payouts.
            </p>
          </div>

          <span className="text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] px-3 py-1.5 rounded-full self-start sm:self-auto">
            {total} Total Records
          </span>
        </div>

        {/* FILTERS BAR */}
        <div className="p-4 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Status Select */}
            <div className="w-auto">
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setPage(1);
                }}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0D5C53] h-9"
              >
                <option value="">All Statuses</option>
                <option value="pending">Pending Approval</option>
                <option value="under_review">Under Review</option>
                <option value="approved">Approved</option>
                <option value="paid">Paid</option>
                <option value="rejected">Rejected</option>
              </select>
            </div>

            {/* Partner Search Input */}
            <div className="relative min-w-[180px] flex-1 sm:flex-initial">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Filter by partner name..."
                value={partnerFilter}
                onChange={(e) => setPartnerFilter(e.target.value)}
                className="w-full pl-8 pr-3 py-2 text-xs text-slate-900 bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0D5C53] h-9"
              />
            </div>

            {/* Service Category Select */}
            <div className="w-auto">
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-[10px] focus:outline-none focus:ring-2 focus:ring-[#0D5C53] h-9"
              >
                <option value="">All Categories</option>
                <option value="Consultation">Consultation</option>
                <option value="Specialist">Specialist</option>
                <option value="Surgery">Surgery</option>
                <option value="Dental">Dental</option>
                <option value="Ophthalmology">Ophthalmology</option>
                <option value="Diagnostics">Diagnostics</option>
                <option value="Physiotherapy">Physiotherapy</option>
              </select>
            </div>

            {/* Date Range */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-[10px] border border-slate-200 h-9 text-xs">
              <span className="text-[11px] text-slate-400">From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400 ml-1">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
            </div>

            {/* Clear filters */}
            {hasFilters && (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 font-medium px-2 py-1 rounded-md transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Clear
              </button>
            )}
          </div>
        </div>

        {/* COMMISSIONS TABLE */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5 w-10"></th>
                  <th className="px-6 py-3.5">Lead ID</th>
                  <th className="px-6 py-3.5">Partner Name</th>
                  <th className="px-6 py-3.5">Service</th>
                  <th className="px-6 py-3.5 text-right">Calculated</th>
                  <th className="px-6 py-3.5 text-right">Final Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Approved On</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 6 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={9} className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-full animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : filteredCommissions.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="p-8 text-center text-slate-400">
                      No commissions match your applied filters.
                    </td>
                  </tr>
                ) : (
                  filteredCommissions.map((c) => {
                    const lead = typeof c.leadId === 'object' ? (c.leadId as any) : null;
                    const leadIdStr = lead?.leadId || (typeof c.leadId === 'string' ? c.leadId : 'KM-LEAD');
                    const partner = typeof c.partnerId === 'object' ? (c.partnerId as any) : null;
                    const hasAdjustments = Boolean(c.adjustments && c.adjustments.length > 0);
                    const isExpanded = expandedRows.has(c._id);
                    const isActionable = c.status === 'pending' || c.status === 'under_review';

                    return (
                      <React.Fragment key={c._id}>
                        <tr className="hover:bg-slate-50/70 transition-colors">
                          {/* Expandable toggle button */}
                          <td className="px-4 py-4 text-center">
                            {hasAdjustments ? (
                              <button
                                type="button"
                                onClick={() => toggleRowExpand(c._id)}
                                title="Toggle adjustment history"
                                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                              >
                                {isExpanded ? (
                                  <ChevronDown className="w-3.5 h-3.5 text-[#0D5C53]" />
                                ) : (
                                  <ChevronRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            ) : (
                              <span className="w-4 h-4 block" />
                            )}
                          </td>

                          {/* Lead ID */}
                          <td className="px-6 py-4 font-mono font-semibold text-xs text-[#0D5C53]">
                            <span className="bg-[#E6F4F1] px-2 py-1 rounded-[6px]">
                              {leadIdStr}
                            </span>
                          </td>

                          {/* Partner Name */}
                          <td className="px-6 py-4">
                            <div className="font-semibold text-slate-900 text-xs">
                              {partner?.fullName || 'Sales Partner'}
                            </div>
                            {partner?.employeeCode && (
                              <div className="text-[11px] text-slate-400 font-mono">
                                {partner.employeeCode}
                              </div>
                            )}
                          </td>

                          {/* Service */}
                          <td className="px-6 py-4 text-xs font-medium text-slate-700">
                            {c.serviceCategory || lead?.serviceCategory || 'Consultation'}
                          </td>

                          {/* Calculated Amount */}
                          <td className="px-6 py-4 text-xs font-semibold text-slate-600 font-heading text-right">
                            {formatCurrency(c.calculatedAmount)}
                          </td>

                          {/* Final Amount */}
                          <td className="px-6 py-4 text-xs font-bold text-slate-900 font-heading text-right">
                            <div className="inline-flex items-center gap-1.5">
                              <span>{formatCurrency(c.finalAmount || c.calculatedAmount)}</span>
                              {hasAdjustments && (
                                <span className="inline-flex items-center text-[10px] text-amber-700 bg-amber-50 px-1 py-0.5 rounded font-mono font-normal">
                                  adj
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Status */}
                          <td className="px-6 py-4">
                            <Badge status={c.status}>{c.status.replace('_', ' ')}</Badge>
                          </td>

                          {/* Approved On */}
                          <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                            {c.approvedAt ? formatDate(c.approvedAt) : '—'}
                          </td>

                          {/* Actions */}
                          <td className="px-6 py-4 text-right">
                            {isActionable ? (
                              <Button
                                size="sm"
                                onClick={() => openReviewModal(c)}
                                className="bg-[#0D5C53] hover:bg-[#063B35] text-xs h-7 px-2.5"
                              >
                                Review
                              </Button>
                            ) : (
                              <span className="text-xs text-slate-400 italic">Settled</span>
                            )}
                          </td>
                        </tr>

                        {/* EXPANDABLE ROW FOR ADJUSTMENT HISTORY */}
                        {isExpanded && hasAdjustments && (
                          <tr className="bg-amber-50/30 border-y border-amber-100">
                            <td colSpan={9} className="px-10 py-3 text-xs">
                              <div className="space-y-1.5">
                                <span className="font-bold text-amber-900 text-[11px] uppercase tracking-wider block">
                                  Adjustment Audit Trail ({c.adjustments?.length} revisions)
                                </span>
                                {c.adjustments?.map((adj, i) => (
                                  <div
                                    key={i}
                                    className="flex items-center justify-between text-[11px] text-slate-700 bg-white/80 p-2 rounded-lg border border-amber-200/60"
                                  >
                                    <div>
                                      <span className="font-semibold text-slate-900">
                                        Reason: {adj.reason || 'Manual revision by finance'}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-4">
                                      <span className="font-bold font-mono">
                                        {adj.amount > 0 ? `+${formatCurrency(adj.amount)}` : `-${formatCurrency(Math.abs(adj.amount))}`}
                                      </span>
                                      <span className="text-slate-400">
                                        {formatDate(adj.adjustedAt)}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {!loading && total > 0 && (
            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing {(page - 1) * 20 + 1}–{Math.min(page * 20, total)} of {total} records
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="h-8 text-xs"
                >
                  Previous
                </Button>
                <span className="font-semibold text-slate-800">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="h-8 text-xs"
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>

        {/* REVIEW MODAL */}
        <Modal
          isOpen={Boolean(activeCommission)}
          onClose={closeReviewModal}
          title="Review Partner Commission"
          description="Adjust final remuneration or approve payout settlement"
          size="md"
        >
          {activeCommission && (
            <div className="space-y-4">
              {/* Lead & Partner Info */}
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5">
                <div className="flex justify-between">
                  <span className="text-slate-500">Partner:</span>
                  <span className="font-bold text-slate-900">
                    {(typeof activeCommission.partnerId === 'object'
                      ? (activeCommission.partnerId as any)?.fullName
                      : 'Sales Partner')}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service Category:</span>
                  <span className="font-semibold text-slate-800">
                    {activeCommission.serviceCategory || 'Consultation'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Calculated Base Amount:</span>
                  <span className="font-mono font-bold text-slate-900">
                    {formatCurrency(activeCommission.calculatedAmount)}
                  </span>
                </div>
              </div>

              {/* Editable Final Amount Input */}
              <Input
                label="Final Approved Amount (₹ INR) *"
                type="number"
                step="any"
                required
                value={finalAmountInput}
                onChange={(e) => setFinalAmountInput(e.target.value)}
                placeholder="Enter final remuneration amount"
              />

              {/* Optional Note */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Audit / Adjustment Note (Optional)
                </label>
                <textarea
                  rows={2}
                  value={reviewNote}
                  onChange={(e) => setReviewNote(e.target.value)}
                  placeholder="e.g. Special surgery incentive applied or verified clinical attendance..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                />
              </div>

              {/* Action Buttons: Approve (teal) | Send Back (ghost) */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={submitting}
                  onClick={() => handleUpdateCommission('under_review')}
                  className="text-xs text-amber-700 hover:bg-amber-50"
                >
                  Send Back for Review
                </Button>

                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={submitting}
                    onClick={closeReviewModal}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    loading={submitting}
                    onClick={() => handleUpdateCommission('approved')}
                    className="bg-[#0D5C53] hover:bg-[#063B35] text-white text-xs"
                  >
                    Approve Commission
                  </Button>
                </div>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Commissions;

