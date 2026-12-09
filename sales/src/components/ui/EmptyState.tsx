import React from 'react';
import { cn } from '../../lib/utils';
import { Button } from './Button';

export interface EmptyStateProps {
  title: string;
  subtitle?: string;
  description?: string;
  actionText?: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: React.ReactNode | React.ComponentType<{ className?: string }>;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title,
  subtitle,
  description,
  actionText,
  actionLabel,
  onAction,
  icon,
  className,
}) => {
  const finalSubtitle = subtitle || description;
  const finalActionText = actionText || actionLabel;

  const renderIcon = () => {
    if (!icon) {
      return (
        <svg
          className="w-8 h-8 stroke-current"
          viewBox="0 0 24 24"
          fill="none"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
          <polyline points="10 9 9 9 8 9" />
        </svg>
      );
    }
    if (React.isValidElement(icon)) {
      return icon;
    }
    if (typeof icon === 'function') {
      const IconComp = icon as React.ComponentType<{ className?: string }>;
      return <IconComp className="w-8 h-8 stroke-current" />;
    }
    return icon as React.ReactNode;
  };

  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center p-12 text-center rounded-[16px] border border-dashed border-slate-200 bg-white/60 my-4',
        className
      )}
    >
      <div className="w-16 h-16 rounded-2xl bg-[#E6F4F1] flex items-center justify-center text-[#0D5C53] mb-4 shadow-xs">
        {renderIcon()}
      </div>

      <h4 className="text-base font-bold text-slate-900 tracking-tight font-heading">
        {title}
      </h4>

      {finalSubtitle && (
        <p className="text-xs text-slate-500 mt-1 max-w-sm font-normal">
          {finalSubtitle}
        </p>
      )}

      {finalActionText && onAction && (
        <div className="mt-5">
          <Button size="sm" onClick={onAction}>
            {finalActionText}
          </Button>
        </div>
      )}
    </div>
  );
};

