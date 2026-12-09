import React from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '../../lib/utils';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  description?: React.ReactNode;
  children: React.ReactNode;
  footer?: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  subtitle,
  description,
  children,
  footer,
  maxWidth = 'md',
  size,
  className,
}) => {
  const finalSize = size || maxWidth;
  const finalSubtitle = subtitle || description;

  const maxWidthMap = {
    sm: 'max-w-sm',
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-xl',
    '2xl': 'max-w-2xl',
  };

  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        {/* Backdrop */}
        <Dialog.Overlay className="fixed inset-0 bg-black/50 backdrop-blur-xs z-50 transition-opacity animate-fade-in" />

        {/* Modal Window */}
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto">
          <Dialog.Content
            className={cn(
              'relative w-full bg-white rounded-[20px] border border-[#E2E8F0] shadow-2xl p-6 sm:p-8 transition-all focus:outline-none my-8',
              maxWidthMap[finalSize],
              className
            )}
            style={{ boxShadow: 'var(--shadow-dropdown)' }}
          >
            {/* Close Button */}
            <Dialog.Close
              onClick={onClose}
              className="absolute top-5 right-5 w-8 h-8 rounded-full flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors focus:outline-none"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </Dialog.Close>

            {/* Header */}
            {(title || finalSubtitle) && (
              <div className="mb-6 pr-8">
                {title && (
                  <Dialog.Title className="text-xl font-bold text-slate-900 tracking-tight font-heading">
                    {title}
                  </Dialog.Title>
                )}
                {finalSubtitle && (
                  <Dialog.Description className="text-xs text-slate-500 mt-1 font-normal">
                    {finalSubtitle}
                  </Dialog.Description>
                )}
              </div>
            )}

            {/* Content */}
            <div className="space-y-4">{children}</div>

            {/* Footer */}
            {footer && (
              <div className="mt-8 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                {footer}
              </div>
            )}
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
};

