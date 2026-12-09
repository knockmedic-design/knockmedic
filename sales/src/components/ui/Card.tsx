import React from 'react';
import { cn } from '../../lib/utils';

export interface CardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'title'> {
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  hoverLift?: boolean;
}

export const Card: React.FC<CardProps> = ({
  title,
  subtitle,
  action,
  hoverLift = false,
  className,
  children,
  ...props
}) => {
  return (
    <div
      className={cn(
        'bg-white border border-[#E2E8F0] rounded-[16px] p-6 transition-all duration-200',
        hoverLift && 'hover:-translate-y-0.5 hover:shadow-md cursor-pointer',
        className
      )}
      style={{
        boxShadow: 'var(--shadow-card)',
      }}
      {...props}
    >
      {(title || subtitle || action) && (
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-100 mb-5">
          <div>
            {title && (
              <h3 className="text-lg font-bold text-slate-900 tracking-tight font-heading">
                {title}
              </h3>
            )}
            {subtitle && (
              <p className="text-xs text-slate-500 mt-0.5 font-normal">
                {subtitle}
              </p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      {children}
    </div>
  );
};
