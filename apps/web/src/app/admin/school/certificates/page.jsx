'use client';

import { useEffect, useState } from 'react';
import {
  Award,
  Plus,
  SquarePen,
  Trash2,
  Printer,
  Download,
  X,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { SearchableStudentSelect } from '@/components/admin/SearchableStudentSelect';
import { CertificateCanvas } from '@/components/admin/CertificateCanvas';
import {
  ConfirmModal,
  LoadingSkeleton,
  ErrorBanner,
  EmptyState,
} from '@/components/admin/AdminUi';
import { adminFetch, getApiBase } from '@/lib/api';
import { downloadCertificatePdf } from '@/lib/certificatePdf';
import { downloadCsv } from '@/lib/csvExport';
import { useToast } from '@/context/ToastContext';
import { useDebounce } from '@/hooks/useDebounce';

const TYPE_LABELS = {
  completion: 'Completion',
  achievement: 'Achievement',
  stem_robotics: 'STEM & Robotics',
  attendance: 'Attendance Excellence',
  honor_roll: 'Honor Roll',
  other: 'Other',
};

const INITIAL = {
  studentId: '',
  templateId: '',
  branchId: '',
  academicYearId: '',
  gradeId: '',
  subjectId: '',
  type: 'completion',
  title: { en: 'Certificate of Completion', km: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា' },
  description: {
    en: 'has successfully completed the course requirements with dedication and excellence.',
    km: 'បានបញ្ចប់វគ្គសិក្សាដោយជោគជ័យ និងទទួលបានលទ្ធផលល្អប្រសើរ។',
  },
  issueDate: new Date().toISOString().slice(0, 10),
  signatoryName: 'School Director',
  signatoryTitle: { en: 'Director', km: 'នាយកសាលា' },
};

export default function CertificatesPage() {
  const { toast } = useToast();
  const [certs, setCerts] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [students, setStudents] = useState([]);
  const [branches, setBranches] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [options, setOptions] = useState({ academicYears: [], grades: [], subjects: [] });

  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [typeFilter, setTypeFilter] = useState('');
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );

  const [form, setForm] = useState(INITIAL);
  const [selectedStudentIds, setSelectedStudentIds] = useState([]);
  const [signatoryMode, setSignatoryMode] = useState('custom'); // 'branch' | 'custom'
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [previewCert, setPreviewCert] = useState(null);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '100' });
      if (debouncedSearch.trim()) qs.set('search', debouncedSearch.trim());
      if (typeFilter) qs.set('type', typeFilter);
      if (branchFilter) qs.set('branchId', branchFilter);
      const cRes = await adminFetch(`/admin/school/certificates?${qs.toString()}`);
      setCerts(cRes.data || []);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load certificates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const stQs = new URLSearchParams({ limit: '200' });
    if (branchFilter) stQs.set('branchId', branchFilter);
    Promise.all([
      adminFetch('/admin/school/certificate-templates?isActive=true&limit=50'),
      adminFetch(`/admin/school/students?${stQs.toString()}`),
      adminFetch('/admin/school/branches?limit=100'),
      adminFetch('/admin/school/academics/options'),
    ])
      .then(([tRes, sRes, bRes, oRes]) => {
        setTemplates(tRes.data || []);
        setStudents(sRes.data || []);
        setBranches(bRes.data || []);
        setOptions({
          academicYears: oRes.data?.academicYears || [],
          grades: oRes.data?.grades || [],
          subjects: oRes.data?.subjects || [],
        });
      })
      .catch(() => {});
  }, [branchFilter]);

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => { if (res?.data) setSchoolSettings(res.data); })
      .catch(() => {});
  }, []);

  useEffect(() => {
    load();
  }, [typeFilter, branchFilter, debouncedSearch]);

  useEffect(() => {
    if (typeof window === 'undefined' || templates.length === 0) return;
    const params = new URLSearchParams(window.location.search);
    const tplId = params.get('templateId');
    if (tplId && !editingId && templates.some((t) => t._id === tplId)) {
      applyTemplateDefaults(tplId);
    }
  }, [templates]);

  const applyBranchSignatory = (branchIdVal, nextForm = form) => {
    const branch = branches.find((b) => b._id === branchIdVal);
    if (!branch) return nextForm;
    const mgr = branch.managerId;
    return {
      ...nextForm,
      branchId: branchIdVal,
      signatoryName: mgr?.fullName?.en || branch.name?.en || nextForm.signatoryName,
      signatoryTitle: {
        en: mgr?.position?.en || 'Branch Director',
        km: mgr?.position?.km || 'នាយកសាខា',
      },
    };
  };

  const handleSignatoryModeChange = (mode) => {
    setSignatoryMode(mode);
    if (mode === 'branch') {
      if (!form.branchId) {
        const main = branches.find((b) => b.isMain) || branches[0];
        if (main) {
          setForm((prev) => applyBranchSignatory(main._id, prev));
        }
      } else {
        setForm((prev) => applyBranchSignatory(prev.branchId, prev));
      }
    }
  };

  const handleDownloadCertificate = async (cert) => {
    if (!cert) return;
    setDownloading(true);
    try {
      const activeTpl = cert.templateId || templates.find((t) => t.isDefault) || null;
      const studentEn = cert.studentId?.fullNameEn || 'Student';
      const safeName = studentEn.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
      const issueText = cert.issueDate
        ? new Date(cert.issueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' })
        : '';
      const courseLabel =
        cert.subjectId?.name?.en || cert.gradeId?.name?.en || TYPE_LABELS[cert.type] || 'Achievement';

      await downloadCertificatePdf({
        primaryColor: activeTpl?.primaryColor || '#0a2558',
        accentColor: activeTpl?.accentColor || '#d4af37',
        layoutStyle: activeTpl?.layoutStyle || 'ribbon',
        fontStyle: activeTpl?.fontStyle || 'classic_serif',
        backgroundPattern: activeTpl?.backgroundPattern || 'dots',
        backgroundOpacity: activeTpl?.backgroundOpacity ?? 100,
        framePadding: activeTpl?.framePadding || null,
        contentScale: activeTpl?.contentScale ?? 100,
        verifyPosition: activeTpl?.verifyPosition || 'top-right',
        schoolNameEn: cert.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap',
        schoolNameKm: cert.branchId?.name?.km || schoolSettings?.schoolName?.km || '',
        logoUrl: cert.branchId?.logoUrl || schoolSettings?.logoUrl || '',
        tagline: activeTpl?.tagline?.en || schoolSettings?.tagline?.en || 'Learn • Code • Innovate',
        titleEn: cert.title?.en || 'Certificate of Completion',
        titleKm: cert.title?.km || '',
        introText: activeTpl?.introText ?? 'This is to certify that',
        completionText: activeTpl?.completionText ?? 'has successfully completed the course',
        coursePrefix: activeTpl?.coursePrefix ?? '</>',
        studentNameEn: studentEn,
        studentNameKm: cert.studentId?.fullNameKm || '',
        courseLabel,
        descriptionEn: cert.description?.en || '',
        descriptionKm: cert.description?.km || '',
        issueDateText: issueText,
        sessionsCount: activeTpl?.showSessions === false ? 0 : (cert.subjectId?.totalSessions || 0),
        signatoryName: cert.signatoryName || 'School Director',
        signatoryTitle: cert.signatoryTitle?.en || 'Director',
        signatureImageUrl: activeTpl?.signatureImageUrl || '',
        backgroundImageUrl: activeTpl?.backgroundImageUrl || '',
        frameImageUrl: activeTpl?.frameImageUrl || '',
        certificateCode: cert.certificateCode,
        verificationCode: cert.verificationCode,
        showLogo: activeTpl ? activeTpl.showLogo !== false : true,
        showTagline: activeTpl ? activeTpl.showTagline !== false : true,
        showSeal: activeTpl ? activeTpl.showSeal !== false : true,
        showVerifyCode: activeTpl ? activeTpl.showVerifyCode !== false : true,
        showSessions: activeTpl ? activeTpl.showSessions !== false : true,
        sealPosition: activeTpl?.sealPosition || 'left',
        dualSignatory: Boolean(activeTpl?.dualSignatory),
        signatory2Title: activeTpl?.signatory2Label || 'Lead Instructor',
        signature2ImageUrl: activeTpl?.signature2ImageUrl || '',
        filename: `${cert.certificateCode}-${safeName || 'certificate'}.pdf`,
      });
      toast.success('Certificate PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to download certificate PDF');
    } finally {
      setDownloading(false);
    }
  };

  const handlePrintCertificate = () => {
    const source = document.querySelector('.print-certificate');
    if (!source) {
      window.print();
      return;
    }

    document.getElementById('cert-direct-print-root')?.remove();
    document.getElementById('cert-landscape-print-style')?.remove();

    const portal = document.createElement('div');
    portal.id = 'cert-direct-print-root';
    const clone = source.cloneNode(true);
    clone.style.width = '297mm';
    clone.style.height = '210mm';
    clone.style.maxWidth = '297mm';
    clone.style.maxHeight = '210mm';
    clone.style.margin = '0';
    clone.style.borderRadius = '0';
    clone.style.boxShadow = 'none';
    portal.appendChild(clone);
    document.body.appendChild(portal);

    const style = document.createElement('style');
    style.id = 'cert-landscape-print-style';
    style.textContent = `
      @page { size: A4 landscape; margin: 0 !important; }
      @media print {
        html, body {
          width: 297mm !important;
          height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
          background: #ffffff !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body.printing-certificate > *:not(#cert-direct-print-root) {
          display: none !important;
        }
        #cert-direct-print-root {
          display: block !important;
          position: static !important;
          width: 297mm !important;
          height: 210mm !important;
          margin: 0 !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
        #cert-direct-print-root .print-certificate,
        #cert-direct-print-root .print-certificate * {
          visibility: visible !important;
        }
        #cert-direct-print-root .print-certificate {
          position: relative !important;
          inset: auto !important;
          width: 297mm !important;
          height: 210mm !important;
          margin: 0 !important;
          border-radius: 0 !important;
          box-shadow: none !important;
          overflow: hidden !important;
          page-break-after: avoid !important;
          break-after: avoid !important;
        }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-certificate');

    const cleanup = () => {
      document.body.classList.remove('printing-certificate');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  const applyTemplateDefaults = (templateIdVal) => {
    const tpl = templates.find((t) => t._id === templateIdVal);
    if (!tpl) {
      setForm((prev) => ({ ...prev, templateId: templateIdVal }));
      return;
    }
    setForm((prev) => ({
      ...prev,
      templateId: templateIdVal,
      title: tpl.defaultTitle?.en ? { en: tpl.defaultTitle.en, km: tpl.defaultTitle.km || prev.title.km } : prev.title,
      description: tpl.defaultDescription?.en
        ? { en: tpl.defaultDescription.en, km: tpl.defaultDescription.km || prev.description.km }
        : prev.description,
    }));
  };

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    const hasStudent = editingId ? Boolean(form.studentId) : selectedStudentIds.length > 0;
    if (!hasStudent || !form.title.en.trim() || !form.title.km.trim()) {
      toast.error(
        editingId
          ? 'Please select a student and enter bilingual certificate titles'
          : 'Please select at least one student and enter bilingual certificate titles'
      );
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/certificates/${editingId}`, { method: 'PUT', body: JSON.stringify(form) });
        toast.success('Certificate updated');
      } else {
        let issuedCount = 0;
        for (const sid of selectedStudentIds) {
          await adminFetch('/admin/school/certificates', {
            method: 'POST',
            body: JSON.stringify({ ...form, studentId: sid }),
          });
          issuedCount += 1;
        }
        toast.success(
          issuedCount === 1
            ? 'Certificate issued'
            : `${issuedCount} certificates issued`
        );
      }
      setForm(INITIAL);
      setSelectedStudentIds([]);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (cert) => {
    const nextStatus = cert.status === 'issued' ? 'revoked' : 'issued';
    try {
      await adminFetch(`/admin/school/certificates/${cert._id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      toast.success(`Certificate ${nextStatus}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell
      title="Certificates"
      subtitle="Issue, manage, verify, and print bilingual EN/KM student certificates"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <form noValidate onSubmit={handleSubmit} className="xl:col-span-4 bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Certificate' : 'Issue Certificate'}</h2>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              {editingId ? 'Student' : 'Student(s)'} <span className="text-rose-500">*</span>
            </label>
            <SearchableStudentSelect
              items={students}
              multiple={!editingId}
              value={editingId ? form.studentId : selectedStudentIds}
              onChange={(val) => {
                if (editingId) {
                  setForm({ ...form, studentId: val });
                } else {
                  setSelectedStudentIds(Array.isArray(val) ? val : val ? [val] : []);
                }
              }}
              error={showErrors && (editingId ? !form.studentId : selectedStudentIds.length === 0)}
            />
          </div>
          {templates.length > 0 && (
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Certificate Template</label>
              <select
                value={form.templateId}
                onChange={(e) => applyTemplateDefaults(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
              >
                <option value="">Default Royal Navy & Gold</option>
                {templates.map((tpl) => (
                  <option key={tpl._id} value={tpl._id}>
                    {tpl.name?.en || tpl.code}{tpl.isDefault ? ' (Default)' : ''}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Type</label>
              <select value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Issue Date</label>
              <input type="date" value={form.issueDate} onChange={(e) => setForm({ ...form, issueDate: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs" />
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Certificate Title (EN) <span className="text-rose-500">*</span></label>
            <input value={form.title.en} onChange={(e) => setForm({ ...form, title: { ...form.title, en: e.target.value } })} className={inputCls(showErrors && !form.title.en.trim())} />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Certificate Title (KM) <span className="text-rose-500">*</span></label>
            <input value={form.title.km} onChange={(e) => setForm({ ...form, title: { ...form.title, km: e.target.value } })} className={inputCls(showErrors && !form.title.km.trim(), 'font-khmer')} />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={form.branchId}
              onChange={(e) => {
                const val = e.target.value;
                if (signatoryMode === 'branch' && val) {
                  setForm((prev) => applyBranchSignatory(val, prev));
                } else {
                  setForm({ ...form, branchId: val });
                }
              }}
              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
            >
              <option value="">Branch (optional)</option>
              {branches.map((b) => (
                <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>
              ))}
            </select>
            <select value={form.academicYearId} onChange={(e) => setForm({ ...form, academicYearId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
              <option value="">Academic Year</option>
              {options.academicYears.map((y) => (
                <option key={y._id} value={y._id}>{y.code}</option>
              ))}
            </select>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <select value={form.gradeId} onChange={(e) => setForm({ ...form, gradeId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
              <option value="">Grade (optional)</option>
              {options.grades.map((g) => (
                <option key={g._id} value={g._id}>{g.name?.en || g.code}</option>
              ))}
            </select>
            <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
              <option value="">Subject / Course</option>
              {options.subjects.map((sb) => (
                <option key={sb._id} value={sb._id}>{sb.name?.en || sb.code}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Citation / Description (EN)</label>
            <textarea rows={2} value={form.description.en} onChange={(e) => setForm({ ...form, description: { ...form.description, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">Citation / Description (KM)</label>
            <textarea rows={2} value={form.description.km} onChange={(e) => setForm({ ...form, description: { ...form.description, km: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-khmer" />
          </div>
          <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <label className="text-[11px] font-bold text-slate-700">Signatory</label>
              <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-[10px] font-bold">
                <button
                  type="button"
                  onClick={() => handleSignatoryModeChange('branch')}
                  className={`px-2 py-1 rounded-md transition cursor-pointer ${
                    signatoryMode === 'branch' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  From Branch
                </button>
                <button
                  type="button"
                  onClick={() => handleSignatoryModeChange('custom')}
                  className={`px-2 py-1 rounded-md transition cursor-pointer ${
                    signatoryMode === 'custom' ? 'bg-[#0a2558] text-white' : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  Custom Name
                </button>
              </div>
            </div>
            {signatoryMode === 'branch' && (
              <p className="text-[10px] text-slate-500">
                Auto-filled from the selected branch manager (you can still adjust below).
              </p>
            )}
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Name</label>
                <input
                  placeholder="Signatory Name"
                  value={form.signatoryName}
                  onChange={(e) => setForm({ ...form, signatoryName: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Title</label>
                <input
                  placeholder="e.g. Director"
                  value={form.signatoryTitle.en}
                  onChange={(e) => setForm({ ...form, signatoryTitle: { ...form.signatoryTitle, en: e.target.value } })}
                  className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
                />
              </div>
            </div>
          </div>
          <div className="flex gap-2 pt-1">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60 cursor-pointer">
              <Plus className="w-4 h-4" />{' '}
              {saving
                ? 'Issuing...'
                : editingId
                  ? 'Save Changes'
                  : selectedStudentIds.length > 1
                    ? `Issue ${selectedStudentIds.length} Certificates`
                    : 'Issue Certificate'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setSelectedStudentIds([]); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold cursor-pointer">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="xl:col-span-8 min-w-0 bg-white rounded-xl border border-slate-200 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div className="flex gap-2 flex-1">
              <input
                placeholder="Search Student ID, name, cert code, title..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') load(); }}
                className="w-full max-w-xs rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white">
                <option value="">All Types</option>
                {Object.entries(TYPE_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-500">{certs.length} certificate(s)</span>
              <button
                type="button"
                disabled={certs.length === 0}
                onClick={() =>
                  downloadCsv(
                    'certificates-registry.csv',
                    ['Certificate Code', 'Verification Code', 'Student ID', 'Student (EN)', 'Student (KM)', 'Title (EN)', 'Type', 'Course', 'Issue Date', 'Status'],
                    certs.map((c) => [
                      c.certificateCode || '',
                      c.verificationCode || '',
                      c.studentId?.studentCode || '',
                      c.studentId?.fullNameEn || '',
                      c.studentId?.fullNameKm || '',
                      c.title?.en || '',
                      TYPE_LABELS[c.type] || c.type || '',
                      c.subjectId?.name?.en || '',
                      c.issueDate ? String(c.issueDate).slice(0, 10) : '',
                      c.status || '',
                    ])
                  )
                }
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700 disabled:opacity-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </div>
          </div>

          {loading ? (
            <LoadingSkeleton rows={5} />
          ) : certs.length === 0 ? (
            <EmptyState title="No certificates issued yet" message="Issue your first student certificate on the left." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Certificate</th>
                    <th className="py-3 px-2.5">Student</th>
                    <th className="py-3 px-2.5">Type / Course</th>
                    <th className="py-3 px-2.5 whitespace-nowrap">Status</th>
                    <th className="py-3 px-3 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {certs.map((c) => (
                    <tr key={c._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3 min-w-[175px]">
                        <div className="text-xs font-bold text-slate-900">{c.title?.en}</div>
                        <div className="text-[11px] text-slate-500 font-khmer">{c.title?.km}</div>
                        <div className="mt-0.5 font-mono text-[10px] text-slate-500">
                          {c.certificateCode} • VRF: {c.verificationCode}
                        </div>
                      </td>
                      <td className="py-3 px-2.5 text-xs min-w-[120px]">
                        <div className="font-semibold text-slate-800">{c.studentId?.fullNameEn || '—'}</div>
                        <div className="text-[11px] text-slate-500 font-khmer">{c.studentId?.fullNameKm}</div>
                      </td>
                      <td className="py-3 px-2.5 text-xs min-w-[120px]">
                        <span className="inline-block px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 text-[10px] font-bold whitespace-nowrap">
                          {TYPE_LABELS[c.type] || c.type}
                        </span>
                        {c.subjectId?.name?.en && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{c.subjectId.name.en}</div>
                        )}
                      </td>
                      <td className="py-3 px-2.5 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => toggleStatus(c)}
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold cursor-pointer ${
                            c.status === 'issued' ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-700'
                          }`}
                        >
                          {c.status === 'issued' ? <CheckCircle2 className="w-3 h-3" /> : <Ban className="w-3 h-3" />}
                          {c.status === 'issued' ? 'Issued' : 'Revoked'}
                        </button>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button type="button" onClick={() => handleDownloadCertificate(c)} title="Download PDF" className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 cursor-pointer">
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setPreviewCert(c)} title="Preview & Print" className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 cursor-pointer">
                            <Printer className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(c._id);
                              setForm({
                                studentId: c.studentId?._id || c.studentId || '',
                                templateId: c.templateId?._id || c.templateId || '',
                                branchId: c.branchId?._id || c.branchId || '',
                                academicYearId: c.academicYearId?._id || c.academicYearId || '',
                                gradeId: c.gradeId?._id || c.gradeId || '',
                                subjectId: c.subjectId?._id || c.subjectId || '',
                                type: c.type || 'completion',
                                title: c.title || INITIAL.title,
                                description: c.description || INITIAL.description,
                                issueDate: c.issueDate ? String(c.issueDate).slice(0, 10) : '',
                                signatoryName: c.signatoryName || '',
                                signatoryTitle: c.signatoryTitle || { en: 'Director', km: 'នាយកសាលា' },
                              });
                            }}
                            title="Edit Certificate"
                            className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600 cursor-pointer"
                          >
                            <SquarePen className="w-3.5 h-3.5" />
                          </button>
                          <button type="button" onClick={() => setDeleteTarget(c)} title="Delete Certificate" className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600 cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Printable Certificate Modal */}
      {previewCert && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4" onClick={() => setPreviewCert(null)}>
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden" onClick={(e) => e.stopPropagation()}>
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between print:hidden">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Award className="w-4 h-4 text-amber-600" /> Certificate Preview ({previewCert.certificateCode})
              </div>
              <div className="flex items-center gap-2">
                <button type="button" disabled={downloading} onClick={() => handleDownloadCertificate(previewCert)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold disabled:opacity-60">
                  <Download className="w-3.5 h-3.5" /> {downloading ? 'Generating...' : 'Download PDF'}
                </button>
                <button type="button" onClick={handlePrintCertificate} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold">
                  <Printer className="w-3.5 h-3.5" /> Print A4 Landscape
                </button>
                <button type="button" onClick={() => setPreviewCert(null)} className="p-1.5 rounded-lg hover:bg-slate-100">
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>
            <div className="p-5 bg-slate-200/80 print:p-0 print:bg-white overflow-x-auto">
              {(() => {
                const activeTpl = previewCert.templateId || templates.find((t) => t.isDefault) || null;
                const schoolNameEn = previewCert.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap';
                const schoolNameKm = previewCert.branchId?.name?.km || schoolSettings?.schoolName?.km || '';
                const logoUrl = previewCert.branchId?.logoUrl || schoolSettings?.logoUrl || '';
                const issueDateText = previewCert.issueDate ? new Date(previewCert.issueDate).toLocaleDateString('en-US', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';
                const courseLabel = previewCert.subjectId?.name?.en || previewCert.gradeId?.name?.en || TYPE_LABELS[previewCert.type] || 'Achievement';
                return (
                  <CertificateCanvas
                    printable
                    primaryColor={activeTpl?.primaryColor || '#0a2558'}
                    accentColor={activeTpl?.accentColor || '#d4af37'}
                    layoutStyle={activeTpl?.layoutStyle || 'ribbon'}
                    fontStyle={activeTpl?.fontStyle || 'classic_serif'}
                    backgroundPattern={activeTpl?.backgroundPattern || 'dots'}
                    backgroundOpacity={activeTpl?.backgroundOpacity ?? 100}
                    schoolNameEn={schoolNameEn}
                    schoolNameKm={schoolNameKm}
                    logoUrl={logoUrl}
                    tagline={activeTpl?.tagline?.en || schoolSettings?.tagline?.en || 'Learn • Code • Innovate'}
                    titleEn={previewCert.title?.en || 'Certificate of Completion'}
                    titleKm={previewCert.title?.km || ''}
                    introText={activeTpl?.introText ?? 'This is to certify that'}
                    completionText={activeTpl?.completionText ?? 'has successfully completed the course'}
                    coursePrefix={activeTpl?.coursePrefix ?? '</>'}
                    studentNameEn={previewCert.studentId?.fullNameEn || ''}
                    studentNameKm={previewCert.studentId?.fullNameKm || ''}
                    courseLabel={courseLabel}
                    descriptionEn={previewCert.description?.en || ''}
                    descriptionKm={previewCert.description?.km || ''}
                    issueDateText={issueDateText}
                    sessionsCount={activeTpl?.showSessions === false ? 0 : (previewCert.subjectId?.totalSessions || 0)}
                    signatoryName={previewCert.signatoryName || 'School Director'}
                    signatoryTitle={previewCert.signatoryTitle?.en || 'Director'}
                    signatureImageUrl={activeTpl?.signatureImageUrl || ''}
                    backgroundImageUrl={activeTpl?.backgroundImageUrl || ''}
                    frameImageUrl={activeTpl?.frameImageUrl || ''}
                    frameInsetPx={activeTpl?.frameInsetPx ?? 0}
                    framePadding={activeTpl?.framePadding || null}
                    contentScale={activeTpl?.contentScale ?? 100}
                    contentGap={activeTpl?.contentGap || 'normal'}
                    verifyPosition={activeTpl?.verifyPosition || 'top-right'}
                    certificateCode={previewCert.certificateCode}
                    verificationCode={previewCert.verificationCode}
                    showLogo={activeTpl ? activeTpl.showLogo !== false : true}
                    showTagline={activeTpl ? activeTpl.showTagline !== false : true}
                    showSeal={activeTpl ? activeTpl.showSeal !== false : true}
                    showVerifyCode={activeTpl ? activeTpl.showVerifyCode !== false : true}
                    sealPosition={activeTpl?.sealPosition || 'left'}
                    dualSignatory={Boolean(activeTpl?.dualSignatory)}
                    signatory2Title={activeTpl?.signatory2Label || 'Lead Instructor'}
                    signature2ImageUrl={activeTpl?.signature2ImageUrl || ''}
                  />
                );
              })()}
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Certificate"
        message={`Delete certificate "${deleteTarget?.certificateCode}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/certificates/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Certificate deleted');
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </AdminShell>
  );
}
