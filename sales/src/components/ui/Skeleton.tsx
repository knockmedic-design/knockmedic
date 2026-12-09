import React from 'react';
import { cn } from '../../lib/utils';

export interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circle' | 'card' | 'stat-card';
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className,
  variant = 'text',
  ...props
}) => {
  if (variant === 'circle') {
    return (
      <div
        className={cn('w-10 h-10 rounded-full animate-shimmer shrink-0', className)}
        {...props}
      />
    );
  }

  if (variant === 'stat-card') {
    return (
      <div
        className={cn(
          'p-5 rounded-[16px] bg-white border border-[#E2E8F0] space-y-3',
          className
        )}
        style={{ boxShadow: 'var(--shadow-card)' }}
        {...props}
      >
        <div className="flex items-center justify-between">
          <div className="w-10 h-10 rounded-xl animate-shimmer" />
          <div className="w-14 h-5 rounded-full animate-shimmer" />
        </div>
        <div className="w-24 h-7 rounded-md animate-shimmer" />
        <div className="w-32 h-4 rounded-md animate-shimmer" />
      </div>
    );
  }

  if (variant === 'card') {
    return (
      <div
        className={cn(
          'p-6 rounded-[16px] bg-white border border-[#E2E8F0] space-y-4',
          className
        )}
        style={{ boxShadow: 'var(--shadow-card)' }}
        {...props}
      >
        <div className="w-1/3 h-5 rounded-md animate-shimmer" />
        <div className="w-full h-24 rounded-lg animate-shimmer" />
        <div className="w-2/3 h-4 rounded-md animate-shimmer" />
      </div>
    );
  }

  // text variant (default)
  return (
    <div
      className={cn('h-4 rounded-md animate-shimmer w-full', className)}
      {...props}
    />
  );
};

