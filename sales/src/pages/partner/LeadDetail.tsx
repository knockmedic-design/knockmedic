import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Copy,
  Check,
  CheckCircle2,
  Calendar,
  Clock,
  Phone,
  User,
  MapPin,
  FileText,
  AlertCircle,
  IndianRupee,
  ShieldCheck,
  Sparkles,
  Building2,
  Lock,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesLead, SalesCommission, LeadStatus } from '../../types/sales';
import {
  formatDate,
  formatRelativeTime,
  formatCurrency,
  maskName,
  maskPhone,
  getStatusLabel,
  cn,
} from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Card } from '../../components/ui/Card';
import { toast } from '../../components/ui/Toast';

interface StageDefinition {
  id: string;
  label: string;
  stageIndex: number;
  matchingStatuses: string[];
}

const STAGES: StageDefinition[] = [
  { id: 'submitted', label: 'Submitted', stageIndex: 0, matchingStatuses: ['submitted'] },
  { id: 'verified', label: 'Verified', stageIndex: 1, matchingStatuses: ['verification_pending', 'accepted'] },
  { id: 'patient_contacted', label: 'Patient Contacted', stageIndex: 2, matchingStatuses: ['patient_contacted'] },
  { id: 'appointment_scheduled', label: 'Appointment Scheduled', stageIndex: 3, matchingStatuses: ['appointment_scheduled'] },
  { id: 'service_completed', label: 'Service Completed', stageIndex: 4, matchingStatuses: ['service_completed'] },
  { id: 'commission_review', label: 'Commission Review', stageIndex: 5, matchingStatuses: ['commission_review'] },
  { id: 'approved', label: 'Approved', stageIndex: 6, matchingStatuses: ['approved'] },
  { id: 'paid', label: 'Paid', stageIndex: 7, matchingStatuses: ['paid'] },
];

const STATUS_TO_INDEX: Record<string, number> = {
  submitted: 0,
  verification_pending: 1,
  accepted: 1,
  patient_contacted: 2,
  appointment_scheduled: 3,
  service_completed: 4,
  commission_review: 5,
  approved: 6,
  paid: 7,
  rejected: -1,
};

export const LeadDetail: React.FC = () => {
  const { leadId } = useParams<{ leadId: string }>();
  const navigate = useNavigate();

  const [lead, setLead] = useState<SalesLead | null>(null);
  const [commission, setCommission] = useState<SalesCommission | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!leadId) return;

    const fetchLeadDetail = async () => {
      try {
        setLoading(true);
        const res = await get<{ lead: SalesLead; commission?: SalesCommission | null }>(
          `/leads/${leadId}`
        );

        if (res.success && res.data) {
          // Handle both { lead, commission } and direct lead responses
          const leadData = (res.data as any).lead || (res.data as any);
          const commissionData = (res.data as any).commission || null;

          setLead(leadData);
          setCommission(commissionData);
        } else {
          toast.error('Could not find referral details');
        }
      } catch (err: any) {
        toast.error(err?.response?.data?.message || 'Failed to fetch lead details');
      } finally {
        setLoading(false);
      }
    };

    fetchLeadDetail();
  }, [leadId]);

  const handleCopyLeadId = () => {
    if (!lead?.leadId) return;
    navigator.clipboard.writeText(lead.leadId);
    setCopied(true);
    toast.success('Lead ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const currentStageIndex = lead?.status ? (STATUS_TO_INDEX[lead.status] ?? 0) : 0;
  const isRejected = lead?.status === 'rejected';

  // Helper to find recorded history entry for a stage (excluding internal notes)
  const getStageHistory = (matchingStatuses: string[]) => {
    if (!lead?.statusHistory) return null;
    return lead.statusHistory.find((entry) => matchingStatuses.includes(entry.status));
  };

  return (
    <DashboardLayout pageTitle={lead ? `Referral #${lead.leadId}` : 'Lead Detail'}>
      <div className="space-y-6 max-w-5xl mx-auto">
        {/* Back Link */}
        <div>
          <button
            type="button"
            onClick={() => navigate('/partner/leads')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-[#0D5C53] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Referrals</span>
          </button>
        </div>

        {loading ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-28 bg-white rounded-2xl border border-slate-200" />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="h-96 bg-white rounded-2xl border border-slate-200" />
              <div className="h-96 bg-white rounded-2xl border border-slate-200" />
            </div>
          </div>
        ) : !lead ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-slate-200">
            <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
            <h3 className="text-base font-bold text-slate-900">Referral not found</h3>
            <p className="text-xs text-slate-500 mt-1">
              The requested lead ID could not be loaded or you do not have permission to view it.
            </p>
            <Button
              size="sm"
              onClick={() => navigate('/partner/leads')}
              className="mt-4 bg-[#0D5C53]"
            >
              Back to My Referrals
            </Button>
          </div>
        ) : (
          <>
            {/* HEADER SECTION */}
            <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  {/* Lead ID Monospace */}
                  <span className="font-mono text-2xl font-bold tracking-tight text-slate-900">
                    {lead.leadId}
                  </span>

                  {/* Copy Button */}
                  <button
                    type="button"
                    onClick={handleCopyLeadId}
                    title="Copy Lead ID"
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                  >
                    {copied ? (
                      <Check className="w-4 h-4 text-emerald-600" />
                    ) : (
                      <Copy className="w-4 h-4" />
                    )}
                  </button>

                  {/* Status Badge Large */}
                  <Badge status={lead.status} className="text-xs px-3 py-1">
                    {getStatusLabel(lead.status)}
                  </Badge>

                  {/* Urgency Badge */}
                  {lead.urgency === 'urgent' ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-50 text-red-700 border border-red-200">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      Urgent Case
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 text-slate-600">
                      Normal Priority
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="w-3.5 h-3.5 text-slate-400" />
                  <span>Submitted on {formatDate(lead.createdAt)}</span>
                  <span className="text-slate-300">•</span>
                  <span className="font-semibold text-[#0D5C53] bg-[#E6F4F1] px-2 py-0.5 rounded-md">
                    Submitted by you
                  </span>
                </div>
              </div>

              {/* Rejection Notice if applicable */}
              {isRejected && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-800 flex items-start gap-2 max-w-md">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Referral Rejected</span>
                    {lead.rejectionReason && (
                      <p className="mt-0.5 text-red-700">Reason: {lead.rejectionReason}</p>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* TWO COLUMN LAYOUT */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* LEFT COLUMN — Patient & Service Info (read-only card) */}
              <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-6">
                <div>
                  <h3 className="font-bold text-slate-900 text-base font-heading">
                    Patient & Service Details
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Verified intake data and referral preferences.
                  </p>
                </div>

                {/* Patient Information Sub-section */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Patient Information
                  </span>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Full Name:</span>
                      <span className="font-semibold text-slate-900">
                        {maskName(lead.patientName)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Phone Number:</span>
                      <span className="font-mono text-slate-800 flex items-center gap-1.5">
                        <Lock className="w-3 h-3 text-slate-400" />
                        <span>{maskPhone(lead.patientPhone)}</span>
                      </span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">City / Location:</span>
                      <span className="text-slate-800 font-medium">
                        {lead.patientCity || 'Not specified'}
                      </span>
                    </div>

                    {lead.preferredLanguage && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Preferred Language:</span>
                        <span className="text-slate-800 font-medium">{lead.preferredLanguage}</span>
                      </div>
                    )}

                    {lead.preferredContactTime && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Preferred Call Window:</span>
                        <span className="text-slate-800 font-medium">{lead.preferredContactTime}</span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Service Request Sub-section */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
                    Clinical Request
                  </span>

                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Service Category:</span>
                      <span className="font-bold text-[#0D5C53]">{lead.serviceCategory}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Urgency Level:</span>
                      <span className="capitalize font-semibold text-slate-800">{lead.urgency}</span>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="text-slate-500">Preferred Appointment Date:</span>
                      <span className="text-slate-800 font-medium">
                        {lead.preferredDate ? formatDate(lead.preferredDate) : 'Flexible'}
                      </span>
                    </div>

                    {lead.preferredClinic && (
                      <div className="flex items-center justify-between">
                        <span className="text-slate-500">Preferred Clinic / Hospital:</span>
                        <span className="text-slate-800 font-medium">{lead.preferredClinic}</span>
                      </div>
                    )}

                    {lead.appointmentDate && (
                      <div className="flex items-center justify-between p-2 bg-emerald-50 text-emerald-800 rounded-lg">
                        <span className="font-semibold">Scheduled Appointment:</span>
                        <span className="font-bold font-mono">
                          {formatDate(lead.appointmentDate)}
                        </span>
                      </div>
                    )}

                    {lead.serviceNotes && (
                      <div className="pt-2 border-t border-slate-200">
                        <span className="text-slate-500 block mb-1">Referral Notes:</span>
                        <p className="p-2.5 bg-white rounded-lg border border-slate-200 text-slate-700 italic">
                          "{lead.serviceNotes}"
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Consent Status Card */}
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs">
                    <CheckCircle2 className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-emerald-900">
                      Consent recorded on {formatDate(lead.createdAt)}
                    </div>
                    <div className="text-[11px] text-emerald-700 mt-0.5">
                      Explicit patient agreement captured for KnockMedic care coordination (v1).
                    </div>
                  </div>
                </div>
              </div>

              {/* RIGHT COLUMN — Journey Timeline & Commission Card */}
              <div className="space-y-6">
                {/* Stepper Timeline Card */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
                  <div className="mb-6">
                    <h3 className="font-bold text-slate-900 text-base font-heading">
                      Journey Timeline
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Milestones and clinical stage updates tracked in real time.
                    </p>
                  </div>

                  {/* Vertical Stepper */}
                  <div className="relative pl-6 space-y-7 before:absolute before:left-3 before:top-2 before:bottom-3 before:w-0.5 before:bg-slate-200">
                    {STAGES.map((stage, idx) => {
                      const isCompleted = !isRejected && idx < currentStageIndex;
                      const isCurrent = !isRejected && idx === currentStageIndex;
                      const isUpcoming = isRejected || idx > currentStageIndex;

                      const historyEntry = getStageHistory(stage.matchingStatuses);

                      return (
                        <div key={stage.id} className="relative flex items-start gap-4">
                          {/* Node Circle */}
                          <div
                            className={cn(
                              'absolute -left-6 top-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold transition-all shrink-0',
                              isCompleted && 'bg-[#0D5C53] text-white shadow-xs',
                              isCurrent &&
                                'bg-[#0D5C53] text-white ring-4 ring-[#0D5C53]/25 animate-pulse shadow-sm',
                              isUpcoming && 'border-2 border-slate-300 bg-white text-slate-300'
                            )}
                          >
                            {isCompleted ? (
                              <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                            ) : (
                              <span className="text-[10px] font-heading">{idx + 1}</span>
                            )}
                          </div>

                          {/* Node Details */}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h4
                                className={cn(
                                  'text-xs font-bold capitalize',
                                  isCompleted && 'text-slate-800',
                                  isCurrent && 'text-[#0D5C53]',
                                  isUpcoming && 'text-slate-400'
                                )}
                              >
                                {stage.label}
                              </h4>

                              {historyEntry ? (
                                <span className="text-[11px] text-slate-400">
                                  {formatDate(historyEntry.changedAt)}
                                </span>
                              ) : isCurrent ? (
                                <span className="text-[10px] font-semibold text-[#0D5C53] bg-[#E6F4F1] px-2 py-0.5 rounded-full">
                                  In Progress
                                </span>
                              ) : null}
                            </div>

                            {/* Actor name and timestamp — no internal notes */}
                            {historyEntry && (
                              <div className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-2">
                                <span>Updated by Care Coordinator</span>
                                <span>•</span>
                                <span>{formatRelativeTime(historyEntry.changedAt)}</span>
                              </div>
                            )}

                            {isUpcoming && !historyEntry && (
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                Awaiting clinical milestone completion
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* COMMISSION STATUS CARD below timeline */}
                <div className="p-6 bg-white rounded-2xl border border-slate-200 shadow-xs">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <IndianRupee className="w-5 h-5 text-[#0D5C53]" />
                      <h3 className="font-bold text-slate-900 text-sm font-heading">
                        Commission Reward Status
                      </h3>
                    </div>

                    {commission && (
                      <Badge status={commission.status}>
                        {commission.status.replace('_', ' ')}
                      </Badge>
                    )}
                  </div>

                  {commission ? (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                      <div className="grid grid-cols-2 gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 block">Calculated Base:</span>
                          <span className="font-bold text-slate-800 font-heading text-sm">
                            {formatCurrency(commission.calculatedAmount)}
                          </span>
                        </div>

                        <div>
                          <span className="text-slate-500 block">Final Reward:</span>
                          <span className="font-bold text-[#0D5C53] font-heading text-base">
                            {formatCurrency(commission.finalAmount || commission.calculatedAmount)}
                          </span>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-slate-200/80 text-xs flex items-center justify-between text-slate-600">
                        <span>Approval Status:</span>
                        <span className="font-semibold capitalize text-slate-800">
                          {commission.status === 'approved' || commission.status === 'paid'
                            ? `Approved (${formatDate(commission.approvedAt || commission.updatedAt)})`
                            : 'Pending Final Verification'}
                        </span>
                      </div>
                    </div>
                  ) : (
                    <div className="p-6 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 text-center">
                      <p className="text-xs text-slate-400">
                        Commission will appear after service completion.
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};

export default LeadDetail;

