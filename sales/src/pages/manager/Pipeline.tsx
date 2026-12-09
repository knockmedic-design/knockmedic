import React, { useState, useEffect } from 'react';
import {
  Compass,
  Filter,
  Search,
  AlertTriangle,
  Clock,
  CheckCircle,
  Calendar,
  Building,
  User,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesLead, LeadStatus } from '../../types/sales';
import { formatDate, formatRelativeTime, getStatusLabel, getStatusColor } from '../../lib/utils';
import { Button, Badge, Modal, Select } from '../../components/ui';
import toast from 'react-hot-toast';

interface FunnelStage {
  name: string;
  statuses: LeadStatus[];
  color: string;
}

const STAGES: FunnelStage[] = [
  { name: 'Intake / Screening', statuses: ['submitted', 'verification_pending'], color: 'amber' },
  { name: 'Patient Engagement', statuses: ['accepted', 'patient_contacted'], color: 'blue' },
  { name: 'Scheduled Consults', statuses: ['appointment_scheduled'], color: 'purple' },
  { name: 'Clinical Completion', statuses: ['service_completed'], color: 'emerald' },
  { name: 'Commission & Settlement', statuses: ['commission_review', 'approved', 'paid'], color: 'teal' },
];

export const Pipeline: React.FC = () => {
  const [leads, setLeads] = useState<SalesLead[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [activeLead, setActiveLead] = useState<SalesLead | null>(null);

  useEffect(() => {
    const fetchPipelineLeads = async () => {
      try {
        setLoading(true);
        const res = await get<{ leads: SalesLead[] }>('/leads?limit=100');
        if (res.success && res.data) {
          setLeads(res.data.leads || []);
        }
      } catch (err: any) {
        toast.error('Failed to load territory pipeline');
      } finally {
        setLoading(false);
      }
    };

    fetchPipelineLeads();
  }, []);

  const filteredLeads = leads.filter((lead) => {
    if (selectedCategory && lead.serviceCategory !== selectedCategory) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        lead.patientName.toLowerCase().includes(q) ||
        lead.leadId.toLowerCase().includes(q) ||
        (lead.patientCity && lead.patientCity.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const isStalled = (lead: SalesLead) => {
    const daysSince =
      (new Date().getTime() - new Date(lead.updatedAt || lead.createdAt).getTime()) /
      (1000 * 60 * 60 * 24);
    return daysSince > 5 && !['service_completed', 'paid', 'rejected'].includes(lead.status);
  };

  const stalledCount = filteredLeads.filter(isStalled).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Compass className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Territory Pipeline Funnel
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Real-time stage distribution, conversion velocity, and bottleneck tracking.
          </p>
        </div>

        {stalledCount > 0 && (
          <div className="flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-xl text-xs font-semibold">
            <AlertTriangle className="w-4 h-4 text-amber-600" />
            <span>{stalledCount} leads inactive for &gt; 5 days</span>
          </div>
        )}
      </div>

      {/* Filter Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search patient or lead ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>

        <div className="w-full md:w-64">
          <Select
            options={[
              { label: 'All Services', value: '' },
              { label: 'Consultation', value: 'Consultation' },
              { label: 'Surgery', value: 'Surgery' },
              { label: 'Dental', value: 'Dental' },
              { label: 'Ophthalmology', value: 'Ophthalmology' },
              { label: 'Diagnostics', value: 'Diagnostics' },
            ]}
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
          />
        </div>
      </div>

      {/* 5-Column Funnel Stages */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
        {STAGES.map((stage, idx) => {
          const stageLeads = filteredLeads.filter((l) => stage.statuses.includes(l.status));

          return (
            <div
              key={stage.name}
              className="bg-slate-50/75 rounded-2xl border border-slate-200 p-3 flex flex-col min-h-[500px]"
            >
              <div className="p-3 bg-white rounded-xl border border-slate-200/80 shadow-xs mb-3 flex items-center justify-between">
                <div>
                  <h3 className="font-bold text-xs font-heading text-slate-900">
                    {stage.name}
                  </h3>
                  <span className="text-[10px] text-slate-400">
                    Step {idx + 1} of 5
                  </span>
                </div>
                <span className="w-6 h-6 rounded-full bg-[#E6F4F1] text-[#0D5C53] font-bold text-xs flex items-center justify-center">
                  {stageLeads.length}
                </span>
              </div>

              <div className="flex-1 space-y-2.5 overflow-y-auto max-h-[600px] pr-1">
                {loading ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <div
                      key={i}
                      className="h-24 bg-white rounded-xl border border-slate-200 animate-pulse"
                    />
                  ))
                ) : stageLeads.length === 0 ? (
                  <div className="h-32 flex items-center justify-center text-center p-4 border border-dashed border-slate-200 rounded-xl text-slate-400 text-xs">
                    No leads at this stage
                  </div>
                ) : (
                  stageLeads.map((lead) => {
                    const stalled = isStalled(lead);
                    const partner =
                      typeof lead.partnerId === 'object' ? (lead.partnerId as any) : null;

                    return (
                      <div
                        key={lead._id}
                        onClick={() => setActiveLead(lead)}
                        className={`p-3.5 bg-white rounded-xl border transition-all cursor-pointer shadow-xs hover:shadow-md ${
                          stalled
                            ? 'border-amber-300 hover:border-amber-400 bg-amber-50/20'
                            : 'border-slate-200 hover:border-[#0D5C53]/40'
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="font-mono text-[11px] font-bold text-[#0D5C53] bg-[#E6F4F1] px-1.5 py-0.5 rounded">
                            {lead.leadId}
                          </span>
                          {stalled ? (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded">
                              Stalled
                            </span>
                          ) : lead.urgency === 'urgent' ? (
                            <span className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-1.5 py-0.5 rounded-full">
                              Urgent
                            </span>
                          ) : null}
                        </div>

                        <div className="font-semibold text-xs text-slate-900 truncate">
                          {lead.patientName}
                        </div>
                        <div className="text-[11px] text-slate-500 font-medium">
                          {lead.serviceCategory}
                        </div>

                        {partner && (
                          <div className="text-[10px] text-slate-400 mt-1 flex items-center gap-1">
                            <User className="w-3 h-3 text-slate-300" />
                            <span>{partner.fullName}</span>
                          </div>
                        )}

                        <div className="pt-2 mt-2 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-400">
                          <span>{formatRelativeTime(lead.updatedAt || lead.createdAt)}</span>
                          <span className="capitalize font-medium text-slate-600">
                            {getStatusLabel(lead.status)}
                          </span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lead Detail Modal */}
      <Modal
        isOpen={!!activeLead}
        onClose={() => setActiveLead(null)}
        title={activeLead ? `Territory Referral: ${activeLead.leadId}` : 'Lead Detail'}
        description="Clinical request breakdown and assigned field personnel"
        size="md"
      >
        {activeLead && (
          <div className="space-y-4 text-xs">
            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Patient Name:</span>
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
            </div>

            {activeLead.serviceNotes && (
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-semibold block text-slate-700 mb-1">Service Notes:</span>
                <p className="text-slate-600 italic">"{activeLead.serviceNotes}"</p>
              </div>
            )}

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
