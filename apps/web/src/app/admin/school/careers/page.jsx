'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  Briefcase,
  Plus,
  SquarePen,
  Trash2,
  Users,
  ExternalLink,
  FileText,
  UserPlus,
  CheckCircle2,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Check,
  Save,
  Loader2,
  UploadCloud,
  Eye,
  Download,
  X,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import {
  createBlock,
  htmlToInitialBlocks,
  blocksToBilingualHtml,
} from '@/components/admin/VisualBlockEditor';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { useDebounce } from '@/hooks/useDebounce';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/lib/format';

const MobilePhoneFrame = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePhoneFrame),
  { ssr: false }
);
const MobilePreviewModal = dynamic(
  () => import('@/components/admin/MobilePreviewFrame').then((m) => m.MobilePreviewModal),
  { ssr: false }
);
const VisualBlockEditor = dynamic(
  () => import('@/components/admin/VisualBlockEditor').then((m) => m.VisualBlockEditor),
  { ssr: false, loading: () => <div className="h-48 rounded-xl bg-slate-100 animate-pulse" /> }
);

const INITIAL_JOB = {
  title: { en: '', km: '' },
  slug: '',
  department: 'stem_robotics',
  employmentType: 'full_time',
  experienceLevel: 'mid',
  location: { en: 'Siem Reap Campus', km: 'សាខាសៀមរាប' },
  salaryRange: '',
  summary: { en: '', km: '' },
  description: { en: '', km: '' },
  requirements: { en: '', km: '' },
  techStackText: 'Python, Arduino, Robotics',
  openings: 1,
  deadline: '',
  coverImage: '',
  isFeatured: false,
  status: 'draft',
};

const DEPARTMENTS = [
  { value: 'stem_robotics', label: 'STEM & Robotics' },
  { value: 'coding_ai', label: 'Coding & AI' },
  { value: 'ict', label: 'ICT & Web Dev' },
  { value: 'science_math', label: 'Science & Math' },
  { value: 'languages', label: 'Languages' },
  { value: 'administration', label: 'Administration' },
  { value: 'other', label: 'Other' },
];

const EMPLOYMENT_TYPES = [
  { value: 'full_time', label: 'Full-time' },
  { value: 'part_time', label: 'Part-time' },
  { value: 'contract', label: 'Contract' },
  { value: 'internship', label: 'Internship' },
];

const EXPERIENCE_LEVELS = [
  { value: 'entry', label: 'Entry Level' },
  { value: 'mid', label: 'Mid Level' },
  { value: 'senior', label: 'Senior' },
  { value: 'lead', label: 'Lead / Head' },
];

const APP_STATUSES = [
  { value: 'submitted', label: 'Submitted', cls: 'bg-blue-50 text-blue-700' },
  { value: 'screening', label: 'Screening', cls: 'bg-indigo-50 text-indigo-700' },
  { value: 'interview_scheduled', label: 'Interview', cls: 'bg-amber-50 text-amber-700' },
  { value: 'demo_teaching', label: 'Demo Teaching', cls: 'bg-purple-50 text-purple-700' },
  { value: 'offered', label: 'Offered', cls: 'bg-emerald-50 text-emerald-700' },
  { value: 'hired', label: 'Hired', cls: 'bg-emerald-100 text-emerald-800' },
  { value: 'rejected', label: 'Rejected', cls: 'bg-rose-50 text-rose-700' },
];

export default function AdminCareersPage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('jobs');
  const [overview, setOverview] = useState(null);

  const [jobs, setJobs] = useState([]);
  const [loadingJobs, setLoadingJobs] = useState(true);
  const [jobSearch, setJobSearch] = useState('');
  const debouncedJobSearch = useDebounce(jobSearch, 300);

  const [editingJob, setEditingJob] = useState(null); // null | 'new' | jobId
  const [step, setStep] = useState(1);
  const [step1Error, setStep1Error] = useState(false);
  const [savingStep, setSavingStep] = useState(false);
  const [jobForm, setJobForm] = useState(INITIAL_JOB);
  const [blocks, setBlocks] = useState([createBlock('content')]);
  const [previewJob, setPreviewJob] = useState(null);
  const [deleteJobTarget, setDeleteJobTarget] = useState(null);

  const [applications, setApplications] = useState([]);
  const [loadingApps, setLoadingApps] = useState(true);
  const [appSearch, setAppSearch] = useState('');
  const debouncedAppSearch = useDebounce(appSearch, 300);
  const [appStatusFilter, setAppStatusFilter] = useState('');
  const [selectedApp, setSelectedApp] = useState(null);
  const [previewAttachment, setPreviewAttachment] = useState(null);
  const [appUpdateForm, setAppUpdateForm] = useState({ status: 'submitted', interviewDate: '', adminNotes: '' });
  const [savingApp, setSavingApp] = useState(false);
  const [deleteAppTarget, setDeleteAppTarget] = useState(null);

  const [errorMsg, setErrorMsg] = useState('');

  const loadOverview = async () => {
    try {
      const res = await adminFetch('/admin/school/careers/overview', { skipCache: true });
      setOverview(res.data);
    } catch {
      // ignore
    }
  };

  const loadJobs = async () => {
    setLoadingJobs(true);
    setErrorMsg('');
    try {
      const res = await adminFetch(
        `/admin/school/careers/jobs?limit=50&q=${encodeURIComponent(debouncedJobSearch)}`,
        { skipCache: true }
      );
      setJobs(res.data || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingJobs(false);
    }
  };

  const loadApplications = async () => {
    setLoadingApps(true);
    setErrorMsg('');
    try {
      const params = new URLSearchParams({ limit: '50' });
      if (debouncedAppSearch) params.set('q', debouncedAppSearch);
      if (appStatusFilter) params.set('status', appStatusFilter);
      const res = await adminFetch(`/admin/school/careers/applications?${params.toString()}`, { skipCache: true });
      setApplications(res.data || []);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setLoadingApps(false);
    }
  };

  useEffect(() => {
    loadOverview();
  }, []);

  useEffect(() => {
    loadJobs();
  }, [debouncedJobSearch]);

  useEffect(() => {
    loadApplications();
  }, [debouncedAppSearch, appStatusFilter]);

  const openCreateJob = () => {
    setEditingJob('new');
    setStep(1);
    setStep1Error(false);
    setJobForm(INITIAL_JOB);
    setBlocks([createBlock('content')]);
  };

  const openEditJob = (job) => {
    setEditingJob(job._id);
    setStep(1);
    setStep1Error(false);
    setJobForm({
      title: job.title || { en: '', km: '' },
      slug: job.slug || '',
      department: job.department || 'stem_robotics',
      employmentType: job.employmentType || 'full_time',
      experienceLevel: job.experienceLevel || 'mid',
      location: job.location || { en: '', km: '' },
      salaryRange: job.salaryRange || '',
      summary: job.summary || { en: '', km: '' },
      description: job.description || { en: '', km: '' },
      requirements: job.requirements || { en: '', km: '' },
      techStackText: (job.techStack || []).join(', '),
      openings: job.openings || 1,
      deadline: job.deadline ? String(job.deadline).slice(0, 10) : '',
      coverImage: job.coverImage || '',
      isFeatured: Boolean(job.isFeatured),
      status: job.status || 'draft',
    });
    setBlocks(
      Array.isArray(job.contentBlocks) && job.contentBlocks.length > 0
        ? job.contentBlocks
        : htmlToInitialBlocks(job.description?.en, job.description?.km)
    );
  };

  const persistJob = async (statusOverride = null) => {
    const serializedDescription = blocksToBilingualHtml(blocks);
    const payload = {
      title: jobForm.title,
      slug: jobForm.slug?.trim() || undefined,
      department: jobForm.department,
      employmentType: jobForm.employmentType,
      experienceLevel: jobForm.experienceLevel,
      location: jobForm.location,
      salaryRange: jobForm.salaryRange,
      summary: jobForm.summary,
      description: serializedDescription,
      contentBlocks: blocks,
      requirements: jobForm.requirements,
      techStack: jobForm.techStackText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      openings: Number(jobForm.openings || 1),
      deadline: jobForm.deadline || null,
      coverImage: jobForm.coverImage || '',
      isFeatured: Boolean(jobForm.isFeatured),
      status: statusOverride || jobForm.status,
    };

    let savedId = editingJob;
    if (editingJob === 'new') {
      const res = await adminFetch('/admin/school/careers/jobs', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      savedId = res.data?._id;
      if (savedId) setEditingJob(savedId);
    } else {
      await adminFetch(`/admin/school/careers/jobs/${editingJob}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      });
    }
    return savedId;
  };

  const saveStep1 = async (advanceToStep2 = false) => {
    if (savingStep) return;
    if (!jobForm.title?.en?.trim()) {
      setStep1Error(true);
      toast.error('Please fill in the English job title');
      return;
    }
    setStep1Error(false);
    setSavingStep(true);
    const wasNew = editingJob === 'new';
    try {
      await persistJob();
      await Promise.all([loadJobs(), loadOverview()]);
      if (advanceToStep2) {
        toast.success('Step 1 saved — continuing to Step 2');
        setStep(2);
      } else {
        toast.success(wasNew ? 'Step 1 saved' : 'Step 1 updated');
      }
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingStep(false);
    }
  };

  const saveFinalJob = async (publishNow = false) => {
    if (savingStep) return;
    setSavingStep(true);
    const wasNew = editingJob === 'new';
    try {
      await persistJob(publishNow ? 'published' : null);
      toast.success(publishNow ? 'Job saved & published live!' : wasNew ? 'Job created' : 'Job updated');
      setEditingJob(null);
      await Promise.all([loadJobs(), loadOverview()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingStep(false);
    }
  };

  const handleDeleteJob = async () => {
    if (!deleteJobTarget) return;
    try {
      await adminFetch(`/admin/school/careers/jobs/${deleteJobTarget._id}`, { method: 'DELETE' });
      toast.success('Job posting deleted');
      setDeleteJobTarget(null);
      await Promise.all([loadJobs(), loadOverview()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const openAppModal = (appDoc) => {
    setSelectedApp(appDoc);
    setAppUpdateForm({
      status: appDoc.status || 'submitted',
      interviewDate: appDoc.interviewDate ? String(appDoc.interviewDate).slice(0, 10) : '',
      adminNotes: appDoc.adminNotes || '',
    });
  };

  const handleSaveApp = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    setSavingApp(true);
    try {
      await adminFetch(`/admin/school/careers/applications/${selectedApp._id}`, {
        method: 'PUT',
        body: JSON.stringify({
          status: appUpdateForm.status,
          interviewDate: appUpdateForm.interviewDate || null,
          adminNotes: appUpdateForm.adminNotes,
        }),
      });
      toast.success('Candidate status updated');
      setSelectedApp(null);
      await Promise.all([loadApplications(), loadOverview()]);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingApp(false);
    }
  };

  const handleConvertTeacher = async (appDoc) => {
    try {
      const res = await adminFetch(`/admin/school/careers/applications/${appDoc._id}/convert-teacher`, {
        method: 'POST',
      });
      toast.success(`Converted to Teacher (${res.data?.teacher?.staffCode || 'Success'})`);
      setSelectedApp(null);
      await Promise.all([loadApplications(), loadOverview()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteApp = async () => {
    if (!deleteAppTarget) return;
    try {
      await adminFetch(`/admin/school/careers/applications/${deleteAppTarget._id}`, { method: 'DELETE' });
      toast.success('Application deleted');
      setDeleteAppTarget(null);
      await Promise.all([loadApplications(), loadOverview()]);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const isPdfUrl = (url = '', name = '') =>
    /\.pdf(\?.*)?$/i.test(url) || /\.pdf$/i.test(name) || String(url).includes('/raw/upload/');

  const getAttachmentUrl = (rawUrl, name = 'document.pdf', download = false) => {
    const resolved = resolveMediaUrl(rawUrl);
    if (String(resolved).includes('res.cloudinary.com') && isPdfUrl(resolved, name)) {
      const qs = new URLSearchParams({ url: resolved, name });
      if (download) qs.set('download', '1');
      return `${getApiBase()}/public/pdf-proxy?${qs.toString()}`;
    }
    if (download && String(resolved).includes('/uploads/')) {
      return `${resolved}${resolved.includes('?') ? '&' : '?'}download=1`;
    }
    return resolved;
  };

  const downloadAttachment = async (rawUrl, filename = 'attachment.pdf') => {
    const url = getAttachmentUrl(rawUrl, filename, true);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error('Download failed');
      const blob = await res.blob();
      const objUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = objUrl;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(objUrl);
    } catch {
      window.open(url, '_blank', 'noopener,noreferrer');
    }
  };

  const serializedPreview = blocksToBilingualHtml(blocks);

  return (
    <AdminShell
      title="Careers & Tech Teacher Hiring"
      subtitle="Manage tech teacher job openings with visual block builder & mobile preview"
      breadcrumb="School Management / Careers"
      actions={
        !editingJob && (
          <div className="flex items-center gap-2">
            <Link
              href="/careers"
              target="_blank"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Public Careers
            </Link>
            <button
              type="button"
              onClick={openCreateJob}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Post Tech Job
            </button>
          </div>
        )
      }
    >
      {editingJob ? (
        /* 2-STEP EDITOR MATCHING /admin/website/contents */
        <div className="space-y-5">
          {/* Top Stepper Bar */}
          <div className="bg-white rounded-2xl border border-slate-200 px-5 py-3.5 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setEditingJob(null)}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" /> Back to Jobs
              </button>
              <span className="h-4 w-px bg-slate-200" />
              <div className="flex items-center gap-2 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition cursor-pointer ${
                    step === 1
                      ? 'bg-[#0a2558] text-white'
                      : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                  }`}
                >
                  {step > 1 ? <Check className="w-3.5 h-3.5" /> : <span>01</span>}
                  <span>Job Settings</span>
                </button>
                <ArrowRight className="w-3.5 h-3.5 text-slate-300" />
                <button
                  type="button"
                  onClick={() => {
                    if (step === 1) saveStep1(true);
                    else setStep(2);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full transition cursor-pointer ${
                    step === 2 ? 'bg-[#0a2558] text-white' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  <span>02</span>
                  <span>Visual Content Editor</span>
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {step === 1 ? (
                <>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveStep1(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-60"
                  >
                    {savingStep ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                    Save Draft
                  </button>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveStep1(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    Next: Content Editor <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveFinalJob(false)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 cursor-pointer disabled:opacity-60"
                  >
                    <Save className="w-3.5 h-3.5" /> Save Changes
                  </button>
                  <button
                    type="button"
                    disabled={savingStep}
                    onClick={() => saveFinalJob(true)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    <UploadCloud className="w-3.5 h-3.5" /> Save &amp; Publish Live
                  </button>
                </>
              )}
            </div>
          </div>

          {step === 1 ? (
            /* STEP 1: BASIC INFORMATION + LIVE MOBILE PREVIEW */
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                noValidate
                onSubmit={(e) => {
                  e.preventDefault();
                  saveStep1(true);
                }}
                className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 space-y-5 shadow-sm"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#0f172a] text-white font-extrabold text-xs flex items-center justify-center shrink-0">
                    01
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">1. Basic Job Information</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure bilingual role titles, tech stack, salary range, and summary before designing the visual job description.
                    </p>
                    <span className="inline-block mt-2 px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700 text-[11px] font-bold">
                      Step 1 of 2
                    </span>
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
                  <ImageUploadField
                    label="Job Cover Image / Hiring Poster"
                    folder="careers"
                    value={jobForm.coverImage}
                    onChange={(coverImage) => setJobForm({ ...jobForm, coverImage })}
                  />
                </div>

                <BilingualInput
                  label="Job Title"
                  required
                  showError={step1Error}
                  placeholderEn="e.g. Robotics & Arduino Instructor"
                  placeholderKm="ឧ. គ្រូបង្រៀនរ៉ូបូត និង Arduino"
                  value={jobForm.title}
                  onChange={(title) => setJobForm({ ...jobForm, title })}
                />

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Department</label>
                    <select
                      value={jobForm.department}
                      onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {DEPARTMENTS.map((d) => (
                        <option key={d.value} value={d.value}>
                          {d.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Employment Type</label>
                    <select
                      value={jobForm.employmentType}
                      onChange={(e) => setJobForm({ ...jobForm, employmentType: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {EMPLOYMENT_TYPES.map((tOpt) => (
                        <option key={tOpt.value} value={tOpt.value}>
                          {tOpt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Experience</label>
                    <select
                      value={jobForm.experienceLevel}
                      onChange={(e) => setJobForm({ ...jobForm, experienceLevel: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      {EXPERIENCE_LEVELS.map((lvl) => (
                        <option key={lvl.value} value={lvl.value}>
                          {lvl.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                    <select
                      value={jobForm.status}
                      onChange={(e) => setJobForm({ ...jobForm, status: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm bg-white"
                    >
                      <option value="draft">Draft</option>
                      <option value="published">Published</option>
                      <option value="closed">Closed</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Salary Range</label>
                    <input
                      type="text"
                      value={jobForm.salaryRange}
                      onChange={(e) => setJobForm({ ...jobForm, salaryRange: e.target.value })}
                      placeholder="$700 - $1,200 / month"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Openings</label>
                    <input
                      type="number"
                      min="1"
                      value={jobForm.openings}
                      onChange={(e) => setJobForm({ ...jobForm, openings: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Deadline</label>
                    <input
                      type="date"
                      value={jobForm.deadline}
                      onChange={(e) => setJobForm({ ...jobForm, deadline: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tech Stack Tags (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={jobForm.techStackText}
                    onChange={(e) => setJobForm({ ...jobForm, techStackText: e.target.value })}
                    placeholder="Python, Arduino, Robotics, AI, IoT"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>

                <BilingualInput
                  label="Campus / Location"
                  value={jobForm.location}
                  onChange={(location) => setJobForm({ ...jobForm, location })}
                />

                <BilingualInput
                  label="Short Summary"
                  multiline
                  placeholderEn="Brief summary shown on the /careers card..."
                  placeholderKm="សេចក្តីសង្ខេបខ្លីៗ..."
                  value={jobForm.summary}
                  onChange={(summary) => setJobForm({ ...jobForm, summary })}
                />

                <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={jobForm.isFeatured}
                    onChange={(e) => setJobForm({ ...jobForm, isFeatured: e.target.checked })}
                  />
                  Feature this position on /careers
                </label>
              </form>

              <div className="lg:col-span-4 sticky top-20">
                <MobilePhoneFrame
                  titleEn={jobForm.title?.en || 'Tech Teacher Role'}
                  titleKm={jobForm.title?.km || ''}
                  excerptEn={jobForm.summary?.en || 'Job summary preview will appear here.'}
                  coverImage={jobForm.coverImage || ''}
                  bodyHtml={serializedPreview?.en || ''}
                  blocks={blocks}
                  categoryLabel={DEPARTMENTS.find((d) => d.value === jobForm.department)?.label || 'STEM'}
                  onEditStep2={() => saveStep1(true)}
                />
              </div>
            </div>
          ) : (
            /* STEP 2: VISUAL BLOCK CONTENT EDITOR (same as /admin/website/contents) */
            <VisualBlockEditor
              blocks={blocks}
              onChange={setBlocks}
              titleEn={jobForm.title?.en}
              titleKm={jobForm.title?.km}
            />
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {/* Overview Stats */}
          {overview && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Open Positions', value: overview.openJobs, tone: 'text-[#1d6ef5]' },
                { label: 'New Applications', value: overview.newApplications, tone: 'text-amber-600' },
                { label: 'Interview / Demo', value: overview.interviewStage, tone: 'text-purple-600' },
                { label: 'Hired Teachers', value: overview.hiredCount, tone: 'text-emerald-600' },
              ].map((stat) => (
                <div key={stat.label} className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
                  <div className="text-xs font-semibold text-slate-500">{stat.label}</div>
                  <div className={`text-2xl font-extrabold mt-1 ${stat.tone}`}>{stat.value ?? 0}</div>
                </div>
              ))}
            </div>
          )}

          {/* Tabs */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
            <button
              type="button"
              onClick={() => setTab('jobs')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === 'jobs' ? 'bg-[#0a2558] text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              <Briefcase className="w-4 h-4" /> Job Postings ({jobs.length})
            </button>
            <button
              type="button"
              onClick={() => setTab('applications')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                tab === 'applications' ? 'bg-[#0a2558] text-white' : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              <Users className="w-4 h-4" /> Candidate Applications ({applications.length})
            </button>
          </div>

          <ErrorBanner message={errorMsg} />

          {/* Tab 1: Job Postings */}
          {tab === 'jobs' && (
            <div className="space-y-4">
              <input
                type="text"
                value={jobSearch}
                onChange={(e) => setJobSearch(e.target.value)}
                placeholder="Search job postings or tech stack..."
                className="w-full max-w-md px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
              />

              {loadingJobs ? (
                <LoadingSkeleton rows={4} />
              ) : jobs.length === 0 ? (
                <EmptyState
                  title="No job postings yet"
                  description="Create your first Tech Teacher job posting to start receiving applications."
                />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-3 font-bold">Role &amp; Tech Stack</th>
                          <th className="px-4 py-3 font-bold">Department</th>
                          <th className="px-4 py-3 font-bold">Applicants</th>
                          <th className="px-4 py-3 font-bold">Status</th>
                          <th className="px-4 py-3 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {jobs.map((job) => (
                          <tr key={job._id} className="hover:bg-slate-50/70">
                            <td className="px-4 py-3">
                              <div className="font-bold text-[#0a2558] flex items-center gap-1.5">
                                {job.isFeatured && <Sparkles className="w-3.5 h-3.5 text-amber-500" />}
                                <span>{job.title?.en}</span>
                              </div>
                              <div className="text-xs text-slate-500 mt-0.5">
                                {(job.techStack || []).slice(0, 4).join(' • ') || job.employmentType}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs text-slate-600">
                              {DEPARTMENTS.find((d) => d.value === job.department)?.label || job.department}
                            </td>
                            <td className="px-4 py-3">
                              <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#1d6ef5] text-xs font-bold">
                                {job.applicationCount || 0}
                              </span>
                            </td>
                            <td className="px-4 py-3">
                              <span
                                className={`px-2.5 py-1 rounded-full text-xs font-bold ${
                                  job.status === 'published'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : job.status === 'closed'
                                      ? 'bg-rose-50 text-rose-700'
                                      : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {job.status}
                              </span>
                            </td>
                            <td className="px-4 py-3 text-right">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  title="View Job Preview"
                                  onClick={() => setPreviewJob(job)}
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-blue-50 hover:border-blue-200 text-blue-600 transition cursor-pointer"
                                >
                                  <Eye className="w-4 h-4" />
                                </button>
                                {job.status === 'published' && (
                                  <Link
                                    href={`/careers/${job.slug}`}
                                    target="_blank"
                                    title="Open Public Job Page"
                                    className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-emerald-50 hover:border-emerald-200 text-emerald-600 transition"
                                  >
                                    <ExternalLink className="w-4 h-4" />
                                  </Link>
                                )}
                                <button
                                  type="button"
                                  title="Edit Job"
                                  onClick={() => openEditJob(job)}
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 transition cursor-pointer"
                                >
                                  <SquarePen className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  title="Delete Job"
                                  onClick={() => setDeleteJobTarget(job)}
                                  className="w-8 h-8 inline-flex items-center justify-center rounded-lg border border-rose-200 bg-white hover:bg-rose-50 text-rose-600 transition cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Candidate Applications */}
          {tab === 'applications' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-3">
                <input
                  type="text"
                  value={appSearch}
                  onChange={(e) => setAppSearch(e.target.value)}
                  placeholder="Search candidate name, email, code, or skill..."
                  className="w-full max-w-sm px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                />
                <select
                  value={appStatusFilter}
                  onChange={(e) => setAppStatusFilter(e.target.value)}
                  className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-sm"
                >
                  <option value="">All Pipeline Stages</option>
                  {APP_STATUSES.map((st) => (
                    <option key={st.value} value={st.value}>
                      {st.label}
                    </option>
                  ))}
                </select>
              </div>

              {loadingApps ? (
                <LoadingSkeleton rows={4} />
              ) : applications.length === 0 ? (
                <EmptyState
                  title="No applications yet"
                  description="Candidate applications submitted on /careers will appear here."
                />
              ) : (
                <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs sm:text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                        <tr>
                          <th className="px-4 py-3 font-bold">Candidate</th>
                          <th className="px-4 py-3 font-bold">Position</th>
                          <th className="px-4 py-3 font-bold">Skills &amp; CV</th>
                          <th className="px-4 py-3 font-bold">Stage</th>
                          <th className="px-4 py-3 font-bold text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {applications.map((appDoc) => {
                          const st = APP_STATUSES.find((s) => s.value === appDoc.status) || APP_STATUSES[0];
                          return (
                            <tr key={appDoc._id} className="hover:bg-slate-50/70">
                              <td className="px-4 py-3">
                                <div className="font-bold text-[#0a2558]">{appDoc.fullName}</div>
                                <div className="text-xs text-slate-500">
                                  {appDoc.applicationCode} • {appDoc.phone}
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs font-semibold text-slate-700">
                                {appDoc.jobId?.title?.en || appDoc.jobTitle}
                                <div className="text-[11px] text-slate-400">
                                  {appDoc.yearsOfExperience || 0} yrs exp
                                </div>
                              </td>
                              <td className="px-4 py-3 text-xs">
                                <div className="text-slate-600">{(appDoc.skills || []).slice(0, 3).join(', ') || '-'}</div>
                                {Array.isArray(appDoc.attachments) && appDoc.attachments.length > 0 ? (
                                  <div className="flex flex-wrap gap-x-2 gap-y-0.5 mt-0.5">
                                    {appDoc.attachments.map((att, idx) => (
                                      <button
                                        key={`${att.url}-${idx}`}
                                        type="button"
                                        onClick={() => setPreviewAttachment({ url: att.url, name: att.name || `File ${idx + 1}` })}
                                        className="inline-flex items-center gap-1 text-[#1d6ef5] font-semibold hover:underline cursor-pointer"
                                      >
                                        <FileText className="w-3 h-3" /> {att.name || `File ${idx + 1}`}
                                      </button>
                                    ))}
                                  </div>
                                ) : (
                                  appDoc.resumeUrl && (
                                    <button
                                      type="button"
                                      onClick={() => setPreviewAttachment({ url: appDoc.resumeUrl, name: `${appDoc.fullName || 'Candidate'}-CV.pdf` })}
                                      className="inline-flex items-center gap-1 text-[#1d6ef5] font-semibold hover:underline mt-0.5 cursor-pointer"
                                    >
                                      <FileText className="w-3 h-3" /> View CV
                                    </button>
                                  )
                                )}
                              </td>
                              <td className="px-4 py-3">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold ${st.cls}`}>
                                  {st.label}
                                </span>
                              </td>
                              <td className="px-4 py-3 text-right space-x-2">
                                <button
                                  type="button"
                                  onClick={() => openAppModal(appDoc)}
                                  className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                                >
                                  Review
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setDeleteAppTarget(appDoc)}
                                  className="p-1.5 rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Candidate Review Modal */}
      {selectedApp && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-200 max-w-xl w-full max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-mono text-[#1d6ef5] font-bold">{selectedApp.applicationCode}</div>
                <h2 className="text-lg font-extrabold text-[#0a2558]">{selectedApp.fullName}</h2>
                <p className="text-xs text-slate-500">
                  {selectedApp.email} • {selectedApp.phone}
                </p>
              </div>
              {selectedApp.convertedTeacherId ? (
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Converted to Teacher
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => handleConvertTeacher(selectedApp)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer"
                >
                  <UserPlus className="w-3.5 h-3.5" /> Convert to Teacher
                </button>
              )}
            </div>

            <div className="bg-slate-50 rounded-xl p-3.5 text-xs space-y-1.5">
              <div>
                <span className="font-bold">Applied Role:</span> {selectedApp.jobId?.title?.en || selectedApp.jobTitle}
              </div>
              <div>
                <span className="font-bold">Specialization:</span> {selectedApp.specialization || '-'} ({selectedApp.yearsOfExperience || 0} yrs)
              </div>
              <div>
                <span className="font-bold">Skills:</span> {(selectedApp.skills || []).join(', ') || '-'}
              </div>
              {selectedApp.portfolioUrl && (
                <div>
                  <span className="font-bold">Portfolio:</span>{' '}
                  <a href={selectedApp.portfolioUrl} target="_blank" rel="noreferrer" className="text-[#1d6ef5] underline">
                    {selectedApp.portfolioUrl}
                  </a>
                </div>
              )}
              {Array.isArray(selectedApp.attachments) && selectedApp.attachments.length > 0 ? (
                <div className="space-y-1.5">
                  <span className="font-bold">Attachments ({selectedApp.attachments.length}):</span>
                  <div className="flex flex-wrap gap-2">
                    {selectedApp.attachments.map((att, idx) => (
                      <div
                        key={`${att.url}-${idx}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200"
                      >
                        <button
                          type="button"
                          onClick={() => setPreviewAttachment({ url: att.url, name: att.name || `File ${idx + 1}` })}
                          className="inline-flex items-center gap-1 text-[#1d6ef5] font-semibold hover:underline cursor-pointer"
                        >
                          <Eye className="w-3 h-3" /> {att.name || `File ${idx + 1}`}
                        </button>
                        <button
                          type="button"
                          onClick={() => downloadAttachment(att.url, att.name || `File-${idx + 1}`)}
                          title="Download file"
                          className="p-0.5 rounded hover:bg-slate-100 text-slate-600 cursor-pointer"
                        >
                          <Download className="w-3 h-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                selectedApp.resumeUrl && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">CV / Resume:</span>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewAttachment({
                          url: selectedApp.resumeUrl,
                          name: `${selectedApp.fullName || 'Candidate'}-CV.pdf`,
                        })
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-[#1d6ef5] font-semibold hover:underline cursor-pointer"
                    >
                      <Eye className="w-3 h-3" /> View CV
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadAttachment(selectedApp.resumeUrl, `${selectedApp.fullName || 'Candidate'}-CV.pdf`)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0a2558] text-white font-semibold hover:bg-[#154296] cursor-pointer"
                    >
                      <Download className="w-3 h-3" /> Download PDF
                    </button>
                  </div>
                )
              )}
              {selectedApp.coverLetter && (
                <div className="pt-1 text-slate-700 whitespace-pre-wrap">{selectedApp.coverLetter}</div>
              )}
              <div className="text-slate-400 pt-1">Applied: {formatDate(selectedApp.createdAt, 'en')}</div>
            </div>

            <form onSubmit={handleSaveApp} className="space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Pipeline Stage</label>
                  <select
                    value={appUpdateForm.status}
                    onChange={(e) => setAppUpdateForm({ ...appUpdateForm, status: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  >
                    {APP_STATUSES.map((st) => (
                      <option key={st.value} value={st.value}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Interview / Demo Date</label>
                  <input
                    type="date"
                    value={appUpdateForm.interviewDate}
                    onChange={(e) => setAppUpdateForm({ ...appUpdateForm, interviewDate: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Admin / Interviewer Notes</label>
                <textarea
                  rows={3}
                  value={appUpdateForm.adminNotes}
                  onChange={(e) => setAppUpdateForm({ ...appUpdateForm, adminNotes: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-sm"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedApp(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 cursor-pointer"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={savingApp}
                  className="px-5 py-2 rounded-xl bg-[#0a2558] text-white text-xs font-bold hover:bg-[#154296] disabled:opacity-60 cursor-pointer"
                >
                  {savingApp ? 'Saving...' : 'Update Candidate'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteJobTarget)}
        title="Delete Job Posting"
        message={`Delete "${deleteJobTarget?.title?.en || ''}"?`}
        onCancel={() => setDeleteJobTarget(null)}
        onConfirm={handleDeleteJob}
      />
      <ConfirmModal
        open={Boolean(deleteAppTarget)}
        title="Delete Application"
        message={`Delete application from "${deleteAppTarget?.fullName || ''}"?`}
        onCancel={() => setDeleteAppTarget(null)}
        onConfirm={handleDeleteApp}
      />

      <MobilePreviewModal
        open={Boolean(previewJob)}
        title={previewJob?.title?.en || 'Job Preview'}
        onClose={() => setPreviewJob(null)}
        titleEn={previewJob?.title?.en || ''}
        titleKm={previewJob?.title?.km || ''}
        excerptEn={previewJob?.summary?.en || ''}
        coverImage={previewJob?.coverImage || ''}
        categoryLabel={DEPARTMENTS.find((d) => d.value === previewJob?.department)?.label || 'STEM'}
        bodyHtml={previewJob?.description?.en || ''}
        blocks={Array.isArray(previewJob?.contentBlocks) && previewJob.contentBlocks.length > 0 ? previewJob.contentBlocks : null}
      />

      {/* Attachment PDF / Image Preview & Download Modal */}
      {previewAttachment && (
        <div
          className="fixed inset-0 z-[70] bg-slate-950/75 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setPreviewAttachment(null)}
        >
          <div
            className="bg-white rounded-2xl border border-slate-200 max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-3.5 border-b border-slate-200 bg-slate-50">
              <div className="flex items-center gap-2 min-w-0">
                <FileText className="w-4 h-4 text-[#1d6ef5] shrink-0" />
                <span className="text-sm font-bold text-[#0a2558] truncate">{previewAttachment.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadAttachment(previewAttachment.url, previewAttachment.name)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <a
                  href={getAttachmentUrl(previewAttachment.url, previewAttachment.name, false)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> Open
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewAttachment(null)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 bg-slate-100 overflow-auto min-h-[60vh] flex items-center justify-center p-2">
              {isPdfUrl(previewAttachment.url, previewAttachment.name) ? (
                <iframe
                  src={getAttachmentUrl(previewAttachment.url, previewAttachment.name, false)}
                  title={previewAttachment.name}
                  className="w-full h-[75vh] rounded-lg bg-white border border-slate-200"
                />
              ) : (
                <img
                  src={resolveMediaUrl(previewAttachment.url)}
                  alt={previewAttachment.name}
                  className="max-w-full max-h-[75vh] rounded-lg shadow-sm object-contain bg-white"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
