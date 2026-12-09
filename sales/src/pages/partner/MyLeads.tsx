import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import * as RadixSelect from '@radix-ui/react-select';
import {
  Search,
  Filter,
  Plus,
  Calendar,
  Phone,
  MapPin,
  ChevronDown,
  Check,
  RotateCcw,
  Eye,
  FileText,
  ArrowRight,
  Clock,
  Sparkles,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesLead, LeadStatus } from '../../types/sales';
import {
  formatDate,
  maskName,
  getStatusLabel,
  cn,
} from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { toast } from '../../components/ui/Toast';

// Status filter options
const STATUS_OPTIONS: { label: string; value: string }[] = [
  { label: 'All Statuses', value: 'all' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Pending Verification', value: 'verification_pending' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Patient Contacted', value: 'patient_contacted' },
  { label: 'Appointment Scheduled', value: 'appointment_scheduled' },
  { label: 'Service Completed', value: 'service_completed' },
  { label: 'Commission Review', value: 'commission_review' },
  { label: 'Approved', value: 'approved' },
  { label: 'Paid', value: 'paid' },
  { label: 'Rejected', value: 'rejected' },
];

// Service Category options
const SERVICE_OPTIONS: { label: string; value: string }[] = [
  { label: 'All Services', value: 'all' },
  { label: 'General Consultation', value: 'Consultation' },
  { label: 'Specialist Consultation', value: 'Specialist' },
  { label: 'Surgical Procedures', value: 'Surgery' },
  { label: 'Dental Care', value: 'Dental' },
  { label: 'Ophthalmology', value: 'Ophthalmology' },
  { label: 'Diagnostics & Labs', value: 'Diagnostics' },
  { label: 'Physiotherapy & Rehab', value: 'Physiotherapy' },
  { label: 'Home Healthcare', value: 'Home Care' },
];

interface RadixSelectFilterProps {
  value: string;
  onValueChange: (val: string) => void;
  placeholder: string;
  options: { label: string; value: string }[];
  className?: string;
}

const RadixSelectFilter: React.FC<RadixSelectFilterProps> = ({
  value,
  onValueChange,
  placeholder,
  options,
  className,
}) => {
  const currentValue = value || 'all';

  return (
    <RadixSelect.Root value={currentValue} onValueChange={onValueChange}>
      <RadixSelect.Trigger
        className={cn(
          'inline-flex items-center justify-between gap-2.5 px-3 py-2 rounded-[10px] text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-[#0D5C53] focus:border-transparent transition-all shadow-xs h-9 min-w-[140px]',
          className
        )}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal>
        <RadixSelect.Content
          className="z-50 min-w-[180px] bg-white rounded-[12px] border border-slate-200 shadow-xl p-1 animate-in fade-in-80 zoom-in-95 duration-150"
          position="popper"
          sideOffset={5}
        >
          <RadixSelect.Viewport className="p-1 space-y-0.5 max-h-64 overflow-y-auto">
            {options.map((opt) => (
              <RadixSelect.Item
                key={opt.value}
                value={opt.value}
                className="relative flex items-center justify-between px-2.5 py-1.5 text-xs font-medium text-slate-700 rounded-[6px] select-none hover:bg-[#E6F4F1] hover:text-[#0D5C53] focus:bg-[#E6F4F1] focus:text-[#0D5C53] focus:outline-none cursor-pointer data-[highlighted]:bg-[#E6F4F1] data-[highlighted]:text-[#0D5C53]"
              >
                <RadixSelect.ItemText>{opt.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator className="text-[#0D5C53]">
                  <Check className="w-3.5 h-3.5" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
};

export const MyLeads: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Read initial filter values from URL params for shareable state
  const searchParam = searchParams.get('search') || '';
  const statusParam = searchParams.get('status') || '';
  const categoryParam = searchParams.get('serviceCategory') || '';
  const fromDateParam = searchParams.get('fromDate') || '';
  const toDateParam = searchParams.get('toDate') || '';
  const pageParam = parseInt(searchParams.get('page') || '1', 10);

  const [searchInput, setSearchInput] = useState<string>(searchParam);
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [totalLeads, setTotalLeads] = useState<number>(0);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Sync internal state when URL params change
  useEffect(() => {
    setSearchInput(searchParam);
  }, [searchParam]);

  // Helper to update search params while preserving or resetting page
  const updateFilters = useCallback(
    (updates: Record<string, string | null>, resetPage = true) => {
      const nextParams = new URLSearchParams(searchParams);

      Object.entries(updates).forEach(([key, val]) => {
        if (!val || val === 'all') {
          nextParams.delete(key);
        } else {
          nextParams.set(key, val);
        }
      });

      if (resetPage) {
        nextParams.set('page', '1');
      }

      setSearchParams(nextParams, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  // Debounced search input handler
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== searchParam) {
        updateFilters({ search: searchInput.trim() || null }, true);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [searchInput, searchParam, updateFilters]);

  // Fetch leads based on current URL query params
  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      query.set('page', String(pageParam || 1));
      query.set('limit', '20');
      if (searchParam) query.set('search', searchParam);
      if (statusParam && statusParam !== 'all') query.set('status', statusParam);
      if (categoryParam && categoryParam !== 'all') query.set('serviceCategory', categoryParam);
      if (fromDateParam) query.set('fromDate', fromDateParam);
      if (toDateParam) query.set('toDate', toDateParam);

      const res = await get<{
        leads: SalesLead[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/leads/my?${query.toString()}`);

      if (res.success && res.data) {
        setLeads(res.data.leads || []);
        setTotalLeads(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: any) {
      toast.error('Failed to load referrals');
    } finally {
      setLoading(false);
    }
  }, [pageParam, searchParam, statusParam, categoryParam, fromDateParam, toDateParam]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const hasActiveFilters = Boolean(
    searchParam ||
      (statusParam && statusParam !== 'all') ||
      (categoryParam && categoryParam !== 'all') ||
      fromDateParam ||
      toDateParam
  );

  const clearAllFilters = () => {
    setSearchInput('');
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const startRecord = (pageParam - 1) * 20 + 1;
  const endRecord = Math.min(pageParam * 20, totalLeads);

  return (
    <DashboardLayout pageTitle="My Referrals">
      <div className="space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              My Referrals
            </h1>
            <p className="text-sm text-slate-500 mt-1">
              Track real-time progress, patient milestones, and clinical status for all your referred leads.
            </p>
          </div>

          <Button
            onClick={() => navigate('/partner/leads/new')}
            className="gap-2 bg-[#0D5C53] hover:bg-[#063B35] self-start sm:self-auto shadow-sm"
          >
            <Plus className="w-4 h-4" />
            + New Referral
          </Button>
        </div>

        {/* STICKY FILTERS BAR */}
        <div className="sticky top-16 z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200/90 shadow-xs p-4 space-y-3 transition-all">
          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Lead ID or patient name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-xs text-slate-900 placeholder-slate-400 border border-slate-200 rounded-[10px] transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53] h-9"
              />
            </div>

            {/* Radix Status Select */}
            <div className="w-auto">
              <RadixSelectFilter
                value={statusParam}
                onValueChange={(val) => updateFilters({ status: val })}
                placeholder="Status: All"
                options={STATUS_OPTIONS}
              />
            </div>

            {/* Radix Category Select */}
            <div className="w-auto">
              <RadixSelectFilter
                value={categoryParam}
                onValueChange={(val) => updateFilters({ serviceCategory: val })}
                placeholder="Service: All"
                options={SERVICE_OPTIONS}
              />
            </div>

            {/* Date Range Inputs */}
            <div className="flex items-center gap-1.5 bg-slate-50 px-2 py-1 rounded-[10px] border border-slate-200 h-9">
              <span className="text-[11px] text-slate-400 font-medium">From:</span>
              <input
                type="date"
                value={fromDateParam}
                onChange={(e) => updateFilters({ fromDate: e.target.value || null })}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
              <span className="text-[11px] text-slate-400 font-medium ml-1">To:</span>
              <input
                type="date"
                value={toDateParam}
                onChange={(e) => updateFilters({ toDate: e.target.value || null })}
                className="bg-transparent text-xs text-slate-700 focus:outline-none"
              />
            </div>

            {/* Clear all filters */}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-red-600 font-medium px-2 py-1 rounded-md transition-colors"
              >
                <RotateCcw className="w-3 h-3" />
                Clear filters
              </button>
            )}
          </div>
        </div>

        {/* LEADS TABLE CARD */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Lead ID</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Service</th>
                  <th className="px-6 py-3.5">Urgency</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Submitted Date</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  // 10 Skeleton rows with shimmer animation
                  Array.from({ length: 10 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1.5">
                          <div className="h-3.5 bg-slate-200 rounded w-28 animate-shimmer" />
                          <div className="h-3 bg-slate-100 rounded w-20 animate-shimmer" />
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-3.5 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-100 rounded-full w-16 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-100 rounded-full w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-3.5 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-7 bg-slate-100 rounded w-14 ml-auto animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : leads.length === 0 ? (
                  // Empty State
                  <tr>
                    <td colSpan={7} className="p-12 text-center">
                      <div className="flex flex-col items-center justify-center max-w-sm mx-auto space-y-3">
                        <div className="w-16 h-16 rounded-2xl bg-[#E6F4F1] flex items-center justify-center text-[#0D5C53] mb-1">
                          <FileText className="w-8 h-8" />
                        </div>
                        <h3 className="font-bold text-slate-900 text-base font-heading">
                          No referrals yet
                        </h3>
                        <p className="text-xs text-slate-500 leading-relaxed">
                          {hasActiveFilters
                            ? 'No referrals match your applied filters. Try clearing them to see all leads.'
                            : 'Start by generating your first patient lead to earn milestone commissions.'}
                        </p>
                        {hasActiveFilters ? (
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={clearAllFilters}
                            className="mt-2"
                          >
                            Reset All Filters
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            onClick={() => navigate('/partner/leads/new')}
                            className="bg-[#0D5C53] hover:bg-[#063B35] mt-2 gap-1.5"
                          >
                            <Plus className="w-4 h-4" />
                            + New Referral
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  // Actual Leads rows
                  leads.map((lead) => {
                    const detailUrl = `/partner/leads/${lead.leadId || lead._id}`;

                    return (
                      <tr
                        key={lead._id}
                        onClick={() => navigate(detailUrl)}
                        className="hover:bg-slate-50/70 transition-colors cursor-pointer group select-none"
                      >
                        {/* Lead ID */}
                        <td className="px-6 py-4 font-mono font-semibold text-xs text-[#0D5C53]">
                          <span className="bg-[#E6F4F1] px-2 py-1 rounded-[6px] border border-[#0D5C53]/20 group-hover:border-[#0D5C53]/50 transition-colors">
                            {lead.leadId}
                          </span>
                        </td>

                        {/* Patient (masked name + city) */}
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900 text-sm group-hover:text-[#0D5C53] transition-colors">
                            {maskName(lead.patientName)}
                          </div>
                          <div className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                            {lead.patientCity ? (
                              <>
                                <MapPin className="w-3 h-3 text-slate-400 shrink-0" />
                                <span>{lead.patientCity}</span>
                              </>
                            ) : (
                              <span className="text-slate-400 italic">Location unlisted</span>
                            )}
                          </div>
                        </td>

                        {/* Service Category */}
                        <td className="px-6 py-4 text-xs font-medium text-slate-700">
                          {lead.serviceCategory}
                        </td>

                        {/* Urgency Badge */}
                        <td className="px-6 py-4">
                          {lead.urgency === 'urgent' ? (
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                              <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                              Urgent
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-600">
                              Normal
                            </span>
                          )}
                        </td>

                        {/* Status Badge */}
                        <td className="px-6 py-4">
                          <Badge status={lead.status}>
                            {getStatusLabel(lead.status)}
                          </Badge>
                        </td>

                        {/* Submitted Date */}
                        <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatDate(lead.createdAt)}
                        </td>

                        {/* Actions */}
                        <td
                          className="px-6 py-4 text-right"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Link
                            to={detailUrl}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] hover:bg-[#d5ece6] transition-colors"
                          >
                            <span>View</span>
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
          {!loading && totalLeads > 0 && (
            <div className="p-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
              <div>
                Showing <span className="font-semibold text-slate-800">{startRecord}–{endRecord}</span> of{' '}
                <span className="font-semibold text-slate-800">{totalLeads}</span> leads
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={pageParam <= 1}
                  onClick={() => updateFilters({ page: String(pageParam - 1) }, false)}
                  className="h-8 px-2.5 text-xs text-slate-700"
                >
                  Previous
                </Button>

                {/* Page number buttons */}
                {Array.from({ length: Math.min(5, totalPages) }).map((_, idx) => {
                  let pageNum = idx + 1;
                  if (totalPages > 5 && pageParam > 3) {
                    pageNum = pageParam - 2 + idx;
                    if (pageNum > totalPages) pageNum = totalPages - 4 + idx;
                  }

                  const isActive = pageNum === pageParam;

                  return (
                    <button
                      key={pageNum}
                      type="button"
                      onClick={() => updateFilters({ page: String(pageNum) }, false)}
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
                  disabled={pageParam >= totalPages}
                  onClick={() => updateFilters({ page: String(pageParam + 1) }, false)}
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

export default MyLeads;
