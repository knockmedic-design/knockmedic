import toastOriginal, { ToastOptions } from 'react-hot-toast';

const defaultOptions: ToastOptions = {
  duration: 4000,
  style: {
    borderRadius: '12px',
    background: '#0A0F0E',
    color: '#ffffff',
    fontSize: '13px',
    fontWeight: '500',
    padding: '12px 16px',
    boxShadow: '0 8px 30px rgba(0, 0, 0, 0.12)',
    border: '1px solid #132623',
  },
};

export const toast = {
  success: (message: string, options?: ToastOptions) =>
    toastOriginal.success(message, {
      ...defaultOptions,
      iconTheme: {
        primary: '#10B981',
        secondary: '#0A0F0E',
      },
      ...options,
    }),

  error: (message: string, options?: ToastOptions) =>
    toastOriginal.error(message, {
      ...defaultOptions,
      iconTheme: {
        primary: '#FF5A36',
        secondary: '#0A0F0E',
      },
      ...options,
    }),

  loading: (message: string, options?: ToastOptions) =>
    toastOriginal.loading(message, {
      ...defaultOptions,
      iconTheme: {
        primary: '#94A3B8',
        secondary: '#0A0F0E',
      },
      ...options,
    }),

  dismiss: (toastId?: string) => toastOriginal.dismiss(toastId),
};

export default toast;

