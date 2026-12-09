import React from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost' | 'outline';
  size?: 'sm' | 'md' | 'lg';
  isLoading?: boolean;
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = 'primary',
      size = 'md',
      isLoading = false,
      loading = false,
      disabled,
      leftIcon,
      rightIcon,
      children,
      ...props
    },
    ref
  ) => {
    const showLoading = isLoading || loading;
    const base =
      'inline-flex items-center justify-center font-semibold tracking-wide transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 disabled:opacity-50 disabled:pointer-events-none disabled:cursor-not-allowed select-none active:scale-[0.98]';

    const variants = {
      primary:
        'bg-[#0D5C53] text-white hover:bg-[#063B35] focus:ring-[#0D5C53] hover:scale-[1.01] shadow-sm hover:shadow-md border border-transparent',
      secondary:
        'bg-white text-[#0D5C53] border border-[#0D5C53]/30 hover:bg-[#E6F4F1]/60 focus:ring-[#0D5C53] hover:scale-[1.01] shadow-xs',
      outline:
        'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 hover:text-slate-900 focus:ring-slate-300 shadow-xs',
      danger:
        'bg-[#FF5A36] text-white hover:bg-[#E04322] focus:ring-[#FF5A36] hover:scale-[1.01] shadow-sm hover:shadow-md border border-transparent',
      ghost:
        'bg-transparent text-slate-700 hover:text-[#0D5C53] hover:bg-[#E6F4F1]/50 focus:ring-slate-300 border border-transparent',
    };

    const sizes = {
      sm: 'text-xs px-3 py-1.5 rounded-[8px] gap-1.5 h-8',
      md: 'text-sm px-4 py-2 rounded-[10px] gap-2 h-10',
      lg: 'text-base px-6 py-2.5 rounded-[12px] gap-2.5 h-12',
    };

    return (
      <button
        ref={ref}
        className={cn(base, variants[variant], sizes[size], className)}
        disabled={disabled || showLoading}
        {...props}
      >
        {showLoading ? (
          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
        ) : (
          leftIcon && <span className="shrink-0">{leftIcon}</span>
        )}
        <span>{children}</span>
        {!showLoading && rightIcon && <span className="shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

Button.displayName = 'Button';
