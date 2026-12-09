import React, { useState, useEffect, useCallback } from 'react';
import {
  Search,
  Filter,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  Phone,
  User,
  Building,
  AlertTriangle,
  ArrowRight,
  Eye,
  FileCheck,
  Send,
  CalendarDays,
} from 'lucide-react';
import { get, patch } from '../../lib/api';
import { SalesLead, LeadStatus } from '../../types/sales';
import {
  formatDate,
  formatRelativeTime,
  maskPhone,
  getStatusColor,
  getStatusLabel,
} from '../../lib/utils';
import {
  Button,
  Badge,
  Modal,
  Input,
  Select,
  Table,
  EmptyState,
} from '../../components/ui';
import toast from 'react-hot-toast';

const STATUS_OPTIONS = [
  { label: 'All Statuses', value: '' },
  { label: 'Submitted', value: 'submitted' },
  { label: 'Verification Pending', value: 'verification_pending' },
  { label: 'Accepted', value: 'accepted' },
  { label: 'Patient Contacted', value: 'patient_contacted' },
  { label: 'Appointment Scheduled', value: 'appointment_scheduled' },
  { label: 'Service Completed', value: 'service_completed' },
  { label: 'Commission Review', value: 'commission_review' },
  { label: 'Rejected', value: 'rejected' },
];

export const AllLeads: React.FC = () => {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [totalLeads, setTotalLeads] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [search, setSearch] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');

  // Status Action Modal State
  const [activeLead, setActiveLead] = useState<SalesLead | null>(null);
  const [isActionModalOpen, setIsActionModalOpen] = useState<boolean>(false);
  const [actionType, setActionType] = useState<string>('accepted');
  const [actionNote, setActionNote] = useState<string>('');
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [appointmentDate, setAppointmentDate] = useState<string>('');
  const [submittingAction, setSubmittingAction] = useState<boolean>(false);

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '15');
      if (selectedStatus) params.append('status', selectedStatus);
      if (selectedCategory) params.append('serviceCategory', selectedCategory);
      if (search.trim()) params.append('search', search.trim());

      const res = await get<{
        leads: SalesLead[];
        total: number;
        page: number;
        totalPages: number;
      }>(`/leads?${params.toString()}`);

      if (res.success && res.data) {
        setLeads(res.data.leads || []);
        setTotalLeads(res.data.total || 0);
        setTotalPages(res.data.totalPages || 1);
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to fetch leads');
    } finally {
      setLoading(false);
    }
  }, [page, selectedStatus, selectedCategory, search]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const openActionModal = (lead: SalesLead, defaultAction: string = 'accepted') => {
    setActiveLead(lead);
    setActionType(defaultAction);
    setActionNote('');
    setRejectionReason('');
    setAppointmentDate('');
    setIsActionModalOpen(true);
  };

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;

    if (actionType === 'rejected' && !rejectionReason.trim()) {
      toast.error('Rejection reason is mandatory');
      return;
    }

    if (actionType === 'appointment_scheduled' && !appointmentDate) {
      toast.error('Appointment date is required');
      return;
    }

    try {
      setSubmittingAction(true);
      const payload: any = {
        status: actionType,
        note: actionNote.trim() || undefined,
      };

      if (actionType === 'rejected') {
        payload.rejectionReason = rejectionReason.trim();
      }
      if (actionType === 'appointment_scheduled') {
        payload.appointmentDate = new Date(appointmentDate).toISOString();
      }

      const res = await patch<any>(`/leads/${activeLead._id}/status`, payload);
      if (res.success) {
        toast.success(`Lead status updated to ${actionType.replace('_', ' ')}`);
        setIsActionModalOpen(false);
        fetchLeads();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update lead status');
    } finally {
      setSubmittingAction(false);
    }
  };

  const columns = [
    {
      header: 'Lead ID',
      accessor: (lead: SalesLead) => (
        <span className="font-mono text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] px-2 py-1 rounded">
          {lead.leadId}
        </span>
      ),
    },
    {
      header: 'Patient Details',
      accessor: (lead: SalesLead) => (
        <div>
          <div className="font-semibold text-slate-900 text-sm">{lead.patientName}</div>
          <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
            <span className="font-mono">{lead.patientPhone}</span>
            {lead.patientCity && (
              <>
                <span className="text-slate-300">•</span>
                <span>{lead.patientCity}</span>
              </>
            )}
          </div>
        </div>
      ),
    },
    {
      header: 'Referred By',
      accessor: (lead: SalesLead) => {
        const partner = typeof lead.partnerId === 'object' ? (lead.partnerId as any) : null;
        return (
          <div>
            <div className="text-xs font-medium text-slate-800">
              {partner?.fullName || 'Sales Partner'}
            </div>
            {partner?.employeeCode && (
              <div className="text-[11px] font-mono text-slate-400">
                {partner.employeeCode}
              </div>
            )}
          </div>
        );
      },
    },
    {
      header: 'Service Category',
      accessor: (lead: SalesLead) => (
        <div>
          <div className="text-sm font-medium text-slate-800">{lead.serviceCategory}</div>
          {lead.preferredClinic && (
            <div className="text-xs text-slate-400 flex items-center gap-1 mt-0.5">
              <Building className="w-3 h-3 text-slate-400" />
              <span>{lead.preferredClinic}</span>
            </div>
          )}
        </div>
      ),
    },
    {
      header: 'Urgency',
      accessor: (lead: SalesLead) => (
        lead.urgency === 'urgent' ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            Urgent
          </span>
        ) : (
          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
            Normal
          </span>
        )
      ),
    },
    {
      header: 'Status',
      accessor: (lead: SalesLead) => (
        <Badge variant={getStatusColor(lead.status)}>
          {getStatusLabel(lead.status)}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      accessor: (lead: SalesLead) => (
        <div className="flex items-center gap-2">
          {lead.status === 'verification_pending' || lead.status === 'submitted' ? (
            <>
              <Button
                variant="primary"
                size="sm"
                onClick={() => openActionModal(lead, 'accepted')}
                className="bg-[#0D5C53] hover:bg-[#063B35] text-xs gap-1"
              >
                <CheckCircle className="w-3.5 h-3.5" />
                Verify
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => openActionModal(lead, 'rejected')}
                className="text-red-600 hover:bg-red-50 text-xs border-red-200"
              >
                Reject
              </Button>
            </>
          ) : (
            <Button
              variant="outline"
              size="sm"
              onClick={() => openActionModal(lead, 'patient_contacted')}
              className="text-xs gap-1 text-slate-700 hover:text-[#0D5C53]"
            >
              Update
              <ArrowRight className="w-3 h-3" />
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
            Territory Leads Queue
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Review, verify, and dispatch patient leads across assigned clinics and medical centers.
          </p>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Search by patient name or Lead ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
            />
          </div>

          <Select
            options={STATUS_OPTIONS}
            value={selectedStatus}
            onChange={(e) => {
              setSelectedStatus(e.target.value);
              setPage(1);
            }}
          />

          <Button
            variant="secondary"
            onClick={() => {
              setPage(1);
              fetchLeads();
            }}
            className="gap-2"
          >
            <Filter className="w-4 h-4" />
            Filter Leads
          </Button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={CheckCircle}
            title="Queue is empty"
            description="No leads match your filter criteria or require coordinator action."
          />
        ) : (
          <>
            <Table columns={columns} data={leads} />

            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing {(page - 1) * 15 + 1} to{' '}
                {Math.min(page * 15, totalLeads)} of {totalLeads} leads
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <span className="font-semibold text-slate-700 px-2">
                  Page {page} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                >
                  Next
                </Button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Status Transition Modal */}
      <Modal
        isOpen={isActionModalOpen}
        onClose={() => setIsActionModalOpen(false)}
        title={activeLead ? `Manage Lead: ${activeLead.leadId}` : 'Update Lead Status'}
        description="Transition referral status and log clinical consultation updates"
        size="md"
      >
        {activeLead && (
          <form onSubmit={handleUpdateStatus} className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <span className="font-bold text-slate-800">{activeLead.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Category:</span>
                <span className="font-medium text-slate-800">{activeLead.serviceCategory}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Current Status:</span>
                <span className="font-semibold text-[#0D5C53] capitalize">
                  {getStatusLabel(activeLead.status)}
                </span>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                New Pipeline Status
              </label>
              <select
                value={actionType}
                onChange={(e) => setActionType(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
              >
                <option value="accepted">Accepted (Verify Lead)</option>
                <option value="patient_contacted">Patient Contacted</option>
                <option value="appointment_scheduled">Appointment Scheduled</option>
                <option value="service_completed">Service Completed</option>
                <option value="commission_review">Move to Commission Review</option>
                <option value="rejected">Rejected (Clinical or Territory)</option>
              </select>
            </div>

            {actionType === 'appointment_scheduled' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Confirmed Appointment Date & Time *
                </label>
                <input
                  type="datetime-local"
                  required
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                />
              </div>
            )}

            {actionType === 'rejected' && (
              <div>
                <label className="block text-xs font-semibold text-red-700 mb-1.5">
                  Rejection Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  value={rejectionReason}
                  onChange={(e) => setRejectionReason(e.target.value)}
                  placeholder="Explain why this lead cannot be serviced (e.g. out of territory, unreachable, declined service)..."
                  className="w-full px-3 py-2 text-sm bg-white border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-800"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Internal Coordinator Note (Optional)
              </label>
              <textarea
                rows={2}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                placeholder="Log notes from patient conversation, clinic preference, doctor feedback..."
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53] text-slate-800"
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsActionModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={submittingAction}
                className={
                  actionType === 'rejected'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-[#0D5C53] hover:bg-[#063B35] text-white'
                }
              >
                Confirm Status Transition
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};
