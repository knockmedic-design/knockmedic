import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User,
  Phone,
  MapPin,
  Clock,
  Globe,
  Calendar,
  Building2,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { post } from '../../lib/api';
import { DashboardLayout } from '../../components/layout/DashboardLayout';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { Modal } from '../../components/ui/Modal';
import { toast } from '../../components/ui/Toast';

interface FormData {
  // Step 1
  patientName: string;
  patientPhone: string;
  patientCity: string;
  preferredContactTime: string;
  preferredLanguage: string;
  // Step 2
  serviceCategory: string;
  serviceNotes: string;
  preferredClinic: string;
  preferredDate: string;
  urgency: 'normal' | 'urgent';
  // Step 3
  consentGiven: boolean;
}

interface FormErrors {
  patientName?: string;
  patientPhone?: string;
  serviceCategory?: string;
  consentGiven?: string;
}

const SERVICE_CATEGORIES = [
  { value: 'Diagnostics', label: 'Diagnostics & Pathology' },
  { value: 'Specialist Consultation', label: 'Specialist Consultation' },
  { value: 'Health Checkup', label: 'Preventive Health Checkup' },
  { value: 'Surgery', label: 'Surgery & Procedures' },
  { value: 'Dental', label: 'Dental Care' },
  { value: 'Pharmacy', label: 'Pharmacy & Medications' },
];

const CONTACT_TIMES = [
  { value: 'Any', label: 'Any Time (9 AM - 8 PM)' },
  { value: 'Morning', label: 'Morning (9 AM - 12 PM)' },
  { value: 'Afternoon', label: 'Afternoon (12 PM - 4 PM)' },
  { value: 'Evening', label: 'Evening (4 PM - 8 PM)' },
];

const LANGUAGES = [
  { value: 'Hindi', label: 'Hindi' },
  { value: 'English', label: 'English' },
  { value: 'Other', label: 'Other' },
];

export const GenerateLead: React.FC = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Duplicate detection modal state
  const [duplicateModalOpen, setDuplicateModalOpen] = useState<boolean>(false);
  const [duplicateLeadId, setDuplicateLeadId] = useState<string>('');

  const todayStr = new Date().toISOString().split('T')[0];

  const [formData, setFormData] = useState<FormData>({
    patientName: '',
    patientPhone: '',
    patientCity: '',
    preferredContactTime: 'Any',
    preferredLanguage: 'Hindi',
    serviceCategory: 'Diagnostics',
    serviceNotes: '',
    preferredClinic: '',
    preferredDate: '',
    urgency: 'normal',
    consentGiven: false,
  });

  const [errors, setErrors] = useState<FormErrors>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  // Inline validation logic
  const validateField = (field: keyof FormData, value: any): string | undefined => {
    switch (field) {
      case 'patientName':
        if (!value || String(value).trim().length < 2) {
          return 'Patient full name must be at least 2 characters';
        }
        if (String(value).trim().length > 100) {
          return 'Patient full name must not exceed 100 characters';
        }
        return undefined;

      case 'patientPhone': {
        const clean = String(value).trim().replace(/\D/g, '');
        if (!clean) {
          return 'Patient mobile number is required';
        }
        if (!/^[6-9]\d{9}$/.test(clean)) {
          return 'Please enter a valid 10-digit Indian mobile number starting with 6-9';
        }
        return undefined;
      }

      case 'serviceCategory':
        if (!value || !String(value).trim()) {
          return 'Please select a service category';
        }
        return undefined;

      case 'consentGiven':
        if (!value) {
          return 'Patient consent is required to submit lead';
        }
        return undefined;

      default:
        return undefined;
    }
  };

  const handleBlur = (field: keyof FormData) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    const errorMsg = validateField(field, formData[field]);
    setErrors((prev) => ({ ...prev, [field]: errorMsg }));
  };

  const handleChange = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    if (touched[field]) {
      const errorMsg = validateField(field, value);
      setErrors((prev) => ({ ...prev, [field]: errorMsg }));
    }
  };

  // Step transitions & validation checks
  const isStep1Valid = (): boolean => {
    const nameErr = validateField('patientName', formData.patientName);
    const phoneErr = validateField('patientPhone', formData.patientPhone);
    return !nameErr && !phoneErr;
  };

  const isStep2Valid = (): boolean => {
    const catErr = validateField('serviceCategory', formData.serviceCategory);
    return !catErr;
  };

  const handleNext = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (currentStep === 1) {
      setTouched({ patientName: true, patientPhone: true });
      const nameErr = validateField('patientName', formData.patientName);
      const phoneErr = validateField('patientPhone', formData.patientPhone);
      setErrors((prev) => ({ ...prev, patientName: nameErr, patientPhone: phoneErr }));

      if (nameErr || phoneErr) return;
      setCurrentStep(2);
    } else if (currentStep === 2) {
      setTouched((prev) => ({ ...prev, serviceCategory: true }));
      const catErr = validateField('serviceCategory', formData.serviceCategory);
      setErrors((prev) => ({ ...prev, serviceCategory: catErr }));

      if (catErr) return;
      setCurrentStep(3);
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    }
  };

  // Form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.consentGiven) {
      setErrors((prev) => ({
        ...prev,
        consentGiven: 'Patient verbal consent is required to submit this referral',
      }));
      return;
    }

    setIsSubmitting(true);

    try {
      const payload = {
        patientName: formData.patientName.trim(),
        patientPhone: formData.patientPhone.trim().replace(/\D/g, ''),
        patientCity: formData.patientCity.trim() || undefined,
        preferredContactTime: formData.preferredContactTime || 'Any',
        preferredLanguage: formData.preferredLanguage || 'Hindi',
        serviceCategory: formData.serviceCategory,
        serviceNotes: formData.serviceNotes.trim() || undefined,
        preferredClinic: formData.preferredClinic.trim() || undefined,
        preferredDate: formData.preferredDate || undefined,
        urgency: formData.urgency,
        consentGiven: true,
        consentVersion: 'v1',
      };

      const res = await post<any>('/leads', payload);

      if (res.data?.isDuplicate) {
        setDuplicateLeadId(res.data.existingLeadId || 'Existing Lead');
        setDuplicateModalOpen(true);
        return;
      }

      const generatedId = res.data?.leadId || res.data?._id || '';
      toast.success(`Lead successfully submitted! (ID: ${generatedId})`);
      navigate('/partner/leads');
    } catch (err: any) {
      const msg =
        err.response?.data?.message ||
        err.message ||
        'Failed to submit referral lead. Please review errors.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <DashboardLayout pageTitle="Generate New Lead">
      <div className="max-w-3xl mx-auto space-y-8 animate-fade-in py-2">
        {/* Step Indicator Header */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0D5C53]">
              Step {currentStep} of 3
            </span>
            <span className="text-xs font-semibold text-slate-500">
              {currentStep === 1
                ? 'Patient Information'
                : currentStep === 2
                ? 'Service Request'
                : 'Consent & Review'}
            </span>
          </div>

          {/* Stepper Progress Bar */}
          <div className="relative flex items-center justify-between">
            {/* Connecting line */}
            <div className="absolute left-6 right-6 top-1/2 -translate-y-1/2 h-0.5 bg-slate-200 z-0">
              <div
                className="h-full bg-[#0D5C53] transition-all duration-300"
                style={{ width: `${((currentStep - 1) / 2) * 100}%` }}
              />
            </div>

            {/* Step 1 */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 shadow-xs ${
                  currentStep > 1
                    ? 'bg-[#0D5C53] text-white'
                    : currentStep === 1
                    ? 'bg-[#0D5C53] text-white ring-4 ring-[#E6F4F1]'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                {currentStep > 1 ? <Check className="w-4 h-4" /> : '1'}
              </div>
              <span className="text-[11px] font-semibold text-slate-700 mt-2 hidden sm:block">
                Patient Info
              </span>
            </div>

            {/* Step 2 */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 shadow-xs ${
                  currentStep > 2
                    ? 'bg-[#0D5C53] text-white'
                    : currentStep === 2
                    ? 'bg-[#0D5C53] text-white ring-4 ring-[#E6F4F1]'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                {currentStep > 2 ? <Check className="w-4 h-4" /> : '2'}
              </div>
              <span className="text-[11px] font-semibold text-slate-700 mt-2 hidden sm:block">
                Service Request
              </span>
            </div>

            {/* Step 3 */}
            <div className="relative z-10 flex flex-col items-center">
              <div
                className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-xs transition-all duration-200 shadow-xs ${
                  currentStep === 3
                    ? 'bg-[#0D5C53] text-white ring-4 ring-[#E6F4F1]'
                    : 'bg-white border-2 border-slate-300 text-slate-400'
                }`}
              >
                3
              </div>
              <span className="text-[11px] font-semibold text-slate-700 mt-2 hidden sm:block">
                Consent & Review
              </span>
            </div>
          </div>
        </div>

        {/* STEP 1: Patient Information */}
        {currentStep === 1 && (
          <Card
            title="Step 1 — Patient Information"
            subtitle="Enter patient contact and demographic details for coordination."
            className="border-slate-200 shadow-sm"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Input
                  label="Patient Full Name *"
                  placeholder="e.g. Ramesh Kumar"
                  leftIcon={<User className="w-4 h-4" />}
                  value={formData.patientName}
                  onChange={(e) => handleChange('patientName', e.target.value)}
                  onBlur={() => handleBlur('patientName')}
                  error={touched.patientName ? errors.patientName : undefined}
                  autoFocus
                />

                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Mobile Number *
                  </label>
                  <div className="relative rounded-[10px]">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-500 font-semibold text-xs border-r border-slate-200 pr-2.5 my-2">
                      +91
                    </div>
                    <input
                      type="tel"
                      maxLength={10}
                      placeholder="9876543210"
                      value={formData.patientPhone}
                      onChange={(e) =>
                        handleChange('patientPhone', e.target.value.replace(/\D/g, ''))
                      }
                      onBlur={() => handleBlur('patientPhone')}
                      className={`w-full pl-16 pr-3.5 py-2.5 rounded-[10px] border text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#0D5C53] focus:border-transparent ${
                        touched.patientPhone && errors.patientPhone
                          ? 'border-[#FF5A36] focus:ring-[#FF5A36]'
                          : 'border-[#E2E8F0]'
                      }`}
                    />
                  </div>
                  {touched.patientPhone && errors.patientPhone && (
                    <p className="text-xs text-[#FF5A36] font-medium tracking-tight">
                      {errors.patientPhone}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <Input
                  label="City / Town"
                  placeholder="e.g. Indore"
                  leftIcon={<MapPin className="w-4 h-4" />}
                  value={formData.patientCity}
                  onChange={(e) => handleChange('patientCity', e.target.value)}
                />

                <Select
                  label="Preferred Contact Time"
                  options={CONTACT_TIMES}
                  value={formData.preferredContactTime}
                  onChange={(e) => handleChange('preferredContactTime', e.target.value)}
                />

                <Select
                  label="Preferred Language"
                  options={LANGUAGES}
                  value={formData.preferredLanguage}
                  onChange={(e) => handleChange('preferredLanguage', e.target.value)}
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
                <Button
                  type="submit"
                  disabled={!isStep1Valid()}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Continue to Service Details
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* STEP 2: Service Request */}
        {currentStep === 2 && (
          <Card
            title="Step 2 — Service Request Details"
            subtitle="Specify the medical care requested and any facility preferences."
            className="border-slate-200 shadow-sm"
          >
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleNext();
              }}
              className="space-y-6"
            >
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <Select
                  label="Service Category *"
                  options={SERVICE_CATEGORIES}
                  value={formData.serviceCategory}
                  onChange={(e) => handleChange('serviceCategory', e.target.value)}
                  onBlur={() => handleBlur('serviceCategory')}
                  error={touched.serviceCategory ? errors.serviceCategory : undefined}
                />

                <Input
                  label="Preferred Clinic / Doctor (Optional)"
                  placeholder="e.g. Apollo Diagnostics / Dr. Sharma"
                  leftIcon={<Building2 className="w-4 h-4" />}
                  value={formData.preferredClinic}
                  onChange={(e) => handleChange('preferredClinic', e.target.value)}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
                <Input
                  label="Preferred Appointment Date (Optional)"
                  type="date"
                  min={todayStr}
                  leftIcon={<Calendar className="w-4 h-4" />}
                  value={formData.preferredDate}
                  onChange={(e) => handleChange('preferredDate', e.target.value)}
                />

                {/* Urgency Pill Toggle */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Urgency Level
                  </label>
                  <div className="flex items-center gap-2 p-1 rounded-xl bg-slate-100 border border-slate-200">
                    <button
                      type="button"
                      onClick={() => handleChange('urgency', 'normal')}
                      className={`flex-1 py-1.5 px-3 rounded-[9px] text-xs font-semibold transition-all ${
                        formData.urgency === 'normal'
                          ? 'bg-white text-slate-900 shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Normal (Routine)
                    </button>
                    <button
                      type="button"
                      onClick={() => handleChange('urgency', 'urgent')}
                      className={`flex-1 py-1.5 px-3 rounded-[9px] text-xs font-semibold transition-all ${
                        formData.urgency === 'urgent'
                          ? 'bg-[#FF5A36] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      Urgent (Priority)
                    </button>
                  </div>
                </div>
              </div>

              {/* Service Notes with Live Character Counter */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700">
                    Service Notes & Symptoms (Optional)
                  </label>
                  <span
                    className={`text-[11px] font-mono ${
                      formData.serviceNotes.length > 450
                        ? 'text-red-500 font-bold'
                        : 'text-slate-400'
                    }`}
                  >
                    {formData.serviceNotes.length}/500
                  </span>
                </div>
                <textarea
                  rows={3}
                  maxLength={500}
                  placeholder="Mention primary symptoms, lab tests needed, doctor prescription notes..."
                  value={formData.serviceNotes}
                  onChange={(e) => handleChange('serviceNotes', e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-[10px] border border-[#E2E8F0] text-sm text-slate-900 placeholder:text-slate-400 bg-white transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#0D5C53] focus:border-transparent resize-none"
                />
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleBack}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  Back
                </Button>

                <Button
                  type="submit"
                  disabled={!isStep2Valid()}
                  rightIcon={<ArrowRight className="w-4 h-4" />}
                >
                  Proceed to Review & Consent
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* STEP 3: Consent & Review */}
        {currentStep === 3 && (
          <Card
            title="Step 3 — Review Referral & Confirm Consent"
            subtitle="Verify summary details and record patient verbal authorization."
            className="border-slate-200 shadow-sm"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Review Card Grid */}
              <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/90 space-y-4">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Lead Summary Snapshot
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500">Patient Name:</span>
                    <p className="font-semibold text-slate-900 text-sm mt-0.5">
                      {formData.patientName}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Contact Number:</span>
                    <p className="font-semibold text-slate-900 text-sm mt-0.5 font-mono">
                      +91 {formData.patientPhone}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">City / Region:</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {formData.patientCity || 'Not specified'}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Service Category:</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {formData.serviceCategory}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Preferred Clinic:</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {formData.preferredClinic || 'Any available provider'}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Preferred Date:</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {formData.preferredDate || 'Earliest available'}
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Contact Time:</span>
                    <p className="font-semibold text-slate-900 mt-0.5">
                      {formData.preferredContactTime} ({formData.preferredLanguage})
                    </p>
                  </div>

                  <div>
                    <span className="text-slate-500">Urgency:</span>
                    <p className="font-semibold mt-0.5">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold uppercase ${
                          formData.urgency === 'urgent'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {formData.urgency}
                      </span>
                    </p>
                  </div>
                </div>

                {formData.serviceNotes && (
                  <div className="pt-2 border-t border-slate-200/70 text-xs">
                    <span className="text-slate-500">Clinical Notes:</span>
                    <p className="font-medium text-slate-800 mt-0.5 bg-white p-2.5 rounded-lg border border-slate-200">
                      {formData.serviceNotes}
                    </p>
                  </div>
                )}
              </div>

              {/* Legal Consent Checkbox */}
              <div
                className={`p-4 rounded-xl border transition-all ${
                  errors.consentGiven
                    ? 'border-red-300 bg-red-50/50'
                    : formData.consentGiven
                    ? 'border-[#0D5C53]/40 bg-[#E6F4F1]/40'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={formData.consentGiven}
                    onChange={(e) => {
                      handleChange('consentGiven', e.target.checked);
                      if (e.target.checked) {
                        setErrors((prev) => ({ ...prev, consentGiven: undefined }));
                      }
                    }}
                    className="w-4 h-4 rounded text-[#0D5C53] focus:ring-[#0D5C53] mt-1 shrink-0 accent-[#0D5C53]"
                  />
                  <div className="text-xs text-slate-800 leading-relaxed font-normal">
                    <strong className="text-slate-900 font-semibold block mb-0.5">
                      Mandatory Verbal Consent Confirmation
                    </strong>
                    I confirm that{' '}
                    <span className="font-semibold text-slate-900">
                      {formData.patientName || 'the patient'}
                    </span>{' '}
                    has verbally agreed to be contacted by KnockMedic regarding the
                    requested service, and consents to sharing their information for
                    this purpose.
                  </div>
                </label>

                {errors.consentGiven && (
                  <p className="text-xs text-red-600 font-semibold mt-2 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errors.consentGiven}</span>
                  </p>
                )}
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleBack}
                  disabled={isSubmitting}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                >
                  Back to Service Details
                </Button>

                <Button
                  type="submit"
                  disabled={!formData.consentGiven || isSubmitting}
                  isLoading={isSubmitting}
                  leftIcon={<CheckCircle2 className="w-4 h-4" />}
                >
                  Submit Referral Lead
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>

      {/* Duplicate Detected Warning Modal */}
      <Modal
        isOpen={duplicateModalOpen}
        onClose={() => setDuplicateModalOpen(false)}
        title="Possible Duplicate Detected"
        subtitle="Our system found an existing active referral matching this mobile number."
        maxWidth="md"
        footer={
          <>
            <Button
              variant="secondary"
              onClick={() => {
                setDuplicateModalOpen(false);
                navigate('/partner/leads');
              }}
            >
              View Existing Leads
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setDuplicateModalOpen(false);
                navigate(`/partner/leads/${duplicateLeadId}`);
              }}
            >
              Open Lead Record
            </Button>
          </>
        }
      >
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-2">
          <div className="flex items-center gap-2 font-bold text-amber-800 text-sm">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <span>Active Referral Already Registered</span>
          </div>
          <p>
            Patient phone{' '}
            <strong className="font-mono text-amber-950">
              +91 {formData.patientPhone}
            </strong>{' '}
            is already tied to lead ID{' '}
            <strong className="font-mono text-amber-950">
              {duplicateLeadId}
            </strong>{' '}
            registered within the last 90 days.
          </p>
          <p className="text-amber-700 text-[11px]">
            To prevent duplicate commission accounting, new referrals for active
            leads cannot be duplicated until the prior visit concludes.
          </p>
        </div>
      </Modal>
    </DashboardLayout>
  );
};

export default GenerateLead;

