'use client';

import { useEffect, useState, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  Plus,
  SquarePen,
  Trash2,
  Star,
  FileBadge,
  Copy,
  CopyPlus,
  Palette,
  Type,
  Sliders,
  Eye,
  X,
  Download,
  Upload,
  Send,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { CertificateCanvas } from '@/components/admin/CertificateCanvas';
import { ConfirmModal, LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase } from '@/lib/api';
import { downloadCertificatePdf } from '@/lib/certificatePdf';
import { useToast } from '@/context/ToastContext';

const THEME_PRESETS = [
  { name: 'Royal Navy', primaryColor: '#0a2558', accentColor: '#d4af37' },
  { name: 'Tech Cyan', primaryColor: '#0f172a', accentColor: '#06b6d4' },
  { name: 'Emerald', primaryColor: '#064e3b', accentColor: '#d4af37' },
  { name: 'Crimson', primaryColor: '#7f1d1d', accentColor: '#e5b94c' },
  { name: 'Bronze', primaryColor: '#3f2e1f', accentColor: '#b8860b' },
];

const LAYOUT_LABELS = {
  ribbon: 'Ribbon',
  classic_frame: 'Classic Frame',
  modern_minimal: 'Modern Minimal',
  custom_frame: 'Custom Frame',
};

const SAMPLE_MODES = {
  en: {
    label: 'EN Sample',
    studentNameEn: 'Chan Dara Raksmy',
    studentNameKm: '',
    courseLabel: 'AI & Python Programming',
  },
  bilingual: {
    label: 'EN + KM',
    studentNameEn: 'Chan Dara Raksmy',
    studentNameKm: 'ចាន់ តារារស្មី',
    courseLabel: 'AI & Python Programming',
  },
  long: {
    label: 'Long Name',
    studentNameEn: 'Sokheng Vannarith Chanthou',
    studentNameKm: 'សុខហេង វណ្ណារិទ្ធ ច័ន្ទធូ',
    courseLabel: 'Full-Stack Web & Robotics Innovation',
  },
};

const INITIAL = {
  code: '',
  name: { en: '', km: '' },
  primaryColor: '#0a2558',
  accentColor: '#d4af37',
  layoutStyle: 'ribbon',
  fontStyle: 'classic_serif',
  backgroundPattern: 'dots',
  backgroundOpacity: 100,
  tagline: { en: 'Learn • Code • Innovate', km: 'រៀន • សរសេរកូដ • ច្នៃប្រឌិត' },
  defaultTitle: { en: 'Certificate of Completion', km: 'វិញ្ញាបនបត្របញ្ជាក់ការសិក្សា' },
  introText: 'This is to certify that',
  completionText: 'has successfully completed the course',
  coursePrefix: '</>',
  defaultDescription: {
    en: 'has successfully completed the course requirements with dedication and excellence.',
    km: 'បានបញ្ចប់វគ្គសិក្សាដោយជោគជ័យ និងទទួលបានលទ្ធផលល្អប្រសើរ។',
  },
  backgroundImageUrl: '',
  frameImageUrl: '',
  frameInsetPx: 0,
  framePadding: { top: 28, right: 44, bottom: 44, left: 44 },
  contentScale: 100,
  contentGap: 'normal',
  verifyPosition: 'top-right',
  signatureImageUrl: '',
  showLogo: true,
  showTagline: true,
  showSeal: true,
  showVerifyCode: true,
  showSessions: true,
  sealPosition: 'left',
  dualSignatory: false,
  signatory2Label: 'Lead Instructor',
  signature2ImageUrl: '',
  isDefault: false,
  isActive: true,
};

export default function CertificateTemplatesPage() {
  const { toast } = useToast();
  const [templates, setTemplates] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [form, setForm] = useState(INITIAL);
  const [formTab, setFormTab] = useState('style');
  const [sampleMode, setSampleMode] = useState('en');
  const [editingId, setEditingId] = useState(null);
  const [showErrors, setShowErrors] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [viewTemplate, setViewTemplate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutFilter, setLayoutFilter] = useState('');
  const importInputRef = useRef(null);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/school/certificate-templates?limit=100');
      setTemplates(res.data || []);
      fetch(`${getApiBase()}/public/settings`)
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => { if (s?.data) setSchoolSettings(s.data); })
        .catch(() => {});
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load certificate templates');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const inputCls = (invalid, extra = '') =>
    `w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 transition ${extra} ${
      invalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!form.code.trim() || !form.name.en.trim() || !form.name.km.trim()) {
      setFormTab('style');
      toast.error('Please fill in required template fields (Code, EN Name, KM Name)');
      return;
    }
    setSaving(true);
    try {
      if (editingId) {
        await adminFetch(`/admin/school/certificate-templates/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(form),
        });
        toast.success('Certificate template updated');
      } else {
        await adminFetch('/admin/school/certificate-templates', {
          method: 'POST',
          body: JSON.stringify(form),
        });
        toast.success('Certificate template created');
      }
      setForm(INITIAL);
      setEditingId(null);
      setShowErrors(false);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const setDefault = async (id) => {
    try {
      await adminFetch(`/admin/school/certificate-templates/${id}/set-default`, { method: 'PATCH' });
      toast.success('Default template updated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDuplicate = async (id) => {
    try {
      await adminFetch(`/admin/school/certificate-templates/${id}/duplicate`, { method: 'POST' });
      toast.success('Template duplicated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleToggleActive = async (tpl) => {
    try {
      await adminFetch(`/admin/school/certificate-templates/${tpl._id}/toggle`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !tpl.isActive }),
      });
      toast.success(tpl.isActive ? 'Template hidden' : 'Template activated');
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDownloadTemplatePdf = async (tpl) => {
    try {
      await downloadCertificatePdf({
        primaryColor: tpl.primaryColor || '#0a2558',
        accentColor: tpl.accentColor || '#d4af37',
        layoutStyle: tpl.layoutStyle || 'ribbon',
        fontStyle: tpl.fontStyle || 'classic_serif',
        backgroundPattern: tpl.backgroundPattern || 'dots',
        backgroundOpacity: tpl.backgroundOpacity ?? 100,
        framePadding: tpl.framePadding || null,
        contentScale: tpl.contentScale ?? 100,
        verifyPosition: tpl.verifyPosition || 'top-right',
        schoolNameEn: schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap',
        schoolNameKm: schoolSettings?.schoolName?.km || '',
        logoUrl: schoolSettings?.logoUrl || '',
        tagline: tpl.tagline?.en || schoolSettings?.tagline?.en || 'Learn • Code • Innovate',
        titleEn: tpl.defaultTitle?.en || 'Certificate of Completion',
        titleKm: tpl.defaultTitle?.km || '',
        introText: tpl.introText ?? 'This is to certify that',
        completionText: tpl.completionText ?? 'has successfully completed the course',
        coursePrefix: tpl.coursePrefix ?? '</>',
        studentNameEn: sample.studentNameEn,
        studentNameKm: sample.studentNameKm,
        courseLabel: sample.courseLabel,
        descriptionEn: tpl.defaultDescription?.en || '',
        descriptionKm: tpl.defaultDescription?.km || '',
        issueDateText: 'December 12, 2026',
        sessionsCount: tpl.showSessions === false ? 0 : 20,
        signatoryName: 'School Director',
        signatoryTitle: 'Director',
        signatureImageUrl: tpl.signatureImageUrl || '',
        backgroundImageUrl: tpl.backgroundImageUrl || '',
        frameImageUrl: tpl.frameImageUrl || '',
        certificateCode: `${tpl.code}-SAMPLE`,
        verificationCode: 'VRF-SAMPLE',
        showLogo: tpl.showLogo !== false,
        showTagline: tpl.showTagline !== false,
        showSeal: tpl.showSeal !== false,
        showVerifyCode: tpl.showVerifyCode !== false,
        showSessions: tpl.showSessions !== false,
        sealPosition: tpl.sealPosition || 'left',
        dualSignatory: Boolean(tpl.dualSignatory),
        signatory2Title: tpl.signatory2Label || 'Lead Instructor',
        signature2ImageUrl: tpl.signature2ImageUrl || '',
        filename: `template-${(tpl.code || 'design').toLowerCase()}.pdf`,
      });
      toast.success('Template PDF downloaded');
    } catch (err) {
      toast.error(err.message || 'Failed to download template PDF');
    }
  };

  const handleExportJson = (tpl) => {
    const { _id, __v, createdAt, updatedAt, deletedAt, createdBy, updatedBy, usageCount, ...exportData } = tpl;
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `cert-template-${(tpl.code || 'design').toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success('Template exported as JSON');
  };

  const handleImportJson = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.code || !parsed.name?.en) {
        toast.error('Invalid template JSON file');
        return;
      }
      const suffix = String(Date.now()).slice(-4);
      await adminFetch('/admin/school/certificate-templates', {
        method: 'POST',
        body: JSON.stringify({
          ...parsed,
          code: `${String(parsed.code).toUpperCase()}-IMP-${suffix}`,
          isDefault: false,
        }),
      });
      toast.success('Template imported');
      load();
    } catch (err) {
      toast.error(err.message || 'Failed to import template JSON');
    }
  };

  const filteredTemplates = useMemo(() => {
    return templates.filter((t) => {
      if (layoutFilter && (t.layoutStyle || 'ribbon') !== layoutFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          (t.code || '').toLowerCase().includes(q) ||
          (t.name?.en || '').toLowerCase().includes(q) ||
          (t.name?.km || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [templates, layoutFilter, searchQuery]);

  const populateFormFromTemplate = (tpl) => {
    setEditingId(tpl._id);
    setForm({
      code: tpl.code || '',
      name: tpl.name || { en: '', km: '' },
      primaryColor: tpl.primaryColor || '#0a2558',
      accentColor: tpl.accentColor || '#d4af37',
      layoutStyle: tpl.layoutStyle || 'ribbon',
      fontStyle: tpl.fontStyle || 'classic_serif',
      backgroundPattern: tpl.backgroundPattern || 'dots',
      backgroundOpacity: tpl.backgroundOpacity ?? 100,
      tagline: tpl.tagline || INITIAL.tagline,
      defaultTitle: tpl.defaultTitle || INITIAL.defaultTitle,
      introText: tpl.introText ?? 'This is to certify that',
      completionText: tpl.completionText ?? 'has successfully completed the course',
      coursePrefix: tpl.coursePrefix ?? '</>',
      defaultDescription: tpl.defaultDescription || INITIAL.defaultDescription,
      backgroundImageUrl: tpl.backgroundImageUrl || '',
      frameImageUrl: tpl.frameImageUrl || '',
      frameInsetPx: tpl.frameInsetPx ?? 0,
      framePadding: tpl.framePadding || { top: 28, right: 44, bottom: 44, left: 44 },
      contentScale: tpl.contentScale ?? 100,
      contentGap: tpl.contentGap || 'normal',
      verifyPosition: tpl.verifyPosition || 'top-right',
      signatureImageUrl: tpl.signatureImageUrl || '',
      showLogo: tpl.showLogo !== false,
      showTagline: tpl.showTagline !== false,
      showSeal: tpl.showSeal !== false,
      showVerifyCode: tpl.showVerifyCode !== false,
      showSessions: tpl.showSessions !== false,
      sealPosition: tpl.sealPosition || 'left',
      dualSignatory: Boolean(tpl.dualSignatory),
      signatory2Label: tpl.signatory2Label || 'Lead Instructor',
      signature2ImageUrl: tpl.signature2ImageUrl || '',
      isDefault: Boolean(tpl.isDefault),
      isActive: tpl.isActive !== false,
    });
  };

  const sample = SAMPLE_MODES[sampleMode] || SAMPLE_MODES.en;

  return (
    <AdminShell
      title="Certificate Templates"
      subtitle="Design reusable A4 Landscape (297 × 210 mm) certificate themes, layouts, dynamic text & elements"
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form noValidate onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3 h-fit">
          <h2 className="text-sm font-bold">{editingId ? 'Edit Template' : 'New Certificate Template'}</h2>

          {/* Form Section Tabs */}
          <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-lg">
            {[
              { id: 'style', label: 'Style', icon: Palette },
              { id: 'text', label: 'Text', icon: Type },
              { id: 'elements', label: 'Elements', icon: Sliders },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setFormTab(t.id)}
                  className={`inline-flex items-center justify-center gap-1 py-1.5 rounded-md text-[11px] font-bold transition cursor-pointer ${
                    formTab === t.id ? 'bg-white text-[#0a2558] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Icon className="w-3 h-3" /> {t.label}
                </button>
              );
            })}
          </div>

          {formTab === 'style' && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Template Code <span className="text-rose-500">*</span></label>
                <input placeholder="e.g. ROYAL-NAVY" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} className={inputCls(showErrors && !form.code.trim(), 'font-mono uppercase')} />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (EN) <span className="text-rose-500">*</span></label>
                <input placeholder="Royal Navy & Gold" value={form.name.en} onChange={(e) => setForm({ ...form, name: { ...form.name, en: e.target.value } })} className={inputCls(showErrors && !form.name.en.trim())} />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Name (KM) <span className="text-rose-500">*</span></label>
                <input placeholder="ពណ៌ខៀវរាជ និងមាស" value={form.name.km} onChange={(e) => setForm({ ...form, name: { ...form.name, km: e.target.value } })} className={inputCls(showErrors && !form.name.km.trim(), 'font-khmer')} />
              </div>

              {/* One-click presets */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">Quick Color Presets</label>
                <div className="flex flex-wrap gap-1.5">
                  {THEME_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      type="button"
                      onClick={() => setForm({ ...form, primaryColor: preset.primaryColor, accentColor: preset.accentColor })}
                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg border border-slate-200 hover:border-slate-400 bg-slate-50 text-[10px] font-semibold text-slate-700 cursor-pointer"
                    >
                      <span className="w-3 h-3 rounded-full" style={{ backgroundColor: preset.primaryColor }} />
                      <span className="w-3 h-3 rounded-full -ml-2 ring-1 ring-white" style={{ backgroundColor: preset.accentColor }} />
                      {preset.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Colors with Paste + Copy */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Primary Color</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(form.primaryColor) ? form.primaryColor : '#0a2558'}
                      onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={form.primaryColor}
                      onChange={(e) => {
                        const v = e.target.value.trim();
                        setForm({ ...form, primaryColor: v.startsWith('#') || v === '' ? v : `#${v}` });
                      }}
                      className="w-full min-w-0 font-mono text-xs focus:outline-none"
                    />
                    <button type="button" title="Copy" onClick={() => { navigator.clipboard?.writeText(form.primaryColor); toast.success(`Copied ${form.primaryColor}`); }} className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 shrink-0">
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Accent Color</label>
                  <div className="flex items-center gap-1.5 border border-slate-300 rounded-lg px-2 py-1.5 bg-white">
                    <input
                      type="color"
                      value={/^#[0-9a-fA-F]{6}$/.test(form.accentColor) ? form.accentColor : '#d4af37'}
                      onChange={(e) => setForm({ ...form, accentColor: e.target.value })}
                      className="w-6 h-6 rounded cursor-pointer border-0 shrink-0"
                    />
                    <input
                      type="text"
                      value={form.accentColor}
                      onChange={(e) => {
                        const v = e.target.value.trim();
                        setForm({ ...form, accentColor: v.startsWith('#') || v === '' ? v : `#${v}` });
                      }}
                      className="w-full min-w-0 font-mono text-xs focus:outline-none"
                    />
                    <button type="button" title="Copy" onClick={() => { navigator.clipboard?.writeText(form.accentColor); toast.success(`Copied ${form.accentColor}`); }} className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700 shrink-0">
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Layout Style */}
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Layout Style</label>
                <div className="grid grid-cols-2 gap-1.5">
                  {Object.entries(LAYOUT_LABELS).map(([k, v]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setForm({ ...form, layoutStyle: k })}
                      className={`py-2 px-1.5 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                        form.layoutStyle === k
                          ? 'bg-[#0a2558] text-white border-[#0a2558]'
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </div>

              {form.layoutStyle === 'custom_frame' && (
                <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <ImageUploadField
                    label="Frame Overlay (Transparent PNG / SVG / JPG)"
                    folder="certificate-frames"
                    value={form.frameImageUrl}
                    onChange={(frameImageUrl) => setForm({ ...form, frameImageUrl })}
                  />
                </div>
              )}

              {/* 4-Side Padding, Scale, Vertical Gap & Verify Corner */}
              <div className="space-y-2.5 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold text-slate-700">Content Padding (px)</span>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        framePadding: { top: 28, right: 44, bottom: 44, left: 44 },
                        contentScale: 100,
                        contentGap: 'normal',
                      })
                    }
                    className="text-[10px] font-bold text-[#1d6ef5] hover:underline"
                  >
                    Reset
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    ['top', 'Top'],
                    ['right', 'Right'],
                    ['bottom', 'Bottom'],
                    ['left', 'Left'],
                  ].map(([side, label]) => (
                    <div key={side}>
                      <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">{label}</label>
                      <input
                        type="number"
                        min="0"
                        max="140"
                        value={form.framePadding?.[side] ?? 0}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            framePadding: {
                              ...form.framePadding,
                              [side]: Math.max(0, Math.min(140, Number(e.target.value) || 0)),
                            },
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                      />
                    </div>
                  ))}
                </div>
                <div>
                  <div className="flex justify-between text-[10px] font-semibold text-slate-600 mb-0.5">
                    <span>Content Scale</span>
                    <span>{form.contentScale}%</span>
                  </div>
                  <input
                    type="range"
                    min="75"
                    max="115"
                    value={form.contentScale}
                    onChange={(e) => setForm({ ...form, contentScale: Number(e.target.value) })}
                    className="w-full accent-[#0a2558]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Vertical Gap</label>
                    <select
                      value={form.contentGap}
                      onChange={(e) => setForm({ ...form, contentGap: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="compact">Compact</option>
                      <option value="normal">Normal</option>
                      <option value="spacious">Spacious</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Verify Code Corner</label>
                    <select
                      value={form.verifyPosition}
                      onChange={(e) => setForm({ ...form, verifyPosition: e.target.value })}
                      className="w-full rounded-lg border border-slate-300 bg-white px-2 py-1 text-xs"
                    >
                      <option value="top-right">Top Right</option>
                      <option value="top-left">Top Left</option>
                      <option value="bottom-right">Bottom Right</option>
                      <option value="bottom-left">Bottom Left</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* Font & Pattern */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Font Style</label>
                  <select value={form.fontStyle} onChange={(e) => setForm({ ...form, fontStyle: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
                    <option value="classic_serif">Classic Serif</option>
                    <option value="modern_sans">Modern Sans</option>
                    <option value="academic">Academic Display</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Pattern</label>
                  <select value={form.backgroundPattern} onChange={(e) => setForm({ ...form, backgroundPattern: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white">
                    <option value="dots">Dots</option>
                    <option value="grid">Tech Grid</option>
                    <option value="none">None</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {formTab === 'text' && (
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tagline (EN)</label>
                <input value={form.tagline.en} onChange={(e) => setForm({ ...form, tagline: { ...form.tagline, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Title (EN)</label>
                <input value={form.defaultTitle.en} onChange={(e) => setForm({ ...form, defaultTitle: { ...form.defaultTitle, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Title (KM)</label>
                <input value={form.defaultTitle.km} onChange={(e) => setForm({ ...form, defaultTitle: { ...form.defaultTitle, km: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-khmer" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Intro Line</label>
                <input value={form.introText} onChange={(e) => setForm({ ...form, introText: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Completion Line</label>
                  <input value={form.completionText} onChange={(e) => setForm({ ...form, completionText: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Prefix</label>
                  <input placeholder="</>" value={form.coursePrefix} onChange={(e) => setForm({ ...form, coursePrefix: e.target.value })} className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs font-mono" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Description (EN)</label>
                <textarea rows={2} value={form.defaultDescription.en} onChange={(e) => setForm({ ...form, defaultDescription: { ...form.defaultDescription, en: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs" />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Default Description (KM)</label>
                <textarea rows={2} value={form.defaultDescription.km} onChange={(e) => setForm({ ...form, defaultDescription: { ...form.defaultDescription, km: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs font-khmer" />
              </div>
            </div>
          )}

          {formTab === 'elements' && (
            <div className="space-y-3">
              <ImageUploadField label="Custom Background Image (Optional)" folder="certificates" value={form.backgroundImageUrl} onChange={(backgroundImageUrl) => setForm({ ...form, backgroundImageUrl })} />
              {form.backgroundImageUrl && (
                <div>
                  <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Background Opacity</span>
                    <span>{form.backgroundOpacity}%</span>
                  </div>
                  <input type="range" min="10" max="100" value={form.backgroundOpacity} onChange={(e) => setForm({ ...form, backgroundOpacity: Number(e.target.value) })} className="w-full accent-[#0a2558]" />
                </div>
              )}
              <ImageUploadField label="Director Signature PNG (Optional)" folder="certificates" value={form.signatureImageUrl} onChange={(signatureImageUrl) => setForm({ ...form, signatureImageUrl })} />
              <div className="space-y-1.5 pt-1 text-xs font-medium text-slate-700">
                {[
                  ['showLogo', 'Show school logo'],
                  ['showTagline', 'Show school tagline'],
                  ['showSeal', 'Show gold seal rosette'],
                  ['showVerifyCode', 'Show Certificate ID & Verify Code'],
                  ['showSessions', 'Show course sessions count'],
                  ['dualSignatory', 'Enable 2nd signatory (Dual Signature)'],
                  ['isDefault', 'Set as default template'],
                ].map(([key, label]) => (
                  <label key={key} className="flex items-center gap-2 cursor-pointer">
                    <input type="checkbox" checked={Boolean(form[key])} onChange={(e) => setForm({ ...form, [key]: e.target.checked })} />
                    {label}
                  </label>
                ))}
              </div>
              {form.showSeal && !form.dualSignatory && (
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Seal Position</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {['left', 'center', 'right'].map((pos) => (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => setForm({ ...form, sealPosition: pos })}
                        className={`py-1.5 rounded-lg text-[10px] font-bold capitalize border cursor-pointer ${
                          form.sealPosition === pos
                            ? 'bg-[#0a2558] text-white border-[#0a2558]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                        }`}
                      >
                        {pos}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {form.dualSignatory && (
                <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">2nd Signatory Title</label>
                    <input
                      value={form.signatory2Label}
                      onChange={(e) => setForm({ ...form, signatory2Label: e.target.value })}
                      placeholder="Lead Instructor"
                      className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
                    />
                  </div>
                  <ImageUploadField label="2nd Signature PNG (Optional)" folder="certificates" value={form.signature2ImageUrl} onChange={(signature2ImageUrl) => setForm({ ...form, signature2ImageUrl })} />
                </div>
              )}
            </div>
          )}

          <div className="flex gap-2 pt-2 border-t border-slate-100">
            <button type="submit" disabled={saving} className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition disabled:opacity-60">
              <Plus className="w-4 h-4" /> {editingId ? 'Save Template' : 'Create Template'}
            </button>
            {editingId && (
              <button type="button" onClick={() => { setEditingId(null); setForm(INITIAL); setShowErrors(false); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                Cancel
              </button>
            )}
          </div>
        </form>

        <div className="lg:col-span-2 space-y-5">
          {/* Live Template Preview */}
          <div className="bg-white rounded-xl border border-slate-200 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                <FileBadge className="w-4 h-4 text-[#0a2558]" /> Live A4 Landscape Preview (297 × 210 mm)
              </div>
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[10px] font-bold">
                {Object.entries(SAMPLE_MODES).map(([key, cfg]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSampleMode(key)}
                    className={`px-2 py-1 rounded-md transition cursor-pointer ${
                      sampleMode === key ? 'bg-white text-[#0a2558] shadow-xs' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {cfg.label}
                  </button>
                ))}
              </div>
            </div>
            <CertificateCanvas
              primaryColor={form.primaryColor}
              accentColor={form.accentColor}
              layoutStyle={form.layoutStyle}
              fontStyle={form.fontStyle}
              backgroundPattern={form.backgroundPattern}
              backgroundOpacity={form.backgroundOpacity}
              schoolNameEn={schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap'}
              schoolNameKm={schoolSettings?.schoolName?.km || ''}
              logoUrl={schoolSettings?.logoUrl || ''}
              tagline={form.tagline.en || schoolSettings?.tagline?.en || 'Learn • Code • Innovate'}
              titleEn={form.defaultTitle.en || 'Certificate of Completion'}
              titleKm={form.defaultTitle.km || ''}
              introText={form.introText}
              completionText={form.completionText}
              coursePrefix={form.coursePrefix}
              studentNameEn={sample.studentNameEn}
              studentNameKm={sample.studentNameKm}
              courseLabel={sample.courseLabel}
              descriptionEn={form.defaultDescription.en}
              descriptionKm={form.defaultDescription.km}
              issueDateText="December 12, 2026"
              sessionsCount={form.showSessions ? 20 : 0}
              signatoryName="School Director"
              signatoryTitle="Director"
              signatureImageUrl={form.signatureImageUrl}
              backgroundImageUrl={form.backgroundImageUrl}
              frameImageUrl={form.frameImageUrl}
              frameInsetPx={form.frameInsetPx}
              framePadding={form.framePadding}
              contentScale={form.contentScale}
              contentGap={form.contentGap}
              verifyPosition={form.verifyPosition}
              certificateCode="CERT-2026-SAMPLE"
              verificationCode="VRF-SAMPLE"
              showLogo={form.showLogo}
              showTagline={form.showTagline}
              showSeal={form.showSeal}
              showVerifyCode={form.showVerifyCode}
              sealPosition={form.sealPosition}
              dualSignatory={form.dualSignatory}
              signatory2Title={form.signatory2Label}
              signature2ImageUrl={form.signature2ImageUrl}
            />
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold">Saved Templates ({filteredTemplates.length})</h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates..."
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs w-40"
                />
                <select
                  value={layoutFilter}
                  onChange={(e) => setLayoutFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-semibold bg-white"
                >
                  <option value="">All Layouts</option>
                  {Object.entries(LAYOUT_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>{v}</option>
                  ))}
                </select>
                <input ref={importInputRef} type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  <Upload className="w-3.5 h-3.5" /> Import JSON
                </button>
              </div>
            </div>
            {loading ? (
              <LoadingSkeleton rows={3} />
            ) : filteredTemplates.length === 0 ? (
              <EmptyState title="No templates found" message="Create a template on the left or adjust your filters." />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredTemplates.map((tpl) => {
                  const pColor = tpl.primaryColor || '#0a2558';
                  const aColor = tpl.accentColor || '#d4af37';
                  return (
                    <div key={tpl._id} className="rounded-xl border border-slate-200 overflow-hidden bg-white hover:shadow-md transition">
                      {/* Visual Mini-Thumbnail */}
                      <button
                        type="button"
                        onClick={() => setViewTemplate(tpl)}
                        className="relative w-full aspect-[1.414/1] bg-gradient-to-br from-white to-slate-100 overflow-hidden border-b border-slate-200 cursor-pointer block text-center"
                        style={{
                          borderTop: `3px solid ${aColor}`,
                          ...(tpl.backgroundImageUrl
                            ? { backgroundImage: `url(${tpl.backgroundImageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' }
                            : {}),
                        }}
                      >
                        {!tpl.backgroundImageUrl && (tpl.layoutStyle || 'ribbon') === 'ribbon' && (
                          <>
                            <svg viewBox="0 0 320 220" className="absolute top-0 left-0 w-[30%] pointer-events-none" preserveAspectRatio="none">
                              <path d="M0,0 L290,0 C190,25 90,95 0,210 Z" fill={pColor} />
                              <path d="M0,185 C85,90 175,28 280,0 L300,0 C190,32 95,100 0,208 Z" fill={aColor} />
                            </svg>
                            <svg viewBox="0 0 320 220" className="absolute bottom-0 right-0 w-[30%] pointer-events-none" preserveAspectRatio="none">
                              <path d="M320,220 L30,220 C130,195 230,125 320,10 Z" fill={pColor} />
                              <path d="M320,35 C235,130 145,192 40,220 L20,220 C130,188 225,120 320,12 Z" fill={aColor} />
                            </svg>
                          </>
                        )}
                        {!tpl.backgroundImageUrl && tpl.layoutStyle === 'classic_frame' && (
                          <div className="absolute inset-2 rounded-sm pointer-events-none" style={{ border: `3px double ${pColor}` }} />
                        )}
                        {!tpl.backgroundImageUrl && tpl.layoutStyle === 'modern_minimal' && (
                          <>
                            <div className="absolute top-0 bottom-0 left-0 w-3" style={{ backgroundColor: pColor }} />
                            <div className="absolute top-0 bottom-0 left-3 w-1" style={{ backgroundColor: aColor }} />
                          </>
                        )}
                        {tpl.layoutStyle === 'custom_frame' && tpl.frameImageUrl && (
                          <img src={tpl.frameImageUrl} alt="" className="absolute inset-0 w-full h-full object-fill pointer-events-none" />
                        )}
                        <div className="relative z-10 h-full flex flex-col items-center justify-center gap-1.5 px-4">
                          <span className="text-[11px] font-serif font-extrabold line-clamp-1" style={{ color: pColor }}>
                            {tpl.defaultTitle?.en || 'Certificate'}
                          </span>
                          <span className="px-3 py-0.5 rounded-full text-[8px] font-bold text-white" style={{ backgroundColor: pColor, border: `1px solid ${aColor}` }}>
                            Student Name
                          </span>
                        </div>
                      </button>

                      <div className="p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{tpl.name?.en}</div>
                            <div className="text-[10px] font-mono text-slate-400">{tpl.code}</div>
                          </div>
                          {tpl.isDefault && (
                            <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold shrink-0">
                              <Star className="w-2.5 h-2.5 fill-amber-500" /> Default
                            </span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-600">{LAYOUT_LABELS[tpl.layoutStyle] || 'Ribbon'}</span>
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700">Used by {tpl.usageCount || 0}</span>
                          {tpl.dualSignatory && (
                            <span className="px-2 py-0.5 rounded bg-purple-50 text-purple-700">2 Signatures</span>
                          )}
                          <button
                            type="button"
                            onClick={() => handleToggleActive(tpl)}
                            className={`ml-auto px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              tpl.isActive !== false ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {tpl.isActive !== false ? 'Active' : 'Hidden'}
                          </button>
                        </div>
                        <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-slate-100">
                          <Link
                            href={`/admin/school/certificates?templateId=${tpl._id}`}
                            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#0a2558] hover:bg-[#154296] text-white text-[10px] font-bold"
                          >
                            <Send className="w-2.5 h-2.5" /> Use
                          </Link>
                          <div className="flex items-center gap-1">
                            {!tpl.isDefault && (
                              <button type="button" onClick={() => setDefault(tpl._id)} className="px-2 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[10px] font-bold">
                                Default
                              </button>
                            )}
                            <button type="button" title="View" onClick={() => setViewTemplate(tpl)} className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700">
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" title="Download PDF" onClick={() => handleDownloadTemplatePdf(tpl)} className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100 text-slate-600">
                              <Download className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" title="Duplicate" onClick={() => handleDuplicate(tpl._id)} className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700">
                              <CopyPlus className="w-3.5 h-3.5" />
                            </button>
                            <button type="button" title="Edit" onClick={() => populateFormFromTemplate(tpl)} className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-slate-200 hover:bg-slate-100">
                              <SquarePen className="w-3.5 h-3.5 text-slate-600" />
                            </button>
                            <button type="button" title="Delete" onClick={() => setDeleteTarget(tpl)} className="w-7 h-7 inline-flex items-center justify-center rounded-lg border border-rose-200 hover:bg-rose-50 text-rose-600">
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full-size Template View Modal */}
      {viewTemplate && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setViewTemplate(null)}
        >
          <div
            className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3 border-b border-slate-200 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0" style={{ backgroundColor: viewTemplate.primaryColor || '#0a2558' }} />
                <span className="w-4 h-4 rounded-full border border-slate-300 shrink-0 -ml-3 ring-1 ring-white" style={{ backgroundColor: viewTemplate.accentColor || '#d4af37' }} />
                <span className="text-sm font-bold text-slate-900 truncate">
                  {viewTemplate.name?.en} <span className="font-mono text-xs text-slate-400">({viewTemplate.code})</span>
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Link
                  href={`/admin/school/certificates?templateId=${viewTemplate._id}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                >
                  <Send className="w-3.5 h-3.5" /> Use Template
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    const tpl = viewTemplate;
                    setViewTemplate(null);
                    populateFormFromTemplate(tpl);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold"
                >
                  <SquarePen className="w-3.5 h-3.5" /> Edit Template
                </button>
                <button
                  type="button"
                  onClick={() => setViewTemplate(null)}
                  className="p-1.5 rounded-lg hover:bg-slate-100"
                >
                  <X className="w-5 h-5 text-slate-500" />
                </button>
              </div>
            </div>
            <div className="p-5 bg-slate-200/80 overflow-x-auto">
              <CertificateCanvas
                primaryColor={viewTemplate.primaryColor || '#0a2558'}
                accentColor={viewTemplate.accentColor || '#d4af37'}
                layoutStyle={viewTemplate.layoutStyle || 'ribbon'}
                fontStyle={viewTemplate.fontStyle || 'classic_serif'}
                backgroundPattern={viewTemplate.backgroundPattern || 'dots'}
                backgroundOpacity={viewTemplate.backgroundOpacity ?? 100}
                schoolNameEn={schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap'}
                schoolNameKm={schoolSettings?.schoolName?.km || ''}
                logoUrl={schoolSettings?.logoUrl || ''}
                tagline={viewTemplate.tagline?.en || schoolSettings?.tagline?.en || 'Learn • Code • Innovate'}
                titleEn={viewTemplate.defaultTitle?.en || 'Certificate of Completion'}
                titleKm={viewTemplate.defaultTitle?.km || ''}
                introText={viewTemplate.introText ?? 'This is to certify that'}
                completionText={viewTemplate.completionText ?? 'has successfully completed the course'}
                coursePrefix={viewTemplate.coursePrefix ?? '</>'}
                studentNameEn={sample.studentNameEn}
                studentNameKm={sample.studentNameKm}
                courseLabel={sample.courseLabel}
                descriptionEn={viewTemplate.defaultDescription?.en || ''}
                descriptionKm={viewTemplate.defaultDescription?.km || ''}
                issueDateText="December 12, 2026"
                sessionsCount={viewTemplate.showSessions === false ? 0 : 20}
                signatoryName="School Director"
                signatoryTitle="Director"
                signatureImageUrl={viewTemplate.signatureImageUrl || ''}
                backgroundImageUrl={viewTemplate.backgroundImageUrl || ''}
                frameImageUrl={viewTemplate.frameImageUrl || ''}
                frameInsetPx={viewTemplate.frameInsetPx ?? 0}
                framePadding={viewTemplate.framePadding || null}
                contentScale={viewTemplate.contentScale ?? 100}
                contentGap={viewTemplate.contentGap || 'normal'}
                verifyPosition={viewTemplate.verifyPosition || 'top-right'}
                certificateCode="CERT-2026-SAMPLE"
                verificationCode="VRF-SAMPLE"
                showLogo={viewTemplate.showLogo !== false}
                showTagline={viewTemplate.showTagline !== false}
                showSeal={viewTemplate.showSeal !== false}
                showVerifyCode={viewTemplate.showVerifyCode !== false}
                sealPosition={viewTemplate.sealPosition || 'left'}
                dualSignatory={Boolean(viewTemplate.dualSignatory)}
                signatory2Title={viewTemplate.signatory2Label || 'Lead Instructor'}
                signature2ImageUrl={viewTemplate.signature2ImageUrl || ''}
              />
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Template"
        message={
          deleteTarget?.usageCount > 0
            ? `Warning: "${deleteTarget.name?.en}" is used by ${deleteTarget.usageCount} certificate(s). Delete it anyway?`
            : `Delete certificate template "${deleteTarget?.name?.en}"?`
        }
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            await adminFetch(`/admin/school/certificate-templates/${deleteTarget._id}`, { method: 'DELETE' });
            toast.success('Template deleted');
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
