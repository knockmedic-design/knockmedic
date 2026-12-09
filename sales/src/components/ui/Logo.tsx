import React from 'react';

export interface LogoProps {
  variant?: 'full' | 'mark';
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  alt?: string;
}

const sizeClasses = {
  full: {
    sm: 'h-6 w-auto',
    md: 'h-8 w-auto',
    lg: 'h-11 w-auto',
    xl: 'h-14 w-auto',
  },
  mark: {
    sm: 'h-6 w-6',
    md: 'h-8 w-8',
    lg: 'h-10 w-10',
    xl: 'h-12 w-12',
  },
};

export const Logo: React.FC<LogoProps> = ({
  variant = 'full',
  size = 'md',
  className = '',
  alt = 'KnockMedic',
}) => {
  const src = variant === 'mark' ? '/knockmedic_mark.png' : '/knockmedic_logo.png';
  const sizeClass = sizeClasses[variant][size];

  return (
    <img
      src={src}
      alt={alt}
      className={`object-contain select-none ${sizeClass} ${className}`}
      loading="eager"
    />
  );
};

export default Logo;

