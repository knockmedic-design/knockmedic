import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Compass,
  Clock,
  UserCheck,
  CalendarCheck,
  Award,
  Sparkles,
  ChevronRight,
  AlertCircle,
  Eye,
  Plus,
  Phone,
  Building,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesLead, LeadStatus } from '../../types/sales';
import { formatDate, formatRelativeTime, maskPhone, getStatusLabel } from '../../lib/utils';
import { Button, Badge, Modal } from '../../components/ui';
import toast from 'react-hot-toast';

interface PipelineStage {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  color: string;
  statuses: LeadStatus[];
}

const STAGES: PipelineStage[] = [
  {
    id: 'stage_intake',
    title: '1. Intake & Verification',
    description: 'Submitted referrals awaiting coordinator screening',
    icon: Clock,
    color: 'amber',
    statuses: ['submitted', 'verification_pending'],
  },
  {
    id: 'stage_accepted',
    title: '2. Clinical Coordination',
    description: 'Lead verified; coordinator is engaging the patient',
    icon: UserCheck,
    color: 'blue',
    statuses: ['accepted', 'patient_contacted'],
  },
  {
    id: 'stage_scheduled',
    title: '3. Appointment Confirmed',
    description: 'Scheduled with clinic / doctor for consultation',
    icon: CalendarCheck,
    color: 'purple',
    statuses: ['appointment_scheduled'],
  },
  {
    id: 'stage_completed',
    title: '4. Service Completed',
    description: 'Patient attended and treatment verified',
    icon: Sparkles,
    color: 'emerald',
    statuses: ['service_completed'],
  },
  {
    id: 'stage_payout',
    title: '5. Commission & Payout',
    description: 'Commission calculation approved & settlement',
    icon: Award,
    color: 'teal',
    statuses: ['commission_review', 'approved', 'paid'],
  },
];

export const JourneyTracker: React.FC = () => {
  const navigate = useNavigate();
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [activeLead, setActiveLead] = useState<SalesLead | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);

  useEffect(() => {
    const fetchAllLeads = async () => {
      try {
        setLoading(true);
        const res = await get<{ leads: SalesLead[] }>('/leads/my?limit=100');
        if (res.success && res.data) {
          setLeads(res.data.leads || []);
        }
      } catch (err: any) {
        toast.error('Failed to load referral pipeline');
      } finally {
        setLoading(false);
      }
    };

    fetchAllLeads();
  }, []);

  const getLeadsForStage = (statuses: LeadStatus[]) => {
    return leads.filter((lead) => statuses.includes(lead.status));
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Referral Journey Tracker
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Visual pipeline tracking patient referrals from initial intake to final payout.
          </p>
        </div>

        <Button
          onClick={() => navigate('/partner/leads/new')}
          className="gap-2 self-start sm:self-auto bg-[#0D5C53] hover:bg-[#063B35]"
        >
          <Plus className="w-4 h-4" />
          Generate Lead
        </Button>
      </div>

      {/* Pipeline Board */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4 overflow-x-auto min-h-[550px]">
        {STAGES.map((stage) => {
          const stageLeads = getLeadsForStage(stage.statuses);
          const Icon = stage.icon;

          return (
            <div
              key={stage.id}
              className="flex flex-col bg-slate-50/80 rounded-2xl border border-slate-200 p-3 h-full min-w-[240px]"
            >
              {/* Stage Header */}
              <div className="p-3 bg-white rounded-xl border border-slate-100 shadow-xs mb-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-2">
                    <Icon className="w-4 h-4 text-[#0D5C53]" />
                    <span className="text-xs font-bold text-slate-900 font-heading">
                      {stage.title}
                    </span>
                  </div>
                  <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-700 text-[11px] font-bold flex items-center justify-center">
                    {stageLeads.length}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 line-clamp-1">{stage.description}</p>
              </div>

              {/* Stage Cards Container */}
              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[620px] pr-1">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 bg-white rounded-xl border border-slate-200 animate-pulse"
                    />
                  ))
                ) : stageLeads.length === 0 ? (
                  <div className="h-32 flex flex-col items-center justify-center text-center p-4 border border-dashed border-slate-200 rounded-xl text-slate-400">
                    <span className="text-xs">No referrals here</span>
                  </div>
                ) : (
                  stageLeads.map((lead) => (
                    <div
                      key={lead._id}
                      onClick={() => {
                        setActiveLead(lead);
                        setIsModalOpen(true);
                      }}
                      className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-xs hover:shadow-md hover:border-[#0D5C53]/40 transition-all cursor-pointer group space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-[11px] font-bold text-[#0D5C53] bg-[#E6F4F1] px-1.5 py-0.5 rounded">
                          {lead.leadId}
                        </span>
                        {lead.urgency === 'urgent' && (
                          <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full">
                            Urgent
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="font-semibold text-xs text-slate-800 group-hover:text-[#0D5C53] transition-colors">
                          {lead.patientName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {lead.serviceCategory}
                        </div>
                      </div>

                      {lead.appointmentDate && (
                        <div className="text-[10px] text-emerald-700 bg-emerald-50 px-2 py-1 rounded flex items-center gap-1 font-medium">
                          <CalendarCheck className="w-3 h-3" />
                          Appt: {formatDate(lead.appointmentDate)}
                        </div>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                        <span>{formatRelativeTime(lead.createdAt)}</span>
                        <ChevronRight className="w-3 h-3 text-slate-300 group-hover:text-[#0D5C53] group-hover:translate-x-0.5 transition-all" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Card Detail Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={activeLead ? `Referral Pipeline: ${activeLead.leadId}` : 'Lead Overview'}
        description="Detailed stage progress and milestones"
        size="md"
      >
        {activeLead && (
          <div className="space-y-5">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs">Patient:</span>
                <span className="font-bold text-slate-900">{activeLead.patientName}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs">Phone:</span>
                <span className="font-mono text-slate-800">{maskPhone(activeLead.patientPhone)}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs">Service:</span>
                <span className="font-medium text-slate-800">{activeLead.serviceCategory}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500 text-xs">Current Stage:</span>
                <span className="font-bold text-[#0D5C53] capitalize">
                  {getStatusLabel(activeLead.status)}
                </span>
              </div>
              {activeLead.serviceNotes && (
                <div className="pt-2 border-t border-slate-200 text-xs text-slate-600">
                  <span className="font-semibold block text-slate-700">Notes:</span>
                  {activeLead.serviceNotes}
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setIsModalOpen(false)}>
                Close
              </Button>
              <Button
                onClick={() => {
                  setIsModalOpen(false);
                  navigate('/partner/leads');
                }}
                className="bg-[#0D5C53] hover:bg-[#063B35]"
              >
                View in Leads Table
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

