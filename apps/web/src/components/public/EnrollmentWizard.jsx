'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileSearch,
  GraduationCap,
  Printer,
  Send,
  Sparkles,
  User,
  Users,
  ArrowLeft,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { CambodiaAddressPicker } from '@/components/CambodiaAddressPicker';

import { getApiBase } from '@/lib/api';
import { isValidCambodiaPhone, sanitizeCambodiaPhone } from '@/lib/validators';

const FALLBACK_PROGRAMS = [
  { slug: 'creative-coding', title: { en: 'Creative Coding (Ages 6-10)', km: 'ការសរសេរកូដច្នៃប្រឌិត (អាយុ ៦-១០ ឆ្នាំ)' }, minAge: 6, maxAge: 10 },
  { slug: 'robotics-automation', title: { en: 'Robotics & Automation (Ages 8-14)', km: 'រ៉ូបូត និងស្វ័យប្រវត្តិកម្ម (អាយុ ៨-១៤ ឆ្នាំ)' }, minAge: 8, maxAge: 14 },
  { slug: 'smart-devices-iot', title: { en: 'Smart Devices & IoT (Ages 11-16)', km: 'ឧបករណ៍ឆ្លាតវៃ និង IoT (អាយុ ១១-១៦ ឆ្នាំ)' }, minAge: 11, maxAge: 16 },
  { slug: 'ai-future-tech', title: { en: 'AI & Future Technologies (Ages 13-18)', km: 'បញ្ញាសិប្បនិម្មិត AI (អាយុ ១៣-១៨ ឆ្នាំ)' }, minAge: 13, maxAge: 18 },
];

const GRADE_LEVELS = [
  'Kindergarten',
  'Grade 1', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5', 'Grade 6',
  'Grade 7', 'Grade 8', 'Grade 9', 'Grade 10', 'Grade 11', 'Grade 12',
];

const REVIEW_STEPS = [
  { key: 'submitted', en: 'Submitted', km: 'បានដាក់ពាក្យ' },
  { key: 'under_review', en: 'Under Review', km: 'កំពុងពិនិត្យ' },
  { key: 'interview_scheduled', en: 'Interview Scheduled', km: 'ណាត់សម្ភាសន៍' },
  { key: 'approved', en: 'Approved / Enrolled', km: 'បានអនុម័ត / ចូលរៀន' },
];

const INITIAL_FORM = {
  studentNameEn: '',
  studentNameKm: '',
  gender: 'female',
  dateOfBirth: '',
  nationality: 'Cambodian',
  previousSchool: '',
  programSlug: '',
  programTitle: '',
  gradeApplying: 'Grade 1',
  studyShift: 'full_day',
  branchId: '',
  branchName: '',
  guardianName: '',
  guardianRelationship: 'mother',
  phone: '',
  email: '',
  cambodiaAddress: null,
  notes: '',
};

function calcAge(dobStr) {
  if (!dobStr) return null;
  const dob = new Date(dobStr);
  if (Number.isNaN(dob.getTime())) return null;
  const diff = Date.now() - dob.getTime();
  const age = Math.floor(diff / (365.25 * 24 * 60 * 60 * 1000));
  return age >= 0 && age <= 99 ? age : null;
}

export function EnrollmentWizard({
  initialTab = 'apply',
  initialProgram = '',
  initialShift = '',
  initialBranch = '',
}) {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const isKm = lang === 'km';

  const [activeTab, setActiveTab] = useState(initialTab);
  const [step, setStep] = useState(1);
  const [form, setForm] = useState(() => ({
    ...INITIAL_FORM,
    ...(initialProgram ? { programSlug: initialProgram, programTitle: initialProgram } : {}),
    ...(initialShift && ['morning', 'afternoon', 'full_day', 'weekend'].includes(initialShift)
      ? { studyShift: initialShift }
      : {}),
  }));
  const [programs, setPrograms] = useState(FALLBACK_PROGRAMS);
  const [grades, setGrades] = useState([]);
  const [branches, setBranches] = useState([]);
  const [showStepErrors, setShowStepErrors] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const studentNameEnInvalid = showStepErrors && step === 1 && form.studentNameEn.trim().length < 2;
  const dateOfBirthInvalid = showStepErrors && step === 1 && !form.dateOfBirth;
  const gradeApplyingInvalid = showStepErrors && step === 2 && !form.gradeApplying;
  const guardianNameInvalid = showStepErrors && step === 3 && form.guardianName.trim().length < 2;
  const phoneInvalid = showStepErrors && step === 3 && !isValidCambodiaPhone(form.phone);

  // Status tracker state
  const [trackCode, setTrackCode] = useState('');
  const [trackPhone, setTrackPhone] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');

  useEffect(() => {
    fetch(`${getApiBase()}/public/pages?limit=50`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const items = (res?.data || []).filter(
          (p) => p.template === 'academic_program' || String(p.slug || '').startsWith('programs/')
        );
        if (items.length > 0) {
          setPrograms(items);
        }
      })
      .catch(() => {});

    fetch(`${getApiBase()}/public/branches`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const list = res?.data || [];
        setBranches(list);
        const preferred =
          (initialBranch && list.find((b) => String(b._id) === String(initialBranch))) ||
          list.find((b) => b.isMain) ||
          list[0];
        if (preferred) {
          setForm((prev) => ({
            ...prev,
            branchId: preferred._id,
            branchName: preferred.name?.en || preferred.code,
          }));
        }
      })
      .catch(() => {});

    fetch(`${getApiBase()}/public/grades`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        const list = res?.data || [];
        if (list.length > 0) {
          setGrades(list);
          setForm((prev) => {
            const exists = list.some((g) => (g.name?.en || g.code) === prev.gradeApplying);
            return exists ? prev : { ...prev, gradeApplying: list[0].name?.en || list[0].code };
          });
        }
      })
      .catch(() => {});
  }, []);

  const studentAge = useMemo(() => calcAge(form.dateOfBirth), [form.dateOfBirth]);

  const recommendedProgram = useMemo(() => {
    if (studentAge === null) return null;
    if (studentAge <= 9) return programs[0];
    if (studentAge <= 12) return programs[1] || programs[0];
    if (studentAge <= 15) return programs[2] || programs[1] || programs[0];
    return programs[3] || programs[programs.length - 1];
  }, [studentAge, programs]);

  const setField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const validateStep = (targetStep) => {
    if (targetStep === 1) {
      if (form.studentNameEn.trim().length < 2) {
        toast.error(isKm ? 'សូមបញ្ចូលឈ្មោះសិស្សជាភាសាអង់គ្លេស' : 'Please enter student English name (min 2 chars)');
        return false;
      }
      if (!form.dateOfBirth) {
        toast.error(isKm ? 'សូមជ្រើសរើសថ្ងៃខែឆ្នាំកំណើត' : 'Please select date of birth');
        return false;
      }
    }
    if (targetStep === 2) {
      if (!form.gradeApplying) {
        toast.error(isKm ? 'សូមជ្រើសរើសកម្រិតថ្នាក់ ឬកម្មវិធីសិក្សា' : 'Please select a grade level or program');
        return false;
      }
    }
    if (targetStep === 3) {
      if (form.guardianName.trim().length < 2) {
        toast.error(isKm ? 'សូមបញ្ចូលឈ្មោះអាណាព្យាបាល' : 'Please enter parent / guardian name');
        return false;
      }
      if (form.phone.trim().length < 6) {
        toast.error(isKm ? 'សូមបញ្ចូលលេខទូរស័ព្ទត្រឹមត្រូវ' : 'Please enter a valid Cambodian phone number');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    setShowStepErrors(true);
    if (!validateStep(step)) return;
    setShowStepErrors(false);
    setStep((s) => Math.min(4, s + 1));
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const res = await fetch(`${getApiBase()}/public/enrollments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Submission failed');
      setReceipt(json.data);
      setTrackCode(json.data.applicationCode || '');
      setTrackPhone(form.phone || '');
      toast.success(isKm ? 'បានដាក់ពាក្យស្នើសុំចូលរៀនដោយជោគជ័យ!' : 'Enrollment application submitted!');
    } catch (err) {
      toast.error(err.message || 'Failed to submit application');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTrack = async (e) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackCode.trim() || !trackPhone.trim()) {
      setTrackError(isKm ? 'សូមបញ្ចូលលេខកូដពាក្យសុំ និងលេខទូរស័ព្ទ' : 'Please enter both application code and phone number');
      return;
    }
    setTracking(true);
    try {
      const qs = new URLSearchParams({ code: trackCode.trim().toUpperCase(), phone: trackPhone.trim() });
      const res = await fetch(`${getApiBase()}/public/enrollments/status?${qs.toString()}`);
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Application not found');
      setTrackResult(json.data);
    } catch (err) {
      setTrackError(err.message);
    } finally {
      setTracking(false);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(isKm ? 'បានចម្លងលេខកូដ!' : 'Application code copied!');
  };

  const stepLabels = [
    { num: 1, icon: User, en: 'Student Info', km: 'ព័ត៌មានសិស្ស' },
    { num: 2, icon: GraduationCap, en: 'Program & Shift', km: 'កម្មវិធីសិក្សា' },
    { num: 3, icon: Users, en: 'Guardian & Address', km: 'អាណាព្យាបាល' },
    { num: 4, icon: ClipboardCheck, en: 'Review & Submit', km: 'ពិនិត្យ និងដាក់ពាក្យ' },
  ];

  const activeReviewIndex = REVIEW_STEPS.findIndex((s) => s.key === trackResult?.reviewStatus);

  return (
    <div className="bg-white rounded-3xl border border-slate-200 shadow-[0_14px_45px_rgba(10,37,88,0.08)] overflow-hidden">
      {/* Mode Switcher */}
      <div className="flex flex-wrap border-b border-slate-200 bg-slate-50/70">
        <button
          type="button"
          onClick={() => setActiveTab('apply')}
          className={`flex-1 min-w-[200px] py-4 px-5 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === 'apply'
              ? 'border-[#1d6ef5] text-[#0a2558] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <GraduationCap className="w-4 h-4 text-[#1d6ef5]" />
          {isKm ? 'ពាក្យស្នើសុំចូលរៀនថ្មី' : 'New Student Application'}
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('track')}
          className={`flex-1 min-w-[200px] py-4 px-5 text-sm font-bold flex items-center justify-center gap-2 border-b-2 transition cursor-pointer ${
            activeTab === 'track'
              ? 'border-[#1d6ef5] text-[#0a2558] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <FileSearch className="w-4 h-4 text-[#1d6ef5]" />
          {isKm ? 'តាមដានស្ថានភាពពាក្យសុំ' : 'Track Application Status'}
        </button>
      </div>

      {activeTab === 'apply' ? (
        receipt ? (
          <div className="p-6 sm:p-10 max-w-2xl mx-auto">
            {/* Printable Official Receipt Card */}
            <div className="print-receipt bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-lg text-left">
              {/* Branded Receipt Header */}
              <div className="bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 flex flex-wrap items-center justify-between gap-4 border-b-4 border-[#facc15]">
                <div className="flex items-center gap-3.5">
                  <img
                    src="/images/school-logo.jpg"
                    alt="School Logo"
                    className="w-12 h-12 rounded-xl object-cover border-2 border-[#facc15] bg-white shrink-0"
                  />
                  <div>
                    <div className="text-base sm:text-lg font-extrabold tracking-tight">
                      {isKm ? 'បង្កាន់ដៃចុះឈ្មោះចូលរៀនផ្លូវការ' : 'Official Enrollment Receipt'}
                    </div>
                    <div className="text-xs text-blue-100">
                      {isKm ? 'ប្រព័ន្ធចុះឈ្មោះសិស្សអនឡាញ' : 'Student Admissions & Application Portal'}
                    </div>
                  </div>
                </div>
                <div className="text-left sm:text-right">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-300/40 text-emerald-100 text-[11px] font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {isKm ? 'បានទទួលពាក្យ' : 'Submitted'}
                  </span>
                  <div className="text-[11px] text-blue-100 mt-1">
                    {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                  </div>
                </div>
              </div>

              <div className="p-6 sm:p-8 space-y-6">
                {/* Reference Code Box */}
                <div className="rounded-2xl bg-blue-50/70 border border-blue-200 p-5 text-center">
                  <div className="text-[11px] font-bold uppercase tracking-widest text-slate-500">
                    {isKm ? 'លេខកូដសម្គាល់ពាក្យសុំ' : 'Application Reference Code'}
                  </div>
                  <div className="mt-1.5 flex items-center justify-center gap-2.5">
                    <span className="text-2xl sm:text-3xl font-mono font-extrabold tracking-wider text-[#0a2558]">
                      {receipt.applicationCode}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyCode(receipt.applicationCode)}
                      className="no-print p-2 rounded-lg bg-white border border-blue-200 hover:bg-blue-100 text-[#1d6ef5] transition cursor-pointer"
                      title="Copy reference code"
                    >
                      <Copy className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    {isKm
                      ? 'សូមរក្សាទុកលេខកូដនេះដើម្បីតាមដានស្ថានភាពពាក្យសុំរបស់អ្នក។'
                      : 'Keep this reference code to track your application & interview status.'}
                  </p>
                </div>

                {/* Structured Application Details */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs sm:text-sm">
                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1d6ef5]">
                      {isKm ? 'ព័ត៌មានសិស្ស' : 'Student Information'}
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'ឈ្មោះ (EN)' : 'Name (EN)'}</span>
                      <span className="font-bold text-slate-900 text-right">{receipt.studentName || form.studentNameEn}</span>
                    </div>
                    {form.studentNameKm && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{isKm ? 'ឈ្មោះ (KM)' : 'Name (KM)'}</span>
                        <span className="font-bold text-slate-900 font-khmer text-right">{form.studentNameKm}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'ថ្ងៃកំណើត' : 'Date of Birth'}</span>
                      <span className="font-semibold text-slate-800">{form.dateOfBirth || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'ភេទ' : 'Gender'}</span>
                      <span className="font-semibold text-slate-800 capitalize">{form.gender || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'សញ្ជាតិ' : 'Nationality'}</span>
                      <span className="font-semibold text-slate-800">{form.nationality || '-'}</span>
                    </div>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 space-y-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-[#1d6ef5]">
                      {isKm ? 'កម្មវិធីសិក្សា និងអាណាព្យាបាល' : 'Program & Guardian'}
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'កម្មវិធី' : 'Program'}</span>
                      <span className="font-bold text-slate-900 text-right">{receipt.programTitle || form.programTitle || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'កម្រិតថ្នាក់' : 'Grade'}</span>
                      <span className="font-semibold text-slate-800">{form.gradeApplying || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'វេនសិក្សា' : 'Shift'}</span>
                      <span className="font-semibold text-slate-800 capitalize">{String(form.studyShift || '').replace('_', ' ')}</span>
                    </div>
                    {form.branchName && (
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">{isKm ? 'សាខាសាលា' : 'Campus'}</span>
                        <span className="font-semibold text-slate-800">{form.branchName}</span>
                      </div>
                    )}
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'អាណាព្យាបាល' : 'Guardian'}</span>
                      <span className="font-bold text-slate-900 text-right">{form.guardianName || '-'}</span>
                    </div>
                    <div className="flex justify-between gap-2">
                      <span className="text-slate-500">{isKm ? 'ទូរស័ព្ទ' : 'Phone'}</span>
                      <span className="font-semibold text-slate-800">{form.phone || '-'}</span>
                    </div>
                  </div>
                </div>

                {/* Next Steps & Signature Row */}
                <div className="pt-4 border-t border-dashed border-slate-300 flex flex-wrap items-end justify-between gap-6">
                  <p className="text-[11px] text-slate-500 max-w-sm leading-relaxed">
                    {isKm
                      ? 'សូមយកបង្កាន់ដៃនេះ ឬលេខកូដសម្គាល់ពាក្យសុំមកជាមួយ នៅពេលមកសម្ភាសន៍ និងទស្សនាសាលារៀន។'
                      : 'Please bring this receipt or your reference code when visiting the campus for your admission interview and tour.'}
                  </p>
                  <div className="text-center min-w-[160px]">
                    <div className="h-10 border-b border-slate-300" />
                    <div className="text-[11px] font-bold text-slate-600 mt-1">
                      {isKm ? 'ការិយាល័យចុះឈ្មោះ' : 'Admissions Office'}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons (Hidden when printing) */}
            <div className="no-print mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold transition cursor-pointer shadow-sm"
              >
                <Printer className="w-4 h-4" />
                {isKm ? 'បោះពុម្ពវិក្កយបត្រ' : 'Print Receipt'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('track')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 transition cursor-pointer"
              >
                <FileSearch className="w-4 h-4 text-[#1d6ef5]" />
                {isKm ? 'តាមដានស្ថានភាពឥឡូវ' : 'Track Status Now'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setReceipt(null);
                  setForm(INITIAL_FORM);
                  setStep(1);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-[#1d6ef5] underline ml-1 cursor-pointer"
              >
                {isKm ? 'ដាក់ពាក្យសិស្សម្នាក់ទៀត' : 'Submit Another'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 sm:p-8">
            {/* Step Progress Indicator */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
              {stepLabels.map((s) => {
                const Icon = s.icon;
                const active = step === s.num;
                const done = step > s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => {
                      if (s.num < step) setStep(s.num);
                    }}
                    className={`flex items-center gap-2.5 p-3 rounded-2xl border text-left transition ${
                      active
                        ? 'border-[#1d6ef5] bg-blue-50/70 text-[#0a2558]'
                        : done
                          ? 'border-emerald-200 bg-emerald-50/60 text-emerald-800 cursor-pointer'
                          : 'border-slate-200 bg-slate-50/50 text-slate-400'
                    }`}
                  >
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                        active
                          ? 'bg-[#1d6ef5] text-white'
                          : done
                            ? 'bg-emerald-600 text-white'
                            : 'bg-slate-200 text-slate-500'
                      }`}
                    >
                      {done ? '✓' : <Icon className="w-4 h-4" />}
                    </div>
                    <div className="min-w-0">
                      <div className="text-[10px] font-bold uppercase opacity-70">Step {s.num}</div>
                      <div className="text-xs font-bold truncate">{isKm ? s.km : s.en}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Step 1: Student Info */}
            {step === 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'ឈ្មោះសិស្ស (អក្សរឡាតាំង)' : 'Student Full Name (English)'}{' '}
                    <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={form.studentNameEn}
                    onChange={(e) => setField('studentNameEn', e.target.value)}
                    placeholder="e.g. Sok Dara"
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:ring-2 outline-none ${
                      studentNameEnInvalid
                        ? 'border-rose-500 focus:ring-rose-200 focus:border-rose-500'
                        : 'border-slate-200 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                    }`}
                  />
                  {studentNameEnInvalid && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {isKm ? 'សូមបញ្ចូលឈ្មោះសិស្សជាភាសាអង់គ្លេស' : 'Please enter student English name (min 2 chars)'}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'ឈ្មោះសិស្ស (អក្សរខ្មែរ)' : 'Student Full Name (Khmer)'}
                  </label>
                  <input
                    type="text"
                    value={form.studentNameKm}
                    onChange={(e) => setField('studentNameKm', e.target.value)}
                    placeholder="ឧ. សុខ តារា"
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'ថ្ងៃខែឆ្នាំកំណើត' : 'Date of Birth'} <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={form.dateOfBirth}
                    onChange={(e) => setField('dateOfBirth', e.target.value)}
                    className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:ring-2 outline-none ${
                      dateOfBirthInvalid
                        ? 'border-rose-500 focus:ring-rose-200 focus:border-rose-500'
                        : 'border-slate-200 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                    }`}
                  />
                  {dateOfBirthInvalid && (
                    <p className="text-[11px] text-rose-600 mt-1">
                      {isKm ? 'សូមជ្រើសរើសថ្ងៃខែឆ្នាំកំណើត' : 'Please select date of birth'}
                    </p>
                  )}
                  {studentAge !== null && (
                    <p className="text-[11px] text-[#1d6ef5] font-semibold mt-1 flex items-center gap-1">
                      <Sparkles className="w-3.5 h-3.5" />
                      {isKm ? `អាយុ៖ ${studentAge} ឆ្នាំ` : `Age: ${studentAge} years`}
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'ភេទ' : 'Gender'}
                  </label>
                  <select
                    value={form.gender}
                    onChange={(e) => setField('gender', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                  >
                    <option value="female">{isKm ? 'ស្រី' : 'Female'}</option>
                    <option value="male">{isKm ? 'ប្រុស' : 'Male'}</option>
                    <option value="other">{isKm ? 'ផ្សេងៗ' : 'Other'}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'សញ្ជាតិ' : 'Nationality'}
                  </label>
                  <input
                    type="text"
                    value={form.nationality}
                    onChange={(e) => setField('nationality', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'សាលារៀនមុន (ប្រសិនបើមាន)' : 'Previous School (Optional)'}
                  </label>
                  <input
                    type="text"
                    value={form.previousSchool}
                    onChange={(e) => setField('previousSchool', e.target.value)}
                    placeholder={isKm ? 'ឈ្មោះសាលារៀនចាស់...' : 'Previous school name...'}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                  />
                </div>
              </div>
            )}

            {/* Step 2: Program & Schedule */}
            {step === 2 && (
              <div className="space-y-5">
                {recommendedProgram && (
                  <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 text-xs text-[#0a2558]">
                      <Sparkles className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                      <span>
                        {isKm ? 'កម្មវិធីដែលណែនាំតាមអាយុ៖ ' : 'Recommended for student age: '}
                        <strong>{isKm ? (recommendedProgram.title?.km || recommendedProgram.title?.en) : recommendedProgram.title?.en}</strong>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setForm((prev) => ({
                          ...prev,
                          programSlug: recommendedProgram.slug,
                          programTitle: recommendedProgram.title?.en || recommendedProgram.slug,
                        }))
                      }
                      className="px-3 py-1.5 rounded-lg bg-[#1d6ef5] text-white text-xs font-bold shrink-0 cursor-pointer"
                    >
                      {isKm ? 'ជ្រើសរើស' : 'Select'}
                    </button>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-2">
                    {isKm ? 'ជ្រើសរើសកម្មវិធីសិក្សា / STEM' : 'Select Learning Program'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {programs.map((prog) => {
                      const title = isKm ? (prog.title?.km || prog.title?.en) : prog.title?.en;
                      const selected = form.programSlug === prog.slug;
                      return (
                        <button
                          key={prog.slug}
                          type="button"
                          onClick={() =>
                            setForm((prev) => ({
                              ...prev,
                              programSlug: prog.slug,
                              programTitle: prog.title?.en || prog.slug,
                            }))
                          }
                          className={`p-3.5 rounded-2xl border text-left transition cursor-pointer ${
                            selected
                              ? 'border-[#1d6ef5] bg-blue-50/70 ring-2 ring-[#1d6ef5]/20'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="text-sm font-bold text-[#0a2558]">{title}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5">/{prog.slug}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'កម្រិតថ្នាក់ដែលស្នើសុំ' : 'Grade Level Applying For'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <select
                      value={form.gradeApplying}
                      onChange={(e) => setField('gradeApplying', e.target.value)}
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white focus:ring-2 outline-none ${
                        gradeApplyingInvalid
                          ? 'border-rose-500 focus:ring-rose-200 focus:border-rose-500'
                          : 'border-slate-200 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                      }`}
                    >
                      {grades.length > 0
                        ? grades.map((g) => {
                            const val = g.name?.en || g.code;
                            const label = isKm ? (g.name?.km || g.name?.en || g.code) : (g.name?.en || g.code);
                            return (
                              <option key={g._id || g.code} value={val}>
                                {label} ({g.code})
                              </option>
                            );
                          })
                        : GRADE_LEVELS.map((g) => (
                            <option key={g} value={g}>{g}</option>
                          ))}
                    </select>
                    {gradeApplyingInvalid && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {isKm ? 'សូមជ្រើសរើសកម្រិតថ្នាក់' : 'Please select a grade level'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'វេនសិក្សាដែលចង់បាន' : 'Preferred Study Shift'}
                    </label>
                    <select
                      value={form.studyShift}
                      onChange={(e) => setField('studyShift', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                    >
                      <option value="full_day">{isKm ? 'ពេញមួយថ្ងៃ (Full Day)' : 'Full Day'}</option>
                      <option value="morning">{isKm ? 'ពេលព្រឹក (Morning)' : 'Morning'}</option>
                      <option value="afternoon">{isKm ? 'ពេលរសៀល (Afternoon)' : 'Afternoon'}</option>
                      <option value="weekend">{isKm ? 'ចុងសប្តាហ៍ (Weekend STEM)' : 'Weekend STEM'}</option>
                    </select>
                  </div>
                </div>

                {branches.length > 0 && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1.5">
                      {isKm ? 'ជ្រើសរើសសាខាសាលា' : 'Preferred Campus / Branch'}
                    </label>
                    <select
                      value={form.branchId}
                      onChange={(e) => {
                        const selected = branches.find((b) => b._id === e.target.value);
                        setForm((prev) => ({
                          ...prev,
                          branchId: e.target.value,
                          branchName: selected ? (selected.name?.en || selected.code) : '',
                        }));
                      }}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                    >
                      <option value="">{isKm ? '-- ជ្រើសរើសសាខា --' : '-- Select Campus / Branch --'}</option>
                      {branches.map((b) => (
                        <option key={b._id} value={b._id}>
                          {isKm ? (b.name?.km || b.name?.en || b.code) : (b.name?.en || b.code)}
                          {b.isMain ? (isKm ? ' (សាខាកណ្តាល)' : ' (Main Campus)') : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>
            )}

            {/* Step 3: Guardian & Address */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'ឈ្មោះអាណាព្យាបាល' : 'Parent / Guardian Full Name'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={form.guardianName}
                      onChange={(e) => setField('guardianName', e.target.value)}
                      placeholder="e.g. Chan Sophea"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:ring-2 outline-none ${
                        guardianNameInvalid
                          ? 'border-rose-500 focus:ring-rose-200 focus:border-rose-500'
                          : 'border-slate-200 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                      }`}
                    />
                    {guardianNameInvalid && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {isKm ? 'សូមបញ្ចូលឈ្មោះអាណាព្យាបាល' : 'Please enter parent / guardian name'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'ទំនាក់ទំនងជាមួយសិស្ស' : 'Relationship'}
                    </label>
                    <select
                      value={form.guardianRelationship}
                      onChange={(e) => setField('guardianRelationship', e.target.value)}
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm bg-white focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                    >
                      <option value="mother">{isKm ? 'ម្តាយ' : 'Mother'}</option>
                      <option value="father">{isKm ? 'ឪពុក' : 'Father'}</option>
                      <option value="guardian">{isKm ? 'អាណាព្យាបាល' : 'Legal Guardian'}</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'លេខទូរស័ព្ទទំនាក់ទំនង' : 'Phone Number (Cambodia)'}{' '}
                      <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="tel"
                      inputMode="tel"
                      maxLength={13}
                      value={form.phone}
                      onChange={(e) => setField('phone', sanitizeCambodiaPhone(e.target.value))}
                      placeholder="012345678"
                      className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:ring-2 outline-none ${
                        phoneInvalid
                          ? 'border-rose-500 focus:ring-rose-200 focus:border-rose-500'
                          : 'border-slate-200 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                      }`}
                    />
                    {phoneInvalid && (
                      <p className="text-[11px] text-rose-600 mt-1">
                        {isKm
                          ? 'សូមបញ្ចូលលេខទូរស័ព្ទកម្ពុជាត្រឹមត្រូវ (៩ ឬ ១០ ខ្ទង់ ឧ. 012345678)'
                          : 'Enter a valid Cambodian phone number (9–10 digits, e.g. 012345678)'}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {isKm ? 'អ៊ីមែល (ប្រសិនបើមាន)' : 'Email Address (Optional)'}
                    </label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setField('email', e.target.value)}
                      placeholder="parent@example.com"
                      className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                    />
                  </div>
                </div>

                <CambodiaAddressPicker
                  label={isKm ? 'អាសយដ្ឋានបច្ចុប្បន្ន' : 'Home Address (Cambodia)'}
                  value={form.cambodiaAddress || undefined}
                  onChange={(addr) => setField('cambodiaAddress', addr)}
                  enableGpsLookup={false}
                />

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {isKm ? 'កំណត់ចំណាំបន្ថែម' : 'Additional Notes (Allergies, Learning Goals, etc.)'}
                  </label>
                  <textarea
                    rows={3}
                    value={form.notes}
                    onChange={(e) => setField('notes', e.target.value)}
                    className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
                  />
                </div>
              </div>
            )}

            {/* Step 4: Review */}
            {step === 4 && (
              <div className="space-y-4">
                <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs font-bold uppercase text-slate-400 mb-2">
                      {isKm ? 'ព័ត៌មានសិស្ស' : 'Student Details'}
                    </div>
                    <div className="space-y-1 text-slate-700">
                      <div><strong>{isKm ? 'ឈ្មោះ (EN):' : 'Name (EN):'}</strong> {form.studentNameEn}</div>
                      {form.studentNameKm && <div><strong>{isKm ? 'ឈ្មោះ (KM):' : 'Name (KM):'}</strong> {form.studentNameKm}</div>}
                      <div><strong>{isKm ? 'ថ្ងៃកំណើត:' : 'DOB:'}</strong> {form.dateOfBirth}</div>
                      <div><strong>{isKm ? 'ភេទ:' : 'Gender:'}</strong> {form.gender}</div>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs font-bold uppercase text-slate-400 mb-2">
                      {isKm ? 'កម្មវិធី និងអាណាព្យាបាល' : 'Program & Guardian'}
                    </div>
                    <div className="space-y-1 text-slate-700">
                      <div><strong>{isKm ? 'កម្មវិធី:' : 'Program:'}</strong> {form.programTitle || form.gradeApplying}</div>
                      <div><strong>{isKm ? 'កម្រិតថ្នាក់:' : 'Grade:'}</strong> {form.gradeApplying} ({form.studyShift})</div>
                      {form.branchName && (
                        <div><strong>{isKm ? 'សាខា:' : 'Branch:'}</strong> {form.branchName}</div>
                      )}
                      <div><strong>{isKm ? 'អាណាព្យាបាល:' : 'Guardian:'}</strong> {form.guardianName} ({form.guardianRelationship})</div>
                      <div><strong>{isKm ? 'ទូរស័ព្ទ:' : 'Phone:'}</strong> {form.phone}</div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons */}
            <div className="mt-8 pt-5 border-t border-slate-100 flex items-center justify-between">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() => setStep((s) => s - 1)}
                  className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-200 text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  {isKm ? 'ថយក្រោយ' : 'Back'}
                </button>
              ) : (
                <div />
              )}

              {step < 4 ? (
                <button
                  type="button"
                  onClick={handleNext}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold shadow-sm cursor-pointer"
                >
                  {isKm ? 'បន្ទាប់' : 'Continue'}
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleSubmit}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  <Send className="w-4 h-4" />
                  {submitting
                    ? (isKm ? 'កំពុងបញ្ជូន...' : 'Submitting...')
                    : (isKm ? 'ដាក់ពាក្យស្នើសុំចូលរៀន' : 'Submit Application')}
                </button>
              )}
            </div>
          </div>
        )
      ) : (
        /* Status Tracker Tab */
        <div className="p-6 sm:p-8 max-w-2xl mx-auto">
          <form onSubmit={handleTrack} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="APP-2026-12345"
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm font-mono uppercase focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
            />
            <input
              type="tel"
              inputMode="tel"
              maxLength={13}
              value={trackPhone}
              onChange={(e) => setTrackPhone(sanitizeCambodiaPhone(e.target.value))}
              placeholder={isKm ? 'លេខទូរស័ព្ទ (012...)' : 'Phone (012345678)'}
              className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5] outline-none"
            />
            <button
              type="submit"
              disabled={tracking}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold cursor-pointer disabled:opacity-60"
            >
              <FileSearch className="w-4 h-4" />
              {tracking ? (isKm ? 'កំពុងស្វែងរក...' : 'Checking...') : (isKm ? 'ពិនិត្យស្ថានភាព' : 'Check Status')}
            </button>
          </form>

          {trackError && (
            <div className="mt-4 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
              {trackError}
            </div>
          )}

          {trackResult && (
            <div className="mt-6 p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono font-bold text-[#1d6ef5]">{trackResult.applicationCode}</div>
                  <div className="text-lg font-extrabold text-[#0a2558]">{trackResult.studentName}</div>
                  <div className="text-xs text-slate-500">
                    {trackResult.programTitle} • {trackResult.studyShift}
                  </div>
                </div>
                {trackResult.convertedStudentCode && (
                  <span className="px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
                    {isKm ? 'លេខសម្គាល់សិស្ស៖ ' : 'Student ID: '}{trackResult.convertedStudentCode}
                  </span>
                )}
              </div>

              {['waitlisted', 'rejected'].includes(trackResult.reviewStatus) ? (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-sm font-bold text-amber-800 capitalize">
                  {isKm ? 'ស្ថានភាពបច្ចុប្បន្ន៖ ' : 'Current Status: '} {trackResult.reviewStatus.replace('_', ' ')}
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {REVIEW_STEPS.map((st, idx) => {
                    const reached = activeReviewIndex >= idx;
                    return (
                      <div
                        key={st.key}
                        className={`p-3 rounded-xl border text-center ${
                          reached
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : 'bg-white border-slate-200 text-slate-400'
                        }`}
                      >
                        <div className="text-xs font-extrabold">{reached ? '✓' : idx + 1}</div>
                        <div className="text-xs font-bold mt-1">{isKm ? st.km : st.en}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {trackResult.interviewDate && (
                <div className="flex items-center gap-2 p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs font-bold text-[#0a2558]">
                  <Calendar className="w-4 h-4 text-[#1d6ef5]" />
                  {isKm ? 'ថ្ងៃណាត់សម្ភាសន៍៖ ' : 'Scheduled Interview Date: '}
                  {new Date(trackResult.interviewDate).toLocaleDateString()}
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
