export type SalesRole =
  | 'sales_partner'
  | 'sales_coordinator'
  | 'sales_manager'
  | 'sales_finance'
  | 'sales_super_admin';

export type LeadStatus =
  | 'submitted'
  | 'verification_pending'
  | 'accepted'
  | 'rejected'
  | 'patient_contacted'
  | 'appointment_scheduled'
  | 'service_completed'
  | 'commission_review'
  | 'approved'
  | 'paid';

export type CommissionStatus =
  | 'pending'
  | 'under_review'
  | 'approved'
  | 'paid'
  | 'reversed'
  | 'clawed_back';

export type PayoutStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'processing'
  | 'paid'
  | 'failed';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: SalesRole | string;
  phone: string;
}

export interface BankDetails {
  accountHolderName?: string;
  accountNumber?: string;
  ifscCode?: string;
  bankName?: string;
  upiId?: string;
  verified?: boolean;
}

export interface SalesProfile {
  _id: string;
  userId: string | User;
  role: SalesRole;
  employeeCode?: string;
  fullName: string;
  phone: string;
  email?: string;
  territory?: string;
  managerId?: string | SalesProfile | null;
  bankDetails?: BankDetails;
  status: 'active' | 'inactive' | 'suspended';
  joinedAt: string;
}

export interface StatusHistoryItem {
  status: string;
  changedBy?: string;
  changedAt: string;
  note?: string;
}

export interface SalesLead {
  _id: string;
  leadId: string;
  partnerId: string | SalesProfile;
  coordinatorId?: string | SalesProfile | null;
  patientName: string;
  patientPhone: string;
  patientCity?: string;
  preferredContactTime?: string;
  preferredLanguage?: string;
  patientDob?: string;
  serviceCategory: string;
  serviceNotes?: string;
  preferredClinic?: string;
  preferredDate?: string;
  urgency: 'normal' | 'urgent';
  consentGiven: boolean;
  status: LeadStatus;
  statusHistory?: StatusHistoryItem[];
  rejectionReason?: string;
  appointmentDate?: string;
  completionVerifiedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CommissionAdjustment {
  amount: number;
  reason?: string;
  adjustedBy?: string;
  adjustedAt: string;
}

export interface SalesCommission {
  _id: string;
  leadId: string | SalesLead;
  partnerId: string | SalesProfile;
  serviceCategory?: string;
  calculatedAmount: number;
  finalAmount: number;
  status: CommissionStatus;
  approvedAt?: string;
  payoutId?: string | SalesPayout | null;
  adjustments?: CommissionAdjustment[];
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SalesPayout {
  _id: string;
  payoutRef: string;
  partnerId: string | SalesProfile;
  period: string; // YYYY-MM
  commissionIds?: string[];
  totalAmount: number;
  status: PayoutStatus;
  paymentMethod: 'bank_transfer' | 'upi';
  utrNumber?: string;
  paymentDate?: string;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface SalesCommissionSlab {
  _id: string;
  slabName: string;
  serviceCategory: string;
  rewardType: 'fixed' | 'percentage';
  amount: number;
  effectiveFrom: string;
  effectiveTo?: string;
  isActive: boolean;
  version: number;
}

export interface DashboardStats {
  totalLeads: number;
  activeLeads: number;
  appointments: number;
  completed: number;
  conversionRate: number;
  pendingEarnings: number;
  approvedEarnings: number;
  paidEarnings: number;
  [key: string]: any;
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  message: string;
}

export interface AuditLogItem {
  _id: string;
  leadId?: string;
  patientName?: string;
  action: string;
  performedByName?: string;
  previousStatus?: string;
  newStatus?: string;
  timestamp: string;
  note?: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  totalPages: number;
}

