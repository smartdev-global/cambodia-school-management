'use client';

import { useEffect, useState } from 'react';
import {
  Plus,
  RotateCcw,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Save,
  Type,
  AlignLeft,
  Phone,
  Mail,
  CircleDot,
  CheckSquare,
  ChevronDown,
  Calendar,
  Hash,
  Send,
  Smartphone,
  Monitor,
  ExternalLink,
  SlidersHorizontal,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';

const FIELD_TYPES = [
  { value: 'short_text', label: 'Short Text', icon: Type },
  { value: 'paragraph', label: 'Paragraph', icon: AlignLeft },
  { value: 'phone', label: 'Phone Number', icon: Phone },
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'single_choice', label: 'Single Choice', icon: CircleDot },
  { value: 'multiple_choice', label: 'Multiple Choice', icon: CheckSquare },
  { value: 'dropdown', label: 'Dropdown Select', icon: ChevronDown },
  { value: 'date', label: 'Date Picker', icon: Calendar },
  { value: 'number', label: 'Number', icon: Hash },
];

const CHOICE_TYPES = new Set(['single_choice', 'multiple_choice', 'dropdown']);

function makeNewField(type = 'short_text', index = 1) {
  const typeMeta = FIELD_TYPES.find((t) => t.value === type) || FIELD_TYPES[0];
  const uid = `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    id: uid,
    name: `field_${index}_${Math.random().toString(36).slice(2, 5)}`,
    type,
    label: { en: `${typeMeta.label} ${index}`, km: '' },
    placeholder: { en: `Enter ${typeMeta.label.toLowerCase()}`, km: '' },
    required: false,
    width: type === 'paragraph' ? 'full' : 'half',
    options: CHOICE_TYPES.has(type)
      ? [
          { value: 'option_1', label: { en: 'Option 1', km: 'ជម្រើស ១' } },
          { value: 'option_2', label: { en: 'Option 2', km: 'ជម្រើស ២' } },
        ]
      : [],
    sortOrder: index - 1,
  };
}

function makeBlankForm() {
  return {
    _id: null,
    slug: '',
    title: { en: '', km: '' },
    description: { en: '', km: '' },
    submitLabel: { en: 'Submit Form', km: 'ផ្ញើទម្រង់' },
    successTitle: { en: 'Thank you! We received your submission.', km: 'សូមអរគុណ! យើងខ្ញុំបានទទួលព័ត៌មានរបស់លោកអ្នក។' },
    successMessage: { en: 'Our team will review and contact you shortly.', km: 'ក្រុមការងារនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។' },
    inquiryType: 'custom',
    isSystem: false,
    status: 'active',
    fields: [makeNewField('short_text', 1)],
  };
}

export default function DynamicFormsPage() {
  const { toast } = useToast();
  const [forms, setForms] = useState([]);
  const [activeForm, setActiveForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showErrors, setShowErrors] = useState(false);
  const [openTypeMenuFor, setOpenTypeMenuFor] = useState(null);
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [showBottomAddMenu, setShowBottomAddMenu] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [previewMode, setPreviewMode] = useState('desktop');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const loadForms = async (selectId = null) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await adminFetch('/admin/website/forms');
      const list = res.data || [];
      setForms(list);
      if (selectId) {
        const found = list.find((f) => f._id === selectId);
        if (found) setActiveForm(structuredClone(found));
      } else if (!activeForm && list.length > 0) {
        setActiveForm(structuredClone(list[0]));
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load forms');
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadForms();
  }, []);

  const selectForm = (form) => {
    setShowErrors(false);
    setOpenTypeMenuFor(null);
    setShowAddMenu(false);
    setShowBottomAddMenu(false);
    setActiveForm(structuredClone(form));
  };

  const handleCreateNew = () => {
    setShowErrors(false);
    setShowSettings(true);
    setActiveForm(makeBlankForm());
  };

  const updateField = (index, patch) => {
    setActiveForm((prev) => {
      const nextFields = prev.fields.map((f, idx) => (idx === index ? { ...f, ...patch } : f));
      return { ...prev, fields: nextFields };
    });
  };

  const changeFieldType = (index, newType) => {
    setActiveForm((prev) => {
      const nextFields = prev.fields.map((f, idx) => {
        if (idx !== index) return f;
        const needsOptions = CHOICE_TYPES.has(newType);
        return {
          ...f,
          type: newType,
          options:
            needsOptions && (!f.options || f.options.length === 0)
              ? [
                  { value: 'option_1', label: { en: 'Option 1', km: 'ជម្រើស ១' } },
                  { value: 'option_2', label: { en: 'Option 2', km: 'ជម្រើស ២' } },
                ]
              : f.options || [],
        };
      });
      return { ...prev, fields: nextFields };
    });
    setOpenTypeMenuFor(null);
  };

  const addField = (type = 'short_text') => {
    setActiveForm((prev) => ({
      ...prev,
      fields: [...(prev.fields || []), makeNewField(type, (prev.fields?.length || 0) + 1)],
    }));
    setShowAddMenu(false);
    setShowBottomAddMenu(false);
  };

  const moveField = (index, dir) => {
    setActiveForm((prev) => {
      const target = index + dir;
      if (target < 0 || target >= prev.fields.length) return prev;
      const next = [...prev.fields];
      const [item] = next.splice(index, 1);
      next.splice(target, 0, item);
      return { ...prev, fields: next };
    });
  };

  const duplicateField = (index) => {
    setActiveForm((prev) => {
      const src = prev.fields[index];
      const clone = {
        ...structuredClone(src),
        id: `field_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: `${src.name}_copy_${Math.random().toString(36).slice(2, 4)}`,
        label: { en: `${src.label?.en || ''} (Copy)`.trim(), km: src.label?.km || '' },
      };
      const next = [...prev.fields];
      next.splice(index + 1, 0, clone);
      return { ...prev, fields: next };
    });
  };

  const removeField = (index) => {
    setActiveForm((prev) => {
      if (prev.fields.length <= 1) {
        toast.error('A form must have at least one field');
        return prev;
      }
      return { ...prev, fields: prev.fields.filter((_, idx) => idx !== index) };
    });
  };

  const addOption = (fieldIndex) => {
    setActiveForm((prev) => {
      const nextFields = prev.fields.map((f, idx) => {
        if (idx !== fieldIndex) return f;
        const n = (f.options?.length || 0) + 1;
        return {
          ...f,
          options: [...(f.options || []), { value: `option_${n}`, label: { en: `Option ${n}`, km: '' } }],
        };
      });
      return { ...prev, fields: nextFields };
    });
  };

  const updateOption = (fieldIndex, optIndex, patch) => {
    setActiveForm((prev) => {
      const nextFields = prev.fields.map((f, idx) => {
        if (idx !== fieldIndex) return f;
        const opts = (f.options || []).map((o, oi) => (oi === optIndex ? { ...o, ...patch } : o));
        return { ...f, options: opts };
      });
      return { ...prev, fields: nextFields };
    });
  };

  const removeOption = (fieldIndex, optIndex) => {
    setActiveForm((prev) => {
      const nextFields = prev.fields.map((f, idx) => {
        if (idx !== fieldIndex) return f;
        return { ...f, options: (f.options || []).filter((_, oi) => oi !== optIndex) };
      });
      return { ...prev, fields: nextFields };
    });
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!activeForm) return;
    setShowErrors(true);

    const missingTitle = !activeForm.title?.en?.trim();
    const missingFieldLabel = (activeForm.fields || []).some((f) => !f.label?.en?.trim());
    if (missingTitle || missingFieldLabel) {
      if (missingTitle) setShowSettings(true);
      toast.error('Please fill in all required fields marked with *');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        slug: activeForm.slug,
        title: activeForm.title,
        description: activeForm.description,
        submitLabel: activeForm.submitLabel,
        successTitle: activeForm.successTitle,
        successMessage: activeForm.successMessage,
        inquiryType: activeForm.inquiryType,
        status: activeForm.status,
        fields: activeForm.fields.map((f, idx) => ({ ...f, sortOrder: idx })),
      };

      let saved;
      if (activeForm._id) {
        const res = await adminFetch(`/admin/website/forms/${activeForm._id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        saved = res.data;
        toast.success('Dynamic form saved!');
      } else {
        const res = await adminFetch('/admin/website/forms', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        saved = res.data;
        toast.success('New dynamic form created!');
      }
      setShowErrors(false);
      await loadForms(saved._id);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleResetTemplate = async () => {
    if (!activeForm?._id || !activeForm.isSystem) return;
    try {
      const res = await adminFetch(`/admin/website/forms/${activeForm._id}/reset-template`, {
        method: 'POST',
      });
      toast.success('Form reset to default template');
      await loadForms(res.data._id);
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeleteForm = async () => {
    if (!deleteTarget?._id) return;
    try {
      await adminFetch(`/admin/website/forms/${deleteTarget._id}`, { method: 'DELETE' });
      toast.success('Form deleted');
      setDeleteTarget(null);
      setActiveForm(null);
      await loadForms();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const requiredCount = (activeForm?.fields || []).filter((f) => f.required).length;

  return (
    <AdminShell
      title="Dynamic Form Builder"
      subtitle="Create and customize Contact, Admission, and custom website forms with live preview"
    >
      <ErrorBanner message={errorMsg} onRetry={() => loadForms()} />
      {/* Top Form Selector Bar */}
      <div className="bg-white rounded-2xl border border-slate-200 p-4 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
        <div className="flex flex-wrap items-center gap-2">
          {forms.map((f) => {
            const isSelected = activeForm?._id === f._id;
            return (
              <button
                key={f._id}
                type="button"
                onClick={() => selectForm(f)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold transition flex items-center gap-2 border ${
                  isSelected
                    ? 'bg-[#0a2558] text-white border-[#0a2558] shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span>{f.title?.en || f.slug}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] uppercase ${
                    isSelected ? 'bg-white/15 text-[#facc15]' : 'bg-slate-200/80 text-slate-600'
                  }`}
                >
                  {f.slug}
                </span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={handleCreateNew}
            className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#facc15] hover:bg-[#eab308] text-[#0a2558] transition inline-flex items-center gap-1.5 shadow-sm"
          >
            <Plus className="w-3.5 h-3.5" /> New Dynamic Form
          </button>
        </div>

        <div className="flex items-center gap-2">
          {activeForm?._id && (
            <a
              href={`/forms/${activeForm.slug}`}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" /> Open Live Form
            </a>
          )}
          {activeForm?._id && !activeForm.isSystem && (
            <button
              type="button"
              onClick={() => setDeleteTarget(activeForm)}
              className="px-3 py-2 rounded-xl border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1.5"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete Form
            </button>
          )}
          <button
            type="button"
            disabled={saving || !activeForm}
            onClick={handleSave}
            className="px-4 py-2 rounded-xl bg-[#1d6ef5] hover:bg-[#154296] text-white text-xs font-bold inline-flex items-center gap-1.5 disabled:opacity-60 shadow-sm"
          >
            <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Form'}
          </button>
        </div>
      </div>

      {loading || !activeForm ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-500">
          Loading form builder...
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* LEFT: Form Fields Configuration (Pic 3 & Pic 4 layout) */}
          <div className="xl:col-span-7 space-y-4">
            {/* Collapsible Form Metadata Settings */}
            <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
              <button
                type="button"
                onClick={() => setShowSettings((v) => !v)}
                className="w-full px-5 py-3.5 flex items-center justify-between text-left hover:bg-slate-50/80 transition"
              >
                <div className="flex items-center gap-2.5">
                  <SlidersHorizontal className="w-4 h-4 text-[#1d6ef5]" />
                  <div>
                    <span className="text-sm font-bold text-[#0a2558]">
                      Form Settings: {activeForm.title?.en || 'Untitled Form'}
                    </span>
                    <span className="ml-2 text-xs text-slate-500">
                      ({activeForm.isSystem ? 'Built-in Template' : 'Custom Form'})
                    </span>
                  </div>
                </div>
                <span className="text-xs font-semibold text-[#1d6ef5]">
                  {showSettings ? 'Hide Settings' : 'Edit Title & Settings'}
                </span>
              </button>

              {showSettings && (
                <div className="px-5 pb-5 pt-2 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Form Title (EN) <span className="text-rose-500">*</span>
                    </label>
                    <input
                      value={activeForm.title?.en || ''}
                      onChange={(e) =>
                        setActiveForm({ ...activeForm, title: { ...activeForm.title, en: e.target.value } })
                      }
                      placeholder="e.g. Scholarship Application"
                      className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                        showErrors && !activeForm.title?.en?.trim()
                          ? 'border-rose-500 focus:ring-rose-200'
                          : 'border-slate-300 focus:ring-[#1d6ef5]'
                      }`}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Form Title (KM)</label>
                    <input
                      value={activeForm.title?.km || ''}
                      onChange={(e) =>
                        setActiveForm({ ...activeForm, title: { ...activeForm.title, km: e.target.value } })
                      }
                      placeholder="ចំណងជើងទម្រង់ជាភាសាខ្មែរ"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Form Slug</label>
                    <input
                      disabled={activeForm.isSystem}
                      value={activeForm.slug || ''}
                      onChange={(e) => setActiveForm({ ...activeForm, slug: e.target.value })}
                      placeholder="auto-generated-from-title"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-100 disabled:text-slate-500"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Submit Button (EN)</label>
                      <input
                        value={activeForm.submitLabel?.en || ''}
                        onChange={(e) =>
                          setActiveForm({
                            ...activeForm,
                            submitLabel: { ...activeForm.submitLabel, en: e.target.value },
                          })
                        }
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                      <select
                        value={activeForm.status || 'active'}
                        onChange={(e) => setActiveForm({ ...activeForm, status: e.target.value })}
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                      >
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Fields Configuration Header Card (matching Pic 3 & Pic 4) */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-extrabold text-[#0a2558]">Form Fields Configuration</h2>
                    <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-semibold">
                      {activeForm.fields.length} fields total
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold">
                      {requiredCount} Required
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-1">
                    Configure dynamic fields collected on the website
                  </p>
                </div>

                <div className="flex items-center gap-2 relative">
                  {activeForm.isSystem && (
                    <button
                      type="button"
                      onClick={handleResetTemplate}
                      className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
                    >
                      <RotateCcw className="w-3.5 h-3.5" /> Reset Template
                    </button>
                  )}
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowAddMenu((v) => !v)}
                      className="px-3.5 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-sm"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Form Field
                    </button>
                    {showAddMenu && (
                      <div className="absolute right-0 mt-2 w-52 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-30">
                        {FIELD_TYPES.map((ft) => {
                          const Icon = ft.icon;
                          return (
                            <button
                              key={ft.value}
                              type="button"
                              onClick={() => addField(ft.value)}
                              className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1d6ef5] flex items-center gap-2.5"
                            >
                              <Icon className="w-4 h-4 text-slate-400" />
                              {ft.label}
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Field Cards List */}
              <div className="space-y-4 mt-4">
                {activeForm.fields.map((field, index) => {
                  const typeInfo = FIELD_TYPES.find((t) => t.value === field.type) || FIELD_TYPES[0];
                  const TypeIcon = typeInfo.icon;
                  const labelMissing = showErrors && !field.label?.en?.trim();
                  const isChoice = CHOICE_TYPES.has(field.type);

                  return (
                    <div
                      key={field.id}
                      className={`rounded-2xl border p-4 transition bg-white ${
                        labelMissing ? 'border-rose-400' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {/* Card Top Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2.5 relative">
                          <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[11px] font-bold">
                            #{String(index + 1).padStart(2, '0')}
                          </span>

                          {/* Field Type Dropdown Button */}
                          <div className="relative">
                            <button
                              type="button"
                              onClick={() => setOpenTypeMenuFor(openTypeMenuFor === field.id ? null : field.id)}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1d6ef5] border border-blue-200 text-xs font-semibold hover:bg-blue-100 transition"
                            >
                              <TypeIcon className="w-3.5 h-3.5" />
                              <span>{typeInfo.label}</span>
                              <ChevronDown className="w-3 h-3" />
                            </button>

                            {openTypeMenuFor === field.id && (
                              <div className="absolute left-0 mt-1.5 w-48 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-30">
                                {FIELD_TYPES.map((ft) => {
                                  const Icon = ft.icon;
                                  const active = ft.value === field.type;
                                  return (
                                    <button
                                      key={ft.value}
                                      type="button"
                                      onClick={() => changeFieldType(index, ft.value)}
                                      className={`w-full px-3.5 py-2 text-left text-xs font-medium flex items-center gap-2.5 ${
                                        active
                                          ? 'bg-blue-50 text-[#1d6ef5] font-bold'
                                          : 'text-slate-700 hover:bg-slate-50'
                                      }`}
                                    >
                                      <Icon className="w-4 h-4" />
                                      {ft.label}
                                    </button>
                                  );
                                })}
                              </div>
                            )}
                          </div>

                          <span className="text-sm font-bold text-slate-800 truncate max-w-[200px]">
                            {field.label?.en || 'Untitled Field'}
                          </span>
                        </div>

                        {/* Reorder, Required Switch, Clone, Delete */}
                        <div className="flex items-center gap-2">
                          <div className="inline-flex items-center border border-slate-200 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              disabled={index === 0}
                              onClick={() => moveField(index, -1)}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"
                              title="Move Up"
                            >
                              <ArrowUp className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={index === activeForm.fields.length - 1}
                              onClick={() => moveField(index, 1)}
                              className="p-1.5 text-slate-500 hover:bg-slate-100 border-l border-slate-200 disabled:opacity-30"
                              title="Move Down"
                            >
                              <ArrowDown className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => updateField(index, { required: !field.required })}
                            className={`inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-xs font-semibold transition ${
                              field.required
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                                : 'bg-slate-50 border-slate-200 text-slate-500'
                            }`}
                          >
                            <span>Required</span>
                            <span
                              className={`w-7 h-4 rounded-full relative transition ${
                                field.required ? 'bg-emerald-500' : 'bg-slate-300'
                              }`}
                            >
                              <span
                                className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${
                                  field.required ? 'left-3.5' : 'left-0.5'
                                }`}
                              />
                            </span>
                          </button>

                          <button
                            type="button"
                            onClick={() => duplicateField(index)}
                            className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                            title="Duplicate field"
                          >
                            <Copy className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeField(index)}
                            className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50"
                            title="Remove field"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      {/* Card Body Inputs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3">
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Field Label (EN) <span className="text-rose-500">*</span>
                          </label>
                          <input
                            value={field.label?.en || ''}
                            onChange={(e) =>
                              updateField(index, { label: { ...field.label, en: e.target.value } })
                            }
                            placeholder="Field Label"
                            className={`w-full rounded-lg border px-3 py-2 text-xs focus:outline-none focus:ring-2 ${
                              labelMissing
                                ? 'border-rose-500 focus:ring-rose-200'
                                : 'border-slate-300 focus:ring-[#1d6ef5]'
                            }`}
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Input Placeholder (EN)
                          </label>
                          <input
                            value={field.placeholder?.en || ''}
                            onChange={(e) =>
                              updateField(index, { placeholder: { ...field.placeholder, en: e.target.value } })
                            }
                            placeholder="Placeholder text..."
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                            Field Label (KM)
                          </label>
                          <input
                            value={field.label?.km || ''}
                            onChange={(e) =>
                              updateField(index, { label: { ...field.label, km: e.target.value } })
                            }
                            placeholder="ស្លាកជាភាសាខ្មែរ"
                            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Placeholder (KM)
                            </label>
                            <input
                              value={field.placeholder?.km || ''}
                              onChange={(e) =>
                                updateField(index, {
                                  placeholder: { ...field.placeholder, km: e.target.value },
                                })
                              }
                              placeholder="អក្សរណែនាំ..."
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                              Column Width
                            </label>
                            <select
                              value={field.width || 'half'}
                              onChange={(e) => updateField(index, { width: e.target.value })}
                              className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs bg-white"
                            >
                              <option value="half">Half (1/2)</option>
                              <option value="full">Full Width</option>
                            </select>
                          </div>
                        </div>
                      </div>

                      {/* Options Editor for Choice / Dropdown types */}
                      {isChoice && (
                        <div className="mt-3 pt-3 border-t border-slate-100">
                          <div className="flex items-center justify-between mb-2">
                            <span className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                              Choices / Options
                            </span>
                            <button
                              type="button"
                              onClick={() => addOption(index)}
                              className="text-xs font-semibold text-[#1d6ef5] hover:underline inline-flex items-center gap-1"
                            >
                              <Plus className="w-3 h-3" /> Add Option
                            </button>
                          </div>
                          <div className="space-y-2">
                            {(field.options || []).map((opt, oi) => (
                              <div key={oi} className="grid grid-cols-12 gap-2 items-center">
                                <input
                                  value={opt.label?.en || ''}
                                  onChange={(e) =>
                                    updateOption(index, oi, {
                                      label: { ...opt.label, en: e.target.value },
                                      value:
                                        opt.value ||
                                        e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '_') ||
                                        `opt_${oi + 1}`,
                                    })
                                  }
                                  placeholder="Option Label (EN)"
                                  className="col-span-5 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  value={opt.label?.km || ''}
                                  onChange={(e) =>
                                    updateOption(index, oi, { label: { ...opt.label, km: e.target.value } })
                                  }
                                  placeholder="Option Label (KM)"
                                  className="col-span-4 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                                />
                                <input
                                  value={opt.value || ''}
                                  onChange={(e) => updateOption(index, oi, { value: e.target.value })}
                                  placeholder="value"
                                  className="col-span-2 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-[11px] font-mono"
                                />
                                <button
                                  type="button"
                                  onClick={() => removeOption(index, oi)}
                                  className="col-span-1 p-1 text-rose-500 hover:bg-rose-50 rounded flex justify-center"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Dashed Add Form Field Button (matching Pic 3) */}
              <div className="relative mt-4">
                <button
                  type="button"
                  onClick={() => setShowBottomAddMenu((v) => !v)}
                  className="w-full py-3 rounded-xl border-2 border-dashed border-slate-200 hover:border-[#1d6ef5] hover:bg-blue-50/40 text-xs font-semibold text-slate-600 hover:text-[#1d6ef5] transition flex items-center justify-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Add Form Field{' '}
                  <span className="text-slate-400 font-normal">(Click to select field type)</span>
                </button>
                {showBottomAddMenu && (
                  <div className="absolute left-1/2 -translate-x-1/2 bottom-14 w-60 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 z-30">
                    {FIELD_TYPES.map((ft) => {
                      const Icon = ft.icon;
                      return (
                        <button
                          key={ft.value}
                          type="button"
                          onClick={() => addField(ft.value)}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-slate-700 hover:bg-blue-50 hover:text-[#1d6ef5] flex items-center gap-2.5"
                        >
                          <Icon className="w-4 h-4 text-slate-400" />
                          {ft.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT: Live Website Preview (Desktop / Mobile like Pic 1, 2, 3, 4) */}
          <div className="xl:col-span-5 xl:sticky xl:top-24">
            <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-sm">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-sm font-extrabold text-[#0a2558]">Live Form Preview</h3>
                  <p className="text-[11px] text-slate-500">Real-time preview of your website form</p>
                </div>
                <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                  <button
                    type="button"
                    onClick={() => setPreviewMode('desktop')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
                      previewMode === 'desktop' ? 'bg-white text-[#0a2558] shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    <Monitor className="w-3.5 h-3.5" /> Desktop
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewMode('mobile')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold inline-flex items-center gap-1 ${
                      previewMode === 'mobile' ? 'bg-white text-[#0a2558] shadow-sm' : 'text-slate-500'
                    }`}
                  >
                    <Smartphone className="w-3.5 h-3.5" /> Mobile
                  </button>
                </div>
              </div>

              <div
                className={`mx-auto transition-all ${
                  previewMode === 'mobile'
                    ? 'max-w-[340px] rounded-[28px] border-[6px] border-slate-800 p-3 bg-slate-50 shadow-lg'
                    : 'w-full'
                }`}
              >
                <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                  <div>
                    <h4 className="text-base font-extrabold text-[#0a2558]">
                      {activeForm.title?.en || 'Untitled Form'}
                    </h4>
                    {activeForm.description?.en && (
                      <p className="text-xs text-slate-500 mt-1">{activeForm.description.en}</p>
                    )}
                  </div>

                  <div className={`grid gap-3 ${previewMode === 'mobile' ? 'grid-cols-1' : 'grid-cols-1 md:grid-cols-2'}`}>
                    {activeForm.fields.map((f) => {
                      const colSpan =
                        previewMode === 'mobile' || f.width === 'full' ? 'md:col-span-2' : 'md:col-span-1';
                      const label = f.label?.en || f.name;
                      const ph = f.placeholder?.en || label;

                      return (
                        <div key={f.id} className={colSpan}>
                          <label className="block text-xs font-semibold text-slate-700 mb-1">
                            {label} {f.required && <span className="text-rose-500">*</span>}
                          </label>

                          {f.type === 'paragraph' ? (
                            <textarea
                              readOnly
                              rows={3}
                              placeholder={ph}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-slate-50/40"
                            />
                          ) : f.type === 'dropdown' ? (
                            <select
                              disabled
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-slate-50/40"
                            >
                              <option>{ph || 'Select an option...'}</option>
                              {(f.options || []).map((o, idx) => (
                                <option key={idx}>{o.label?.en || o.value}</option>
                              ))}
                            </select>
                          ) : f.type === 'single_choice' ? (
                            <div className="space-y-1.5 pt-0.5">
                              {(f.options || []).map((o, idx) => (
                                <label key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                                  <input type="radio" disabled name={`prev_${f.id}`} />
                                  <span>{o.label?.en || o.value}</span>
                                </label>
                              ))}
                            </div>
                          ) : f.type === 'multiple_choice' ? (
                            <div className="space-y-1.5 pt-0.5">
                              {(f.options || []).map((o, idx) => (
                                <label key={idx} className="flex items-center gap-2 text-xs text-slate-700">
                                  <input type="checkbox" disabled />
                                  <span>{o.label?.en || o.value}</span>
                                </label>
                              ))}
                            </div>
                          ) : (
                            <input
                              readOnly
                              type={
                                f.type === 'date'
                                  ? 'date'
                                  : f.type === 'number'
                                  ? 'number'
                                  : f.type === 'email'
                                  ? 'email'
                                  : 'text'
                              }
                              placeholder={ph}
                              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs bg-slate-50/40"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#facc15] text-[#0a2558] text-xs font-extrabold shadow-sm"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {activeForm.submitLabel?.en || 'Submit Inquiry'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Delete Dynamic Form"
        message={`Are you sure you want to delete "${deleteTarget?.title?.en || deleteTarget?.slug}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDeleteForm}
      />
    </AdminShell>
  );
}
