import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Landmark,
  Clock,
  CheckCircle2,
  AlertTriangle,
  IndianRupee,
  BadgeDollarSign,
  ArrowRight,
  TrendingUp,
  CreditCard,
  Building,
} from 'lucide-react';
import { get } from '../../lib/api';
import { SalesCommission, SalesPayout } from '../../types/sales';
import { formatCurrency, formatDate } from '../../lib/utils';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';

export const Dashboard: React.FC = () => {
  const [commissions, setCommissions] = useState<SalesCommission[]>([]);
  const [payouts, setPayouts] = useState<SalesPayout[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchFinanceData = async () => {
      try {
        setLoading(true);
        const [commRes, payoutRes] = await Promise.all([
          get<{ commissions: SalesCommission[] }>('/commissions?limit=100'),
          get<{ payouts: SalesPayout[] }>('/payouts?limit=50'),
        ]);

        if (commRes.success) setCommissions(commRes.data?.commissions || []);
        if (payoutRes.success) setPayouts(payoutRes.data?.payouts || []);
      } catch (err: any) {
        console.error('Failed to load finance dashboard:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchFinanceData();
  }, []);

  // 1. Pending Approval: commissions with status 'pending' or 'under_review'
  const pendingCommissions = commissions.filter(
    (c) => c.status === 'pending' || c.status === 'under_review'
  );
  const pendingAmount = pendingCommissions.reduce(
    (sum, c) => sum + (c.finalAmount || c.calculatedAmount || 0),
    0
  );

  // 2. Approved (ready to pay): commissions with status 'approved'
  const approvedCommissions = commissions.filter((c) => c.status === 'approved');
  const approvedAmount = approvedCommissions.reduce(
    (sum, c) => sum + (c.finalAmount || c.calculatedAmount || 0),
    0
  );

  // 3. Paid This Month: payouts with status 'paid' within current month
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const paidThisMonthPayouts = payouts.filter((p) => {
    if (p.status !== 'paid') return false;
    const d = p.paymentDate ? new Date(p.paymentDate) : p.updatedAt ? new Date(p.updatedAt) : null;
    return d && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
  });

  const paidThisMonthAmount = paidThisMonthPayouts.reduce(
    (sum, p) => sum + (p.totalAmount || 0),
    0
  );

  // 4. Failed Payouts: payouts with status 'failed'
  const failedPayouts = payouts.filter((p) => p.status === 'failed');
  const failedAmount = failedPayouts.reduce((sum, p) => sum + (p.totalAmount || 0), 0);

  return (
    <DashboardLayout pageTitle="Finance Dashboard">
      <div className="space-y-8 max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold font-heading text-slate-900 tracking-tight">
              Finance & Settlements Overview
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Commission approval queues, liquidity audits, and bank disbursement tracking.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <Link to="/finance/commissions">
              <Button variant="outline" size="sm" className="gap-1.5 text-xs">
                <BadgeDollarSign className="w-3.5 h-3.5 text-[#0D5C53]" />
                <span>Commissions Ledger</span>
              </Button>
            </Link>
            <Link to="/finance/payouts">
              <Button size="sm" className="gap-1.5 bg-[#0D5C53] hover:bg-[#063B35] text-xs">
                <Landmark className="w-3.5 h-3.5" />
                <span>Manage Payouts</span>
              </Button>
            </Link>
          </div>
        </div>

        {/* SUMMARY STAT CARDS (4 cards) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Pending Approval */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-amber-700">
                Pending Approval
              </span>
              <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-amber-600 font-heading">
                {formatCurrency(pendingAmount)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {pendingCommissions.length} commissions awaiting sign-off
              </div>
            </div>
          </div>

          {/* 2. Approved (Ready to Pay) */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Approved (Ready to Pay)
              </span>
              <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-blue-600 font-heading">
                {formatCurrency(approvedAmount)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {approvedCommissions.length} approved for payout batching
              </div>
            </div>
          </div>

          {/* 3. Paid This Month */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-700">
                Paid This Month
              </span>
              <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <IndianRupee className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-emerald-600 font-heading">
                {formatCurrency(paidThisMonthAmount)}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {paidThisMonthPayouts.length} settled batch runs
              </div>
            </div>
          </div>

          {/* 4. Failed Payouts */}
          <div className="p-5 rounded-2xl bg-white border border-slate-200 shadow-xs flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-500 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-red-700">
                Failed Payouts
              </span>
              <div className="w-8 h-8 rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </div>
            </div>
            <div>
              <div className="text-2xl font-bold text-red-600 font-heading">
                {failedPayouts.length}
              </div>
              <div className="text-xs text-slate-500 mt-1">
                {failedAmount > 0 ? formatCurrency(failedAmount) : 'Zero failed transfers'}
              </div>
            </div>
          </div>
        </div>

        {/* TWO SECTION PREVIEWS */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Payout Batches */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Landmark className="w-4 h-4 text-[#0D5C53]" />
                <h3 className="font-bold text-sm text-slate-900 font-heading">
                  Recent Payout Batches
                </h3>
              </div>
              <Link
                to="/finance/payouts"
                className="text-xs font-semibold text-[#0D5C53] hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {payouts.slice(0, 5).map((p) => {
                const partner = typeof p.partnerId === 'object' ? (p.partnerId as any) : null;
                return (
                  <div
                    key={p._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <div className="font-mono font-semibold text-slate-900">{p.payoutRef}</div>
                      <div className="text-slate-500 text-[11px] mt-0.5">
                        {partner?.fullName || 'Sales Partner'} • {p.period}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-slate-900 font-heading">
                        {formatCurrency(p.totalAmount)}
                      </div>
                      <Badge
                        variant={
                          p.status === 'paid'
                            ? 'success'
                            : p.status === 'processing'
                            ? 'primary'
                            : 'neutral'
                        }
                        className="mt-0.5 text-[10px]"
                      >
                        {p.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}
              {payouts.length === 0 && (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No payout batches logged yet.
                </div>
              )}
            </div>
          </div>

          {/* Approved Commissions Ready to Pay */}
          <div className="p-5 bg-white rounded-2xl border border-slate-200 shadow-xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <h3 className="font-bold text-sm text-slate-900 font-heading">
                  Ready for Payout Batching
                </h3>
              </div>
              <Link
                to="/finance/commissions"
                className="text-xs font-semibold text-[#0D5C53] hover:underline flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            <div className="space-y-2.5">
              {approvedCommissions.slice(0, 5).map((c) => {
                const lead = typeof c.leadId === 'object' ? (c.leadId as any) : null;
                const partner = typeof c.partnerId === 'object' ? (c.partnerId as any) : null;
                return (
                  <div
                    key={c._id}
                    className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-mono font-semibold text-[#0D5C53] bg-[#E6F4F1] px-1.5 py-0.5 rounded text-[11px]">
                        {lead?.leadId || 'KM-LEAD'}
                      </span>
                      <div className="text-slate-700 font-medium text-xs mt-1">
                        {partner?.fullName || 'Sales Partner'}
                      </div>
                    </div>

                    <div className="text-right">
                      <div className="font-bold text-slate-900 font-heading">
                        {formatCurrency(c.finalAmount || c.calculatedAmount)}
                      </div>
                      <div className="text-[10px] text-slate-400 mt-0.5">
                        Approved {c.approvedAt ? formatDate(c.approvedAt) : ''}
                      </div>
                    </div>
                  </div>
                );
              })}
              {approvedCommissions.length === 0 && (
                <div className="p-6 text-center text-slate-400 text-xs">
                  No approved commissions awaiting batching.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default Dashboard;

