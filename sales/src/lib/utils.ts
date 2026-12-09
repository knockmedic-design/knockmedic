import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { format, formatDistanceToNow, isValid, parseISO } from 'date-fns';
import { LeadStatus, SalesRole } from '../types/sales';

/**
 * Merges Tailwind classes conditionally
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/**
 * Format currency to Indian Rupee (INR)
 * e.g. 1250 -> '₹1,250'
 */
export function formatCurrency(amount: number | string | undefined | null): string {
  const num = typeof amount === 'number' ? amount : Number(amount) || 0;
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(num);
}

/**
 * Format date to standard format (e.g. 'Nov 4, 2026')
 */
export function formatDate(date: string | number | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    if (!isValid(d)) return '-';
    return format(d, 'MMM d, yyyy');
  } catch {
    return '-';
  }
}

/**
 * Format relative time (e.g. '2 hours ago')
 */
export function formatRelativeTime(date: string | number | Date | null | undefined): string {
  if (!date) return '-';
  try {
    const d = typeof date === 'string' ? parseISO(date) : new Date(date);
    if (!isValid(d)) return '-';
    return formatDistanceToNow(d, { addSuffix: true });
  } catch {
    return '-';
  }
}

/**
 * Mask phone number (e.g. '9876543210' -> '98765•••••')
 */
export function maskPhone(phone: string | undefined | null): string {
  if (!phone) return '-';
  const clean = phone.replace(/\D/g, '');
  if (clean.length < 5) return phone;
  return clean.slice(0, 5) + '•••••';
}

/**
 * Mask name (e.g. 'Rahul Sharma' -> 'Rahul S.', 'Rahul' -> 'Rahul')
 */
export function maskName(name: string | undefined | null): string {
  if (!name) return '-';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  const first = parts[0];
  const lastInitial = parts[parts.length - 1].charAt(0).toUpperCase();
  return `${first} ${lastInitial}.`;
}

/**
 * Returns color badge styling classes for each lead status
 */
export function getStatusColor(status: LeadStatus | string): string {
  switch (status) {
    case 'submitted':
      return 'bg-slate-100 text-slate-700 border-slate-200';
    case 'verification_pending':
      return 'bg-amber-50 text-amber-700 border-amber-200';
    case 'accepted':
      return 'bg-blue-50 text-blue-700 border-blue-200';
    case 'rejected':
      return 'bg-red-50 text-red-700 border-red-200';
    case 'patient_contacted':
      return 'bg-indigo-50 text-indigo-700 border-indigo-200';
    case 'appointment_scheduled':
      return 'bg-purple-50 text-purple-700 border-purple-200';
    case 'service_completed':
      return 'bg-teal-50 text-teal-700 border-teal-200';
    case 'commission_review':
      return 'bg-orange-50 text-orange-700 border-orange-200';
    case 'approved':
      return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    case 'paid':
      return 'bg-green-100 text-green-800 border-green-300';
    default:
      return 'bg-gray-100 text-gray-700 border-gray-200';
  }
}

/**
 * Human readable label for each lead status
 */
export function getStatusLabel(status: LeadStatus | string): string {
  switch (status) {
    case 'submitted':
      return 'Submitted';
    case 'verification_pending':
      return 'Verification Pending';
    case 'accepted':
      return 'Accepted';
    case 'rejected':
      return 'Rejected';
    case 'patient_contacted':
      return 'Patient Contacted';
    case 'appointment_scheduled':
      return 'Appointment Scheduled';
    case 'service_completed':
      return 'Service Completed';
    case 'commission_review':
      return 'Commission Review';
    case 'approved':
      return 'Approved';
    case 'paid':
      return 'Paid';
    default:
      return status ? status.replace(/_/g, ' ') : '-';
  }
}

/**
 * Human readable role label
 */
export function getRoleLabel(role: SalesRole | string): string {
  switch (role) {
    case 'sales_partner':
      return 'Sales Partner';
    case 'sales_coordinator':
      return 'Sales Coordinator';
    case 'sales_manager':
      return 'Sales Manager';
    case 'sales_finance':
      return 'Finance Officer';
    case 'sales_super_admin':
      return 'Super Admin';
    default:
      return role ? role.replace(/_/g, ' ') : '-';
  }
}

