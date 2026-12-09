import React from 'react';
import { cn, getStatusLabel } from '../../lib/utils';
import { LeadStatus } from '../../types/sales';

export type BadgeVariant =
  | 'submitted'
  | 'verification_pending'
  | 'accepted'
  | 'rejected'
  | 'patient_contacted'
  | 'appointment_scheduled'
  | 'service_completed'
  | 'commission_review'
  | 'approved'
  | 'paid'
  | 'default'
  | 'neutral'
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | string;

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  status?: LeadStatus | string;
  variant?: BadgeVariant;
  children?: React.ReactNode;
  showDot?: boolean;
}

export const Badge: React.FC<BadgeProps> = ({
  status,
  variant,
  children,
  showDot = true,
  className,
  ...props
}) => {
  const configs: Record<string, { pill: string; dot: string }> = {
    submitted: {
      pill: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
    },
    verification_pending: {
      pill: 'bg-amber-50 text-amber-800 border-amber-200/90',
      dot: 'bg-amber-500',
    },
    accepted: {
      pill: 'bg-[#E6F4F1] text-[#0D5C53] border-[#0D5C53]/25',
      dot: 'bg-[#0D5C53]',
    },
    rejected: {
      pill: 'bg-red-50 text-red-700 border-red-200/90',
      dot: 'bg-red-500',
    },
    patient_contacted: {
      pill: 'bg-blue-50 text-blue-700 border-blue-200/90',
      dot: 'bg-blue-500',
    },
    appointment_scheduled: {
      pill: 'bg-purple-50 text-purple-700 border-purple-200/90',
      dot: 'bg-purple-500',
    },
    service_completed: {
      pill: 'bg-emerald-50 text-emerald-800 border-emerald-200/90',
      dot: 'bg-emerald-500',
    },
    commission_review: {
      pill: 'bg-orange-50 text-orange-800 border-orange-200/90',
      dot: 'bg-orange-500',
    },
    approved: {
      pill: 'bg-green-50 text-green-800 border-green-200/90',
      dot: 'bg-green-600',
    },
    paid: {
      pill: 'bg-emerald-100/90 text-[#063B35] border-emerald-300',
      dot: 'bg-[#063B35]',
    },
    default: {
      pill: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
    },
    neutral: {
      pill: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
    },
    primary: {
      pill: 'bg-[#E6F4F1] text-[#0D5C53] border-[#0D5C53]/25',
      dot: 'bg-[#0D5C53]',
    },
    secondary: {
      pill: 'bg-slate-100 text-slate-700 border-slate-200',
      dot: 'bg-slate-500',
    },
    success: {
      pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      dot: 'bg-emerald-500',
    },
    warning: {
      pill: 'bg-amber-50 text-amber-700 border-amber-200',
      dot: 'bg-amber-500',
    },
    danger: {
      pill: 'bg-red-50 text-red-700 border-red-200',
      dot: 'bg-red-500',
    },
    info: {
      pill: 'bg-blue-50 text-blue-700 border-blue-200',
      dot: 'bg-blue-500',
    },
  };

  const rawKey = (status || variant || 'default').toString().toLowerCase();
  const style = configs[rawKey] || configs.default;
  const label = children || (status ? getStatusLabel(status as LeadStatus) : '');

  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border uppercase tracking-wider select-none shrink-0',
        style.pill,
        className
      )}
      {...props}
    >
      {showDot && (
        <span className={cn('w-1.5 h-1.5 rounded-full shrink-0', style.dot)} />
      )}
      <span>{label}</span>
    </span>
  );
};
