import React, { useState, useEffect, useCallback } from 'react';
import {
  Users,
  Search,
  Filter,
  Download,
  Calendar,
  Building,
  Phone,
  Eye,
  CheckCircle,
  Clock,
  ShieldCheck,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesLead } from '../../types/sales';
import { formatDate, formatRelativeTime, maskPhone, getStatusColor, getStatusLabel } from '../../lib/utils';
import { Button, Badge, Modal, Select, Table, EmptyState } from '../../components/ui';
import toast from 'react-hot-toast';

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

  // Selected lead
  const [activeLead, setActiveLead] = useState<SalesLead | null>(null);

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append('page', String(page));
      params.append('limit', '20');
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
      toast.error('Failed to load global leads');
    } finally {
      setLoading(false);
    }
  }, [page, selectedStatus, selectedCategory, search]);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  const handleExportCSV = () => {
    if (leads.length === 0) {
      toast.error('No leads available to export');
      return;
    }
    const headers = ['Lead ID', 'Patient Name', 'Phone', 'Category', 'Urgency', 'Status', 'Date'];
    const rows = leads.map((l) => [
      l.leadId,
      l.patientName,
      l.patientPhone,
      l.serviceCategory,
      l.urgency,
      l.status,
      new Date(l.createdAt).toLocaleDateString(),
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `knockmedic_sales_leads_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Leads CSV exported');
  };

  const columns = [
    {
      header: 'Lead ID',
      accessor: (l: SalesLead) => (
        <span className="font-mono text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] px-2 py-1 rounded">
          {l.leadId}
        </span>
      ),
    },
    {
      header: 'Patient Details',
      accessor: (l: SalesLead) => (
        <div>
          <div className="font-semibold text-slate-900 text-sm">{l.patientName}</div>
          <div className="text-xs text-slate-500 font-mono mt-0.5">{l.patientPhone}</div>
        </div>
      ),
    },
    {
      header: 'Referred By',
      accessor: (l: SalesLead) => {
        const p = typeof l.partnerId === 'object' ? (l.partnerId as any) : null;
        return (
          <div>
            <div className="text-xs font-medium text-slate-800">{p?.fullName || 'Sales Partner'}</div>
            <div className="font-mono text-[11px] text-slate-400">{p?.employeeCode || 'PARTNER'}</div>
          </div>
        );
      },
    },
    {
      header: 'Service Category',
      accessor: (l: SalesLead) => (
        <span className="text-sm font-medium text-slate-800">{l.serviceCategory}</span>
      ),
    },
    {
      header: 'Status',
      accessor: (l: SalesLead) => (
        <Badge variant={getStatusColor(l.status)}>
          {getStatusLabel(l.status)}
        </Badge>
      ),
    },
    {
      header: 'Submitted',
      accessor: (l: SalesLead) => (
        <span className="text-xs text-slate-500">{formatDate(l.createdAt)}</span>
      ),
    },
    {
      header: 'Actions',
      accessor: (l: SalesLead) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => setActiveLead(l)}
          className="gap-1 text-xs text-slate-700 hover:text-[#0D5C53]"
        >
          <Eye className="w-3.5 h-3.5" />
          Inspect
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
            Universal Leads Explorer
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Global search, filtering, and inspection of all patient referrals across all sales territories.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={handleExportCSV}
          className="gap-2 self-start sm:self-auto text-slate-700"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </Button>
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search by patient name, phone, or Lead ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>

        <Select
          options={[
            { label: 'All Statuses', value: '' },
            { label: 'Submitted', value: 'submitted' },
            { label: 'Verification Pending', value: 'verification_pending' },
            { label: 'Accepted', value: 'accepted' },
            { label: 'Patient Contacted', value: 'patient_contacted' },
            { label: 'Appointment Scheduled', value: 'appointment_scheduled' },
            { label: 'Service Completed', value: 'service_completed' },
            { label: 'Commission Review', value: 'commission_review' },
            { label: 'Rejected', value: 'rejected' },
          ]}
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
          Apply Filters
        </Button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No leads match criteria"
            description="Adjust your search or filter criteria to view referrals."
          />
        ) : (
          <>
            <Table columns={columns} data={leads} />

            <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <div>
                Showing {(page - 1) * 20 + 1} to{' '}
                {Math.min(page * 20, totalLeads)} of {totalLeads} leads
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

      {/* Lead Detail Modal */}
      <Modal
        isOpen={!!activeLead}
        onClose={() => setActiveLead(null)}
        title={activeLead ? `Lead Audit: ${activeLead.leadId}` : 'Lead Detail'}
        description="Comprehensive referral information and status history"
        size="md"
      >
        {activeLead && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient:</span>
                <span className="font-bold text-slate-800">{activeLead.patientName}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Phone:</span>
                <span className="font-mono text-slate-800">{activeLead.patientPhone}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Service Category:</span>
                <span className="font-semibold text-slate-800">{activeLead.serviceCategory}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status:</span>
                <Badge variant={getStatusColor(activeLead.status)}>
                  {getStatusLabel(activeLead.status)}
                </Badge>
              </div>
              {activeLead.rejectionReason && (
                <div className="p-2 bg-red-50 text-red-700 rounded border border-red-200">
                  <span className="font-bold">Rejection Reason:</span> {activeLead.rejectionReason}
                </div>
              )}
            </div>

            <div className="flex justify-end pt-2">
              <Button variant="outline" onClick={() => setActiveLead(null)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
