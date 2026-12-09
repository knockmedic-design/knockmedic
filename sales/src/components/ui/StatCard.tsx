import React, { useEffect, useState } from 'react';
import { ArrowUpRight, ArrowDownRight } from 'lucide-react';
import { cn } from '../../lib/utils';
import { Skeleton } from './Skeleton';

export interface StatCardProps {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: number | string;
  prefix?: string;
  suffix?: string;
  trend?: {
    value: number | string;
    isUp?: boolean;
    label?: string;
  };
  isLoading?: boolean;
  className?: string;
}

export const StatCard: React.FC<StatCardProps> = ({
  icon: Icon,
  label,
  value,
  prefix = '',
  suffix = '',
  trend,
  isLoading = false,
  className,
}) => {
  const [displayValue, setDisplayValue] = useState<number | string>(
    typeof value === 'number' ? 0 : value
  );

  // Smooth count up animation for numeric values
  useEffect(() => {
    if (typeof value !== 'number') {
      setDisplayValue(value);
      return;
    }

    const duration = 800; // ms
    const steps = 30;
    const increment = value / steps;
    let current = 0;
    let step = 0;

    const timer = setInterval(() => {
      step++;
      current += increment;
      if (step >= steps) {
        setDisplayValue(value);
        clearInterval(timer);
      } else {
        setDisplayValue(Math.floor(current));
      }
    }, duration / steps);

    return () => clearInterval(timer);
  }, [value]);

  if (isLoading) {
    return <Skeleton variant="stat-card" className={className} />;
  }

  return (
    <div
      className={cn(
        'group p-6 rounded-[16px] bg-white border border-[#E2E8F0] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md cursor-default',
        className
      )}
      style={{ boxShadow: 'var(--shadow-card)' }}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="w-11 h-11 rounded-[12px] bg-[#0D5C53] flex items-center justify-center text-white shadow-xs group-hover:scale-105 transition-transform duration-200">
          <Icon className="w-5 h-5" />
        </div>

        {trend && (
          <div
            className={cn(
              'inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold',
              trend.isUp !== false
                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                : 'bg-red-50 text-red-700 border border-red-200/80'
            )}
          >
            {trend.isUp !== false ? (
              <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
            ) : (
              <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
            )}
            <span>{trend.value}%</span>
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div className="text-3xl font-extrabold text-slate-900 tracking-tight font-heading tabular-nums">
          {prefix}
          {typeof displayValue === 'number'
            ? displayValue.toLocaleString('en-IN')
            : displayValue}
          {suffix}
        </div>
        <div className="text-xs font-medium text-slate-500 uppercase tracking-wider">
          {label}
        </div>
      </div>
    </div>
  );
};

