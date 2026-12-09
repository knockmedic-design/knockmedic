import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Phone,
  User,
  Building,
  Calendar,
  ArrowRight,
  ShieldAlert,
  Sparkles,
  Eye,
  Check,
  X,
} from 'lucide-react';
import { get, patch } from '../../lib/api';
import { useAuth } from '../../context/AuthContext';
import { SalesLead, LeadStatus } from '../../types/sales';
import {
  formatDate,
  formatRelativeTime,
  maskName,
  maskPhone,
  getStatusLabel,
  cn,
} from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

export const Dashboard: React.FC = () => {
  const { profile } = useAuth();

  const [pendingLeads, setPendingLeads] = useState<SalesLead[]>([]);
  const [assignedLeads, setAssignedLeads] = useState<SalesLead[]>([]);
  const [loadingPending, setLoadingPending] = useState<boolean>(true);
  const [loadingAssigned, setLoadingAssigned] = useState<boolean>(true);

  // Modal State for Accept / Reject action
  const [selectedLead, setSelectedLead] = useState<SalesLead | null>(null);
  const [actionType, setActionType] = useState<'accept' | 'reject' | null>(null);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [submittingAction, setSubmittingAction] = useState<boolean>(false);

  // Detail Modal for inspection
  const [viewLead, setViewLead] = useState<SalesLead | null>(null);

  // Fetch pending actionable leads (submitted or verification_pending)
  const fetchPending = useCallback(async () => {
    try {
      setLoadingPending(true);
      const [resSubmitted, resPending] = await Promise.all([
        get<{ leads: SalesLead[] }>('/leads?status=submitted&limit=50'),
        get<{ leads: SalesLead[] }>('/leads?status=verification_pending&limit=50'),
      ]);

      const combined = [
        ...(resSubmitted.data?.leads || []),
        ...(resPending.data?.leads || []),
      ];

      // Deduplicate by _id
      const uniqueMap = new Map<string, SalesLead>();
      combined.forEach((lead) => uniqueMap.set(lead._id, lead));
      setPendingLeads(Array.from(uniqueMap.values()));
    } catch (err: any) {
      console.error('Failed to load pending queue:', err);
    } finally {
      setLoadingPending(false);
    }
  }, []);

  // Fetch assigned leads for this coordinator
  const fetchAssigned = useCallback(async () => {
    try {
      setLoadingAssigned(true);
      const res = await get<{ leads: SalesLead[] }>('/leads?limit=50');
      if (res.success && res.data) {
        const all = res.data.leads || [];
        // Filter leads assigned to this coordinator, or in active coordination stages
        const assigned = all.filter((l) => {
          const coordId = typeof l.coordinatorId === 'object' ? (l.coordinatorId as any)?._id : l.coordinatorId;
          const myProfileId = profile?._id;
          return (
            (coordId && myProfileId && String(coordId) === String(myProfileId)) ||
            ['accepted', 'patient_contacted', 'appointment_scheduled', 'service_completed'].includes(l.status)
          );
        });
        setAssignedLeads(assigned);
      }
    } catch (err: any) {
      console.error('Failed to load assigned leads:', err);
    } finally {
      setLoadingAssigned(false);
    }
  }, [profile?._id]);

  useEffect(() => {
    fetchPending();
    fetchAssigned();
  }, [fetchPending, fetchAssigned]);

  const openActionModal = (lead: SalesLead, type: 'accept' | 'reject') => {
    setSelectedLead(lead);
    setActionType(type);
    setRejectionReason('');
  };

  const closeActionModal = () => {
    setSelectedLead(null);
    setActionType(null);
    setRejectionReason('');
  };

  // Perform status update with optimistic UI update
  const handleConfirmAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLead || !actionType) return;

    if (actionType === 'reject' && !rejectionReason.trim()) {
      toast.error('Please provide a reason for rejecting this referral.');
      return;
    }

    const leadToUpdate = selectedLead;
    const previousPending = [...pendingLeads];

    // Optimistic UI update: immediately remove from pending queue
    setPendingLeads((prev) => prev.filter((l) => l._id !== leadToUpdate._id));
    closeActionModal();

    try {
      setSubmittingAction(true);
      const payload: any = {
        status: actionType === 'accept' ? 'accepted' : 'rejected',
        note: actionType === 'accept' ? 'Lead accepted during coordinator verification' : undefined,
      };

      if (actionType === 'reject') {
        payload.rejectionReason = rejectionReason.trim();
      }

      const res = await patch<any>(`/leads/${leadToUpdate._id}/status`, payload);
      if (res.success) {
        toast.success(
          actionType === 'accept'
            ? `Lead #${leadToUpdate.leadId} verified & accepted!`
            : `Lead #${leadToUpdate.leadId} marked as rejected.`
        );
        fetchAssigned();
      } else {
        // Rollback on error
        setPendingLeads(previousPending);
        toast.error(res.message || 'Action failed, rolling back.');
      }
    } catch (err: any) {
      setPendingLeads(previousPending);
      toast.error(err?.response?.data?.message || 'Failed to update lead status');
    } finally {
      setSubmittingAction(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Coordinator Desk">
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Lead Verification Queue
            </h1>
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200 shadow-xs">
              {pendingLeads.length} Action Required
            </span>
          </div>

          <p className="text-xs text-slate-500">
            Screen incoming referrals, verify patient eligibility, and dispatch to clinics.
          </p>
        </div>

        {/* PENDING ACTIONS CARD (Top Priority) */}
        <div className="bg-white rounded-2xl border-2 border-amber-200/80 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-amber-100 bg-amber-50/40 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-amber-500/10 text-amber-700 flex items-center justify-center font-bold">
                <Clock className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900 font-heading">
                  High-Priority Ingestion Queue
                </h2>
                <p className="text-[11px] text-slate-500">
                  New referrals awaiting verification before patient contact.
                </p>
              </div>
            </div>

            <span className="text-xs font-semibold text-amber-800">
              {pendingLeads.length} pending
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Lead ID</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Service</th>
                  <th className="px-6 py-3.5">Partner Name</th>
                  <th className="px-6 py-3.5">Submitted</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingPending ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-28 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-8 bg-slate-100 rounded w-32 ml-auto animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : pendingLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      <div className="flex flex-col items-center justify-center space-y-2">
                        <CheckCircle2 className="w-8 h-8 text-emerald-500 mb-1" />
                        <span className="text-sm font-semibold text-slate-800">
                          Verification Queue is Clear
                        </span>
                        <span className="text-xs text-slate-400">
                          All incoming partner leads have been reviewed and accepted.
                        </span>
                      </div>
                    </td>
                  </tr>
                ) : (
                  pendingLeads.map((lead) => {
                    const partner = typeof lead.partnerId === 'object' ? (lead.partnerId as any) : null;
                    const partnerName = partner?.fullName || 'Sales Partner';

                    return (
                      <tr key={lead._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Lead ID */}
                        <td className="px-6 py-4 font-mono font-semibold text-xs text-[#0D5C53]">
                          <span className="bg-[#E6F4F1] px-2 py-1 rounded-[6px] border border-[#0D5C53]/20">
                            {lead.leadId}
                          </span>
                        </td>

                        {/* Patient (masked) */}
                        <td className="px-6 py-4">
                          <div className="font-semibold text-slate-900 text-xs">
                            {maskName(lead.patientName)}
                          </div>
                          <div className="text-[11px] text-slate-400 font-mono">
                            {maskPhone(lead.patientPhone)}
                          </div>
                        </td>

                        {/* Service */}
                        <td className="px-6 py-4 text-xs font-medium text-slate-700">
                          <div>{lead.serviceCategory}</div>
                          {lead.urgency === 'urgent' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-red-600 bg-red-50 px-1.5 py-0.5 rounded mt-0.5">
                              Urgent
                            </span>
                          )}
                        </td>

                        {/* Partner Name */}
                        <td className="px-6 py-4 text-xs text-slate-700">
                          <div className="font-medium">{partnerName}</div>
                          {partner?.employeeCode && (
                            <div className="text-[11px] text-slate-400 font-mono">
                              {partner.employeeCode}
                            </div>
                          )}
                        </td>

                        {/* Submitted Time (relative) */}
                        <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatRelativeTime(lead.createdAt)}
                        </td>

                        {/* Inline Actions */}
                        <td className="px-6 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            {/* Accept (teal) */}
                            <button
                              type="button"
                              onClick={() => openActionModal(lead, 'accept')}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-[8px] text-xs font-semibold text-white bg-[#0D5C53] hover:bg-[#063B35] transition-all shadow-xs"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>Accept</span>
                            </button>

                            {/* Reject (red ghost) */}
                            <button
                              type="button"
                              onClick={() => openActionModal(lead, 'reject')}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[8px] text-xs font-semibold text-red-600 hover:text-red-700 hover:bg-red-50 transition-colors"
                            >
                              <X className="w-3.5 h-3.5" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ASSIGNED LEADS TABLE BELOW */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900 font-heading">
                Active Assigned Consultations
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Leads undergoing patient engagement, appointment scheduling, and care coordination.
              </p>
            </div>

            <span className="text-xs text-slate-400 font-medium">
              {assignedLeads.length} leads in coordination
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] uppercase font-semibold text-slate-500 tracking-wider">
                <tr>
                  <th className="px-6 py-3.5">Lead ID</th>
                  <th className="px-6 py-3.5">Patient</th>
                  <th className="px-6 py-3.5">Service</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">Last Updated</th>
                  <th className="px-6 py-3.5 text-right">View</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loadingAssigned ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-28 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-24 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-5 bg-slate-100 rounded-full w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-20 animate-shimmer" />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="h-7 bg-slate-100 rounded w-16 ml-auto animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : assignedLeads.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="p-8 text-center text-slate-400">
                      No active assigned leads yet. Accept incoming referrals from the queue above to begin coordination.
                    </td>
                  </tr>
                ) : (
                  assignedLeads.map((lead) => (
                    <tr key={lead._id} className="hover:bg-slate-50/70 transition-colors">
                      {/* Lead ID */}
                      <td className="px-6 py-4 font-mono font-semibold text-xs text-[#0D5C53]">
                        {lead.leadId}
                      </td>

                      {/* Patient */}
                      <td className="px-6 py-4">
                        <div className="font-semibold text-slate-900 text-xs">
                          {maskName(lead.patientName)}
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {lead.patientCity || 'City unlisted'}
                        </div>
                      </td>

                      {/* Service */}
                      <td className="px-6 py-4 text-xs font-medium text-slate-700">
                        {lead.serviceCategory}
                      </td>

                      {/* Status */}
                      <td className="px-6 py-4">
                        <Badge status={lead.status}>
                          {getStatusLabel(lead.status)}
                        </Badge>
                      </td>

                      {/* Last Updated */}
                      <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatRelativeTime(lead.updatedAt || lead.createdAt)}
                      </td>

                      {/* View Link */}
                      <td className="px-6 py-4 text-right">
                        <button
                          type="button"
                          onClick={() => setViewLead(lead)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[6px] text-xs font-semibold text-[#0D5C53] bg-[#E6F4F1] hover:bg-[#d4ede6] transition-colors"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>View</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ACTION MODAL (Accept / Reject) */}
        <Modal
          isOpen={Boolean(selectedLead && actionType)}
          onClose={closeActionModal}
          title={
            actionType === 'accept'
              ? `Accept Lead #${selectedLead?.leadId}`
              : `Reject Lead #${selectedLead?.leadId}`
          }
          description={
            actionType === 'accept'
              ? 'Verify clinical eligibility and begin patient intake coordination.'
              : 'Specify the reason this referral cannot be serviced.'
          }
          size="sm"
        >
          {selectedLead && (
            <form onSubmit={handleConfirmAction} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient:</span>
                  <span className="font-bold text-slate-900">{selectedLead.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-medium text-slate-800">{selectedLead.serviceCategory}</span>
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
                    value={rejectionReason}
                    onChange={(e) => setRejectionReason(e.target.value)}
                    placeholder="e.g. Out of service territory, invalid contact details, patient declined..."
                    className="w-full px-3 py-2 text-xs bg-white border border-red-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500 text-slate-800"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={closeActionModal}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={submittingAction}
                  className={
                    actionType === 'reject'
                      ? 'bg-red-600 hover:bg-red-700 text-white'
                      : 'bg-[#0D5C53] hover:bg-[#063B35] text-white'
                  }
                >
                  {actionType === 'accept' ? 'Confirm Acceptance' : 'Confirm Rejection'}
                </Button>
              </div>
            </form>
          )}
        </Modal>

        {/* VIEW DETAILS MODAL */}
        <Modal
          isOpen={Boolean(viewLead)}
          onClose={() => setViewLead(null)}
          title={viewLead ? `Lead #${viewLead.leadId}` : 'Lead Detail'}
          description="Assigned patient referral overview"
          size="md"
        >
          {viewLead && (
            <div className="space-y-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
                <div className="flex justify-between">
                  <span className="text-slate-500">Patient Name:</span>
                  <span className="font-bold text-slate-900">{viewLead.patientName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Phone:</span>
                  <span className="font-mono text-slate-800">{viewLead.patientPhone}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Service:</span>
                  <span className="font-semibold text-slate-800">{viewLead.serviceCategory}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Status:</span>
                  <Badge status={viewLead.status}>{getStatusLabel(viewLead.status)}</Badge>
                </div>
              </div>

              {viewLead.serviceNotes && (
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <span className="font-semibold text-slate-700 block mb-1">Clinical Notes:</span>
                  <p className="text-slate-600 italic">"{viewLead.serviceNotes}"</p>
                </div>
              )}

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <Button variant="outline" size="sm" onClick={() => setViewLead(null)}>
                  Close
                </Button>
              </div>
            </div>
          )}
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;

