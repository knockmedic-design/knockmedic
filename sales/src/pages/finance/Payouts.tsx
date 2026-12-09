import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Landmark,
  Plus,
  CheckCircle2,
  Clock,
  ArrowRight,
  Search,
  Check,
  ShieldCheck,
  AlertTriangle,
  FileCheck,
  CreditCard,
  Building,
  User,
} from 'lucide-react';
import { get, post, patch } from '../../lib/api';
import { SalesPayout, SalesProfile, SalesCommission, PayoutStatus } from '../../types/sales';
import { formatCurrency, formatDate, cn } from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { Modal } from '../../components/ui/Modal';
import { Input } from '../../components/ui/Input';
import { toast } from '../../components/ui/Toast';

export const Payouts: React.FC = () => {
  const [payouts, setPayouts] = useState<SalesPayout[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Partners for dropdown
  const [partners, setPartners] = useState<SalesProfile[]>([]);
  const [loadingPartners, setLoadingPartners] = useState<boolean>(false);

  // Approved commissions for selected partner in create modal
  const [partnerCommissions, setPartnerCommissions] = useState<SalesCommission[]>([]);
  const [loadingCommissions, setLoadingCommissions] = useState<boolean>(false);

  // Create Batch Modal State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [selectedPartnerId, setSelectedPartnerId] = useState<string>('');
  const [selectedPeriod, setSelectedPeriod] = useState<string>(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [selectedCommissionIds, setSelectedCommissionIds] = useState<string[]>([]);
  const [batchNotes, setBatchNotes] = useState<string>('');
  const [partnerSearch, setPartnerSearch] = useState<string>('');
  const [submittingCreate, setSubmittingCreate] = useState<boolean>(false);

  // Settle / Mark Paid Modal State
  const [payoutToPay, setPayoutToPay] = useState<SalesPayout | null>(null);
  const [utrNumber, setUtrNumber] = useState<string>('');
  const [paymentDate, setPaymentDate] = useState<string>(
    new Date().toISOString().split('T')[0]
  );
  const [paymentMethod, setPaymentMethod] = useState<'bank_transfer' | 'upi'>('bank_transfer');
  const [settleNotes, setSettleNotes] = useState<string>('');
  const [submittingPay, setSubmittingPay] = useState<boolean>(false);

  const fetchPayouts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await get<{ payouts: SalesPayout[] }>('/payouts?limit=50');
      if (res.success && res.data) {
        setPayouts(res.data.payouts || []);
      }
    } catch (err: any) {
      toast.error('Failed to load payout runs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPayouts();
  }, [fetchPayouts]);

  // Load partners when opening create modal
  const handleOpenCreateModal = async () => {
    setIsCreateModalOpen(true);
    setSelectedPartnerId('');
    setSelectedCommissionIds([]);
    setPartnerCommissions([]);
    setPartnerSearch('');
    setBatchNotes('');

    try {
      setLoadingPartners(true);
      const res = await get<{ profiles: SalesProfile[] }>('/team?role=sales_partner');
      if (res.success && res.data) {
        setPartners(res.data.profiles || []);
      }
    } catch (err: any) {
      toast.error('Failed to load sales partners');
    } finally {
      setLoadingPartners(false);
    }
  };

  // Fetch approved commissions whenever partner changes in create modal
  useEffect(() => {
    if (!selectedPartnerId) {
      setPartnerCommissions([]);
      setSelectedCommissionIds([]);
      return;
    }

    const fetchPartnerComms = async () => {
      try {
        setLoadingCommissions(true);
        const res = await get<{ commissions: SalesCommission[] }>(
          `/commissions?status=approved&limit=100`
        );
        if (res.success && res.data) {
          const all = res.data.commissions || [];
          // Filter to this partner and not already tied to a payout
          const matching = all.filter((c) => {
            const pId = typeof c.partnerId === 'object' ? (c.partnerId as any)?._id : c.partnerId;
            return String(pId) === String(selectedPartnerId) && !c.payoutId;
          });
          setPartnerCommissions(matching);
          // By default, select all available approved commissions
          setSelectedCommissionIds(matching.map((c) => c._id));
        }
      } catch (err: any) {
        console.error('Failed to fetch partner commissions:', err);
      } finally {
        setLoadingCommissions(false);
      }
    };

    fetchPartnerComms();
  }, [selectedPartnerId]);

  // Toggle single commission in create modal
  const toggleCommissionSelect = (id: string) => {
    setSelectedCommissionIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  // Calculate batch total dynamically
  const batchTotalAmount = useMemo(() => {
    return partnerCommissions
      .filter((c) => selectedCommissionIds.includes(c._id))
      .reduce((sum, c) => sum + (c.finalAmount || c.calculatedAmount || 0), 0);
  }, [partnerCommissions, selectedCommissionIds]);

  // Submit new payout batch
  const handleCreateBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPartnerId) {
      toast.error('Please select a partner');
      return;
    }

    if (selectedCommissionIds.length === 0) {
      toast.error('Select at least one approved commission to batch');
      return;
    }

    try {
      setSubmittingCreate(true);
      const res = await post<any>('/payouts', {
        partnerId: selectedPartnerId,
        period: selectedPeriod,
        commissionIds: selectedCommissionIds,
        totalAmount: batchTotalAmount,
        notes: batchNotes.trim() || undefined,
      });

      if (res.success) {
        toast.success('Payout batch created successfully');
        setIsCreateModalOpen(false);
        fetchPayouts();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to create payout batch');
    } finally {
      setSubmittingCreate(false);
    }
  };

  // SECTION 2: Quick Approve Payout Batch
  const handleApproveBatch = async (payoutId: string) => {
    try {
      const res = await patch<any>(`/payouts/${payoutId}`, {
        status: 'approved',
      });
      if (res.success) {
        toast.success('Payout batch approved for disbursement!');
        fetchPayouts();
      }
    } catch (err: any) {
      toast.error('Failed to approve payout batch');
    }
  };

  // Mark Processing action
  const handleMarkProcessing = async (payoutId: string) => {
    try {
      const res = await patch<any>(`/payouts/${payoutId}`, {
        status: 'processing',
      });
      if (res.success) {
        toast.success('Payout moved to Processing queue.');
        fetchPayouts();
      }
    } catch (err: any) {
      toast.error('Failed to update status');
    }
  };

  // Open Settle Modal (Mark Paid)
  const openPayModal = (p: SalesPayout) => {
    setPayoutToPay(p);
    setUtrNumber('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setPaymentMethod('bank_transfer');
    setSettleNotes('');
  };

  // Submit Settle / Mark Paid with UTR and Payment Date
  const handleConfirmPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutToPay) return;

    if (!utrNumber.trim()) {
      toast.error('Please enter the bank UTR / reference number');
      return;
    }

    try {
      setSubmittingPay(true);
      const res = await patch<any>(`/payouts/${payoutToPay._id}`, {
        status: 'paid',
        paymentMethod,
        utrNumber: utrNumber.trim().toUpperCase(),
        paymentDate: new Date(paymentDate).toISOString(),
        notes: settleNotes.trim() || undefined,
      });

      if (res.success) {
        toast.success(`Payout #${payoutToPay.payoutRef} settled. Commissions updated to Paid!`);
        setPayoutToPay(null);
        fetchPayouts();
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to settle payout');
    } finally {
      setSubmittingPay(false);
    }
  };

  // Filter pending approval payouts for SECTION 2
  const pendingApprovalPayouts = payouts.filter(
    (p) => p.status === 'pending_approval' || p.status === 'draft'
  );

  const filteredPartnersList = partners.filter((p) =>
    p.fullName.toLowerCase().includes(partnerSearch.toLowerCase()) ||
    (p.employeeCode && p.employeeCode.toLowerCase().includes(partnerSearch.toLowerCase()))
  );

  return (
    <DashboardLayout pageTitle="Payouts Management">
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* SECTION 2 — QUICK APPROVALS (Prominent Top Section) */}
        {pendingApprovalPayouts.length > 0 && (
          <div className="p-5 bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl border border-amber-200/90 shadow-xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-amber-500 text-white flex items-center justify-center font-bold">
                  <Clock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-amber-950 font-heading">
                    Quick Approvals — Pending Sign-off
                  </h2>
                  <p className="text-[11px] text-amber-800">
                    Payout batches waiting for finance authorization before bank transmission.
                  </p>
                </div>
              </div>

              <span className="text-xs font-bold text-amber-900 bg-amber-200/60 px-2.5 py-1 rounded-full">
                {pendingApprovalPayouts.length} Batches Pending
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {pendingApprovalPayouts.map((batch) => {
                const partner = typeof batch.partnerId === 'object' ? (batch.partnerId as any) : null;

                return (
                  <div
                    key={batch._id}
                    className="p-4 bg-white rounded-xl border border-amber-200 shadow-xs flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-xs text-[#0D5C53] bg-[#E6F4F1] px-1.5 py-0.5 rounded">
                          {batch.payoutRef}
                        </span>
                        <span className="text-xs font-semibold text-slate-800">
                          {partner?.fullName || 'Sales Partner'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-1">
                        Period: {batch.period} • {(batch.commissionIds || []).length} commissions
                      </div>
                      <div className="text-sm font-bold text-slate-900 font-heading mt-1">
                        {formatCurrency(batch.totalAmount)}
                      </div>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => handleApproveBatch(batch._id)}
                      className="bg-[#0D5C53] hover:bg-[#063B35] text-xs h-8 px-3 shrink-0"
                    >
                      <Check className="w-3.5 h-3.5 mr-1" />
                      Approve Payout
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* SECTION 1 — PAYOUT BATCHES */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Card Header & Create Button */}
          <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-lg font-bold font-heading text-slate-900 tracking-tight">
                Disbursement Runs & Payout Batches
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Record bank NEFT/RTGS UTR numbers and track partner settlements.
              </p>
            </div>

            <Button
              onClick={handleOpenCreateModal}
              className="gap-2 bg-[#0D5C53] hover:bg-[#063B35] self-start sm:self-auto text-xs"
            >
              <Plus className="w-4 h-4" />
              Create Payout Batch
            </Button>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600 border-collapse">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] uppercase font-semibold text-slate-500 tracking-wider select-none">
                <tr>
                  <th className="px-6 py-3.5">Payout Ref</th>
                  <th className="px-6 py-3.5">Partner</th>
                  <th className="px-6 py-3.5">Period</th>
                  <th className="px-6 py-3.5 text-right">Total Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5">UTR Number</th>
                  <th className="px-6 py-3.5">Payment Date</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  Array.from({ length: 5 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td colSpan={8} className="px-6 py-4">
                        <div className="h-4 bg-slate-200 rounded w-full animate-shimmer" />
                      </td>
                    </tr>
                  ))
                ) : payouts.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-400">
                      No payout batches created yet. Click "Create Payout Batch" to bundle approved commissions.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => {
                    const partner = typeof p.partnerId === 'object' ? (p.partnerId as any) : null;

                    return (
                      <tr key={p._id} className="hover:bg-slate-50/70 transition-colors">
                        {/* Payout Ref */}
                        <td className="px-6 py-4 font-mono font-bold text-xs text-[#0D5C53]">
                          <span className="bg-[#E6F4F1] px-2 py-1 rounded-[6px]">
                            {p.payoutRef}
                          </span>
                        </td>

                        {/* Partner */}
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

                        {/* Period */}
                        <td className="px-6 py-4 text-xs font-medium text-slate-700">
                          {p.period}
                        </td>

                        {/* Total Amount */}
                        <td className="px-6 py-4 text-xs font-bold text-slate-900 font-heading text-right">
                          {formatCurrency(p.totalAmount)}
                        </td>

                        {/* Status Badge */}
                        <td className="px-6 py-4">
                          <Badge
                            variant={
                              p.status === 'paid'
                                ? 'success'
                                : p.status === 'processing'
                                ? 'primary'
                                : p.status === 'approved'
                                ? 'info'
                                : 'neutral'
                            }
                          >
                            {p.status}
                          </Badge>
                        </td>

                        {/* UTR Number */}
                        <td className="px-6 py-4 font-mono text-xs text-slate-800">
                          {p.utrNumber ? (
                            <span className="bg-slate-100 px-2 py-0.5 rounded">
                              {p.utrNumber}
                            </span>
                          ) : (
                            <span className="text-slate-400 text-xs italic">—</span>
                          )}
                        </td>

                        {/* Payment Date */}
                        <td className="px-6 py-4 text-xs text-slate-500 whitespace-nowrap">
                          {p.paymentDate ? formatDate(p.paymentDate) : '—'}
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-4 text-right">
                          {p.status === 'approved' ? (
                            <Button
                              size="sm"
                              onClick={() => handleMarkProcessing(p._id)}
                              className="bg-blue-600 hover:bg-blue-700 text-white text-xs h-7 px-2.5"
                            >
                              Mark Processing
                            </Button>
                          ) : p.status === 'processing' ? (
                            <Button
                              size="sm"
                              onClick={() => openPayModal(p)}
                              className="bg-[#0D5C53] hover:bg-[#063B35] text-white text-xs h-7 px-2.5"
                            >
                              Mark Paid
                            </Button>
                          ) : p.status === 'paid' ? (
                            <span className="text-xs text-emerald-700 font-semibold inline-flex items-center gap-1">
                              <ShieldCheck className="w-3.5 h-3.5" /> Disbursed
                            </span>
                          ) : (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleApproveBatch(p._id)}
                              className="text-xs h-7 px-2.5"
                            >
                              Approve
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* CREATE PAYOUT BATCH MODAL */}
        <Modal
          isOpen={isCreateModalOpen}
          onClose={() => setIsCreateModalOpen(false)}
          title="Create Partner Payout Batch"
          description="Bundle approved commissions for direct bank settlement"
          size="lg"
        >
          <form onSubmit={handleCreateBatch} className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Partner Searchable Selector */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Select Partner *
                </label>
                <div className="space-y-1.5">
                  <input
                    type="text"
                    placeholder="Search partner by name or code..."
                    value={partnerSearch}
                    onChange={(e) => setPartnerSearch(e.target.value)}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                  />
                  <select
                    required
                    value={selectedPartnerId}
                    onChange={(e) => setSelectedPartnerId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                  >
                    <option value="">-- Choose Sales Partner --</option>
                    {filteredPartnersList.map((part) => (
                      <option key={part._id} value={part._id}>
                        {part.fullName} {part.employeeCode ? `(${part.employeeCode})` : ''} - {part.territory || 'Partner'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Month-Year Picker */}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payout Period (Month - Year) *
                </label>
                <input
                  type="month"
                  required
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53] h-10"
                />
              </div>
            </div>

            {/* Approved Commissions Checkbox List */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-semibold text-slate-800">
                  Approved Commissions Available to Settle
                </label>
                <span className="text-xs font-bold text-[#0D5C53]">
                  Selected Total: {formatCurrency(batchTotalAmount)}
                </span>
              </div>

              {loadingCommissions ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-slate-200 rounded-xl bg-slate-50">
                  Loading partner commissions...
                </div>
              ) : !selectedPartnerId ? (
                <div className="p-6 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl bg-slate-50">
                  Select a sales partner to view approved commissions.
                </div>
              ) : partnerCommissions.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500 border border-dashed border-slate-200 rounded-xl bg-slate-50">
                  No approved commissions found for this partner.
                </div>
              ) : (
                <div className="max-h-52 overflow-y-auto space-y-2 border border-slate-200 rounded-xl p-3 bg-slate-50/50">
                  {partnerCommissions.map((comm) => {
                    const lead = typeof comm.leadId === 'object' ? (comm.leadId as any) : null;
                    const leadIdStr = lead?.leadId || 'KM-LEAD';
                    const isChecked = selectedCommissionIds.includes(comm._id);
                    const amount = comm.finalAmount || comm.calculatedAmount || 0;

                    return (
                      <label
                        key={comm._id}
                        className={cn(
                          'flex items-center justify-between p-2.5 rounded-lg border text-xs cursor-pointer transition-all',
                          isChecked
                            ? 'bg-white border-[#0D5C53]/40 shadow-xs'
                            : 'bg-white/60 border-slate-200 hover:bg-white'
                        )}
                      >
                        <div className="flex items-center gap-2.5">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => toggleCommissionSelect(comm._id)}
                            className="rounded border-slate-300 text-[#0D5C53] focus:ring-[#0D5C53]"
                          />
                          <div>
                            <span className="font-mono font-semibold text-[#0D5C53]">
                              {leadIdStr}
                            </span>
                            <span className="text-slate-400 ml-1.5">•</span>
                            <span className="text-slate-700 ml-1.5">
                              {comm.serviceCategory || lead?.serviceCategory || 'Consultation'}
                            </span>
                          </div>
                        </div>

                        <span className="font-bold text-slate-900 font-heading">
                          {formatCurrency(amount)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Notes */}
            <Input
              label="Batch Notes (Optional)"
              value={batchNotes}
              onChange={(e) => setBatchNotes(e.target.value)}
              placeholder="e.g. November 2026 Regular Partner Settlement Run"
            />

            {/* Total Auto-calculated Summary */}
            <div className="p-3.5 rounded-xl bg-[#E6F4F1] border border-[#0D5C53]/20 flex items-center justify-between">
              <span className="text-xs font-semibold text-[#0D5C53]">
                Total Batch Disbursement:
              </span>
              <span className="text-lg font-bold text-[#063B35] font-heading">
                {formatCurrency(batchTotalAmount)}
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setIsCreateModalOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                size="sm"
                loading={submittingCreate}
                disabled={selectedCommissionIds.length === 0}
                className="bg-[#0D5C53] hover:bg-[#063B35]"
              >
                Create Payout Batch ({selectedCommissionIds.length})
              </Button>
            </div>
          </form>
        </Modal>

        {/* SETTLE / MARK PAID MODAL */}
        <Modal
          isOpen={Boolean(payoutToPay)}
          onClose={() => setPayoutToPay(null)}
          title={payoutToPay ? `Mark Paid: ${payoutToPay.payoutRef}` : 'Disburse Payout'}
          description="Log bank transaction UTR reference number to finalize settlement"
          size="md"
        >
          {payoutToPay && (
            <form onSubmit={handleConfirmPaid} className="space-y-4">
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-slate-500">Gross Settlement:</span>
                  <span className="font-bold text-[#0D5C53] font-heading text-sm">
                    {formatCurrency(payoutToPay.totalAmount)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Commissions Count:</span>
                  <span className="font-medium text-slate-800">
                    {(payoutToPay.commissionIds || []).length} items
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as any)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                >
                  <option value="bank_transfer">Direct Bank Transfer (NEFT / RTGS / IMPS)</option>
                  <option value="upi">UPI Disbursement</option>
                </select>
              </div>

              <Input
                label="Bank Reference / UTR Number *"
                required
                value={utrNumber}
                onChange={(e) => setUtrNumber(e.target.value.toUpperCase())}
                placeholder="e.g. CMS29482910394"
              />

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Disbursement Date *
                </label>
                <input
                  type="date"
                  required
                  value={paymentDate}
                  onChange={(e) => setPaymentDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Settlement Remarks (Optional)
                </label>
                <textarea
                  rows={2}
                  value={settleNotes}
                  onChange={(e) => setSettleNotes(e.target.value)}
                  placeholder="Optional bank transfer reference or reconciliation notes..."
                  className="w-full px-3 py-2 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#0D5C53]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setPayoutToPay(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  loading={submittingPay}
                  className="bg-[#0D5C53] hover:bg-[#063B35] text-white"
                >
                  Confirm & Mark Settled
                </Button>
              </div>
            </form>
          )}
        </Modal>
      </div>
    </DashboardLayout>
  );
};

export default Payouts;

