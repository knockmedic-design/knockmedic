import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckSquare,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Phone,
  Building,
  User,
  ArrowRight,
} from 'lucide-react';
import { get, patch } from '../../lib/api';
import { SalesLead } from '../../types/sales';
import { formatDate, getStatusColor, getStatusLabel } from '../../lib/utils';
import { Button, Badge, Modal, Table, EmptyState } from '../../components/ui';
import toast from 'react-hot-toast';

export const Approvals: React.FC = () => {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeLead, setActiveLead] = useState<SalesLead | null>(null);
  const [actionModalOpen, setActionModalOpen] = useState<boolean>(false);
  const [actionType, setActionType] = useState<'accept' | 'reject'>('accept');
  const [reason, setReason] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);

  const fetchPending = useCallback(async () => {
    try {
      setLoading(true);
      const res = await get<{ leads: SalesLead[] }>(
        '/leads?status=verification_pending&limit=50'
      );
      if (res.success && res.data) {
        setLeads(res.data.leads || []);
      }
    } catch (err: any) {
      toast.error('Failed to load pending approvals');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPending();
  }, [fetchPending]);

  const handleAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeLead) return;

    try {
      setSubmitting(true);
      const payload: any = {
        status: actionType === 'accept' ? 'accepted' : 'rejected',
        note: actionType === 'accept' ? 'Approved by Sales Manager' : undefined,
        rejectionReason: actionType === 'reject' ? reason : undefined,
      };

      const res = await patch(`/leads/${activeLead._id}/status`, payload);
      if (res.success) {
        toast.success(`Lead ${actionType === 'accept' ? 'approved' : 'rejected'} successfully`);
        setActionModalOpen(false);
        fetchPending();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to update approval status');
    } finally {
      setSubmitting(false);
    }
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
      header: 'Service Category',
      accessor: (l: SalesLead) => (
        <span className="text-sm font-medium text-slate-800">{l.serviceCategory}</span>
      ),
    },
    {
      header: 'Urgency',
      accessor: (l: SalesLead) => (
        l.urgency === 'urgent' ? (
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
            <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
            Urgent
          </span>
        ) : (
          <span className="text-xs text-slate-500">Normal</span>
        )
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
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            onClick={() => {
              setActiveLead(l);
              setActionType('accept');
              setReason('');
              setActionModalOpen(true);
            }}
            className="bg-[#0D5C53] hover:bg-[#063B35] text-xs gap-1"
          >
            <CheckCircle className="w-3.5 h-3.5" />
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              setActiveLead(l);
              setActionType('reject');
              setReason('');
              setActionModalOpen(true);
            }}
            className="text-red-600 hover:bg-red-50 border-red-200 text-xs"
          >
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <CheckSquare className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Manager Approval Queue
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Review and clear high-priority referral intake requests requiring manager oversight.
          </p>
        </div>
      </div>

      {/* Queue Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : leads.length === 0 ? (
          <EmptyState
            icon={CheckCircle}
            title="Approvals queue is clear"
            description="No referral verification requests are currently awaiting manager approval."
          />
        ) : (
          <Table columns={columns} data={leads} />
        )}
      </div>

      {/* Action Modal */}
      <Modal
        isOpen={actionModalOpen}
        onClose={() => setActionModalOpen(false)}
        title={
          actionType === 'accept'
            ? `Approve Lead ${activeLead?.leadId}`
            : `Reject Lead ${activeLead?.leadId}`
        }
        description={
          actionType === 'accept'
            ? 'Confirm clinical intake eligibility and advance to coordinator engagement.'
            : 'Specify the clinical or territory reason for rejecting this referral.'
        }
        size="md"
      >
        {activeLead && (
          <form onSubmit={handleAction} className="space-y-4">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs space-y-1">
              <div>
                <span className="text-slate-500">Patient:</span>{' '}
                <span className="font-bold text-slate-800">{activeLead.patientName}</span>
              </div>
              <div>
                <span className="text-slate-500">Service Category:</span>{' '}
                <span className="font-semibold text-slate-800">{activeLead.serviceCategory}</span>
              </div>
            </div>

            {actionType === 'reject' && (
              <div>
                <label className="block text-xs font-semibold text-red-700 mb-1.5">
                  Rejection Reason *
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State reason for rejecting referral..."
                  className="w-full px-3 py-2 text-sm bg-white border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-800"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => setActionModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                loading={submitting}
                className={
                  actionType === 'reject'
                    ? 'bg-red-600 hover:bg-red-700 text-white'
                    : 'bg-[#0D5C53] hover:bg-[#063B35] text-white'
                }
              >
                Confirm {actionType === 'accept' ? 'Approval' : 'Rejection'}
              </Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
};

