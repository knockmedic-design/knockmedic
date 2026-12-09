import React, { useState, useEffect, useCallback } from 'react';
import {
  FileSpreadsheet,
  Plus,
  Search,
  CheckCircle2,
  Calendar,
  IndianRupee,
  Percent,
  Layers,
} from 'lucide-react';
import { get, post } from '../../lib/api';
import { SalesCommissionSlab } from '../../types/sales';
import { formatCurrency, formatDate } from '../../lib/utils';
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

export const CommissionSlabs: React.FC = () => {
  const [slabs, setSlabs] = useState<SalesCommissionSlab[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [search, setSearch] = useState<string>('');

  // Create Slab Modal
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [creating, setCreating] = useState<boolean>(false);
  const [form, setForm] = useState({
    slabName: '',
    serviceCategory: 'Consultation',
    rewardType: 'fixed' as 'fixed' | 'percentage',
    amount: '',
    effectiveFrom: new Date().toISOString().split('T')[0],
    effectiveTo: '',
  });

  const fetchSlabs = useCallback(async () => {
    try {
      setLoading(true);
      const res = await get<{ slabs: SalesCommissionSlab[] }>('/slabs');
      if (res.success && res.data) {
        setSlabs(res.data.slabs || []);
      }
    } catch (err: any) {
      toast.error('Failed to load commission slabs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSlabs();
  }, [fetchSlabs]);

  const handleCreateSlab = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = parseFloat(form.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('Please specify a valid positive reward amount');
      return;
    }

    try {
      setCreating(true);
      const res = await post<any>('/slabs', {
        slabName: form.slabName.trim(),
        serviceCategory: form.serviceCategory,
        rewardType: form.rewardType,
        amount: numAmount,
        effectiveFrom: new Date(form.effectiveFrom).toISOString(),
        effectiveTo: form.effectiveTo ? new Date(form.effectiveTo).toISOString() : null,
      });

      if (res.success) {
        toast.success('Commission slab created successfully');
        setIsModalOpen(false);
        setForm({
          slabName: '',
          serviceCategory: 'Consultation',
          rewardType: 'fixed',
          amount: '',
          effectiveFrom: new Date().toISOString().split('T')[0],
          effectiveTo: '',
        });
        fetchSlabs();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create slab');
    } finally {
      setCreating(false);
    }
  };

  const filteredSlabs = slabs.filter((s) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return (
      s.slabName.toLowerCase().includes(q) ||
      s.serviceCategory.toLowerCase().includes(q)
    );
  });

  const columns = [
    {
      header: 'Slab Name',
      accessor: (s: SalesCommissionSlab) => (
        <div>
          <div className="font-semibold text-slate-900 text-sm">{s.slabName}</div>
          <div className="text-xs text-slate-400 font-mono">v{s.version || 1}.0</div>
        </div>
      ),
    },
    {
      header: 'Service Category',
      accessor: (s: SalesCommissionSlab) => (
        <span className="text-xs font-semibold text-slate-800 bg-slate-100 px-2.5 py-1 rounded-md">
          {s.serviceCategory}
        </span>
      ),
    },
    {
      header: 'Reward Structure',
      accessor: (s: SalesCommissionSlab) => (
        <div className="flex items-center gap-1.5">
          {s.rewardType === 'fixed' ? (
            <>
              <IndianRupee className="w-3.5 h-3.5 text-[#0D5C53]" />
              <span className="font-bold text-slate-900 text-sm">
                {formatCurrency(s.amount)}
              </span>
              <span className="text-xs text-slate-400">(Fixed)</span>
            </>
          ) : (
            <>
              <Percent className="w-3.5 h-3.5 text-blue-600" />
              <span className="font-bold text-slate-900 text-sm">{s.amount}%</span>
              <span className="text-xs text-slate-400">(Percentage)</span>
            </>
          )}
        </div>
      ),
    },
    {
      header: 'Effective Period',
      accessor: (s: SalesCommissionSlab) => (
        <div className="text-xs text-slate-600">
          <div>From: {formatDate(s.effectiveFrom)}</div>
          {s.effectiveTo && <div className="text-slate-400">To: {formatDate(s.effectiveTo)}</div>}
        </div>
      ),
    },
    {
      header: 'Status',
      accessor: (s: SalesCommissionSlab) => (
        <Badge variant={s.isActive ? 'success' : 'neutral'}>
          {s.isActive ? 'Active' : 'Archived'}
        </Badge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-6 h-6 text-[#0D5C53]" />
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Commission Slabs & Reward Rates
            </h1>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Configure default and category-based referral remuneration slabs for sales partners.
          </p>
        </div>

        <Button
          onClick={() => setIsModalOpen(true)}
          className="gap-2 bg-[#0D5C53] hover:bg-[#063B35] self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Create Commission Slab
        </Button>
      </div>

      {/* Search Bar */}
      <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm max-w-md">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            placeholder="Search slabs by name or service category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-slate-50 hover:bg-slate-100/80 focus:bg-white text-sm text-slate-900 placeholder-slate-400 border border-slate-200 rounded-lg transition-all focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
          />
        </div>
      </div>

      {/* Slabs Table */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
        {loading ? (
          <Table columns={columns} data={[]} loading={true} />
        ) : filteredSlabs.length === 0 ? (
          <EmptyState
            icon={FileSpreadsheet}
            title="No commission slabs found"
            description="Create your first commission slab to define payout rates per service category."
            actionLabel="Create Slab"
            onAction={() => setIsModalOpen(true)}
          />
        ) : (
          <Table columns={columns} data={filteredSlabs} />
        )}
      </div>

      {/* Create Slab Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Configure Commission Slab"
        description="Set category reward amounts applied when leads reach commission review"
        size="md"
      >
        <form onSubmit={handleCreateSlab} className="space-y-4">
          <Input
            label="Slab Name *"
            required
            value={form.slabName}
            onChange={(e) => setForm((prev) => ({ ...prev, slabName: e.target.value }))}
            placeholder="e.g. Surgery Prime Reward 2026"
          />

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Service Category *
            </label>
            <select
              value={form.serviceCategory}
              onChange={(e) => setForm((prev) => ({ ...prev, serviceCategory: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
            >
              <option value="Consultation">General Consultation</option>
              <option value="Specialist">Specialist Consultation</option>
              <option value="Surgery">Surgical Procedures</option>
              <option value="Dental">Dental Care</option>
              <option value="Ophthalmology">Ophthalmology</option>
              <option value="Diagnostics">Diagnostics & Pathology</option>
              <option value="Physiotherapy">Physiotherapy & Rehab</option>
              <option value="Home Care">Home Healthcare</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Reward Type *
              </label>
              <select
                value={form.rewardType}
                onChange={(e) => setForm((prev) => ({ ...prev, rewardType: e.target.value as any }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
              >
                <option value="fixed">Fixed Amount (₹ INR)</option>
                <option value="percentage">Percentage Rate (%)</option>
              </select>
            </div>

            <Input
              label={form.rewardType === 'fixed' ? 'Amount (₹) *' : 'Percentage (%) *'}
              type="number"
              required
              step="any"
              value={form.amount}
              onChange={(e) => setForm((prev) => ({ ...prev, amount: e.target.value }))}
              placeholder={form.rewardType === 'fixed' ? 'e.g. 1500' : 'e.g. 10'}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Effective From *
              </label>
              <input
                type="date"
                required
                value={form.effectiveFrom}
                onChange={(e) => setForm((prev) => ({ ...prev, effectiveFrom: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Effective To (Optional)
              </label>
              <input
                type="date"
                value={form.effectiveTo}
                onChange={(e) => setForm((prev) => ({ ...prev, effectiveTo: e.target.value }))}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={() => setIsModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={creating}
              className="bg-[#0D5C53] hover:bg-[#063B35]"
            >
              Save Slab
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

