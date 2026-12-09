'use client';

import { useEffect, useMemo, useState } from 'react';
import { Send } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { t } from '@/lib/api';
import { isValidEmail, isValidPhone } from '@/lib/validators';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const FALLBACK_SCHEMAS = {
  contact: {
    slug: 'contact',
    inquiryType: 'contact',
    title: { km: 'ផ្ញើសារមកយើងខ្ញុំ', en: 'Send Us a Message' },
    submitLabel: { km: 'ផ្ញើសំណើ', en: 'Submit Inquiry' },
    successTitle: { km: 'សូមអរគុណ! យើងខ្ញុំបានទទួលសំណើរបស់លោកអ្នក។', en: 'Thank you! We received your inquiry.' },
    successMessage: {
      km: 'ក្រុមការងារចុះឈ្មោះនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។',
      en: 'Our admissions and support team will contact you shortly.',
    },
    fields: [
      { id: 'field_fullName', name: 'fullName', type: 'short_text', label: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' }, placeholder: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' }, required: true, width: 'half' },
      { id: 'field_phone', name: 'phone', type: 'phone', label: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' }, placeholder: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' }, required: true, width: 'half' },
      { id: 'field_email', name: 'email', type: 'email', label: { km: 'អ៊ីមែល', en: 'Email Address' }, placeholder: { km: 'អ៊ីមែល', en: 'Email Address' }, required: false, width: 'half' },
      { id: 'field_subject', name: 'subject', type: 'short_text', label: { km: 'ប្រធានបទ', en: 'Subject' }, placeholder: { km: 'ប្រធានបទ', en: 'Subject' }, required: false, width: 'half' },
      { id: 'field_message', name: 'message', type: 'paragraph', label: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' }, placeholder: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' }, required: true, width: 'full' },
    ],
  },
  admission: {
    slug: 'admission',
    inquiryType: 'admission',
    title: { km: 'ទម្រង់ស្នើសុំចុះឈ្មោះចូលរៀន', en: 'Online Admission Inquiry' },
    submitLabel: { km: 'ផ្ញើសំណើ', en: 'Submit Inquiry' },
    successTitle: { km: 'សូមអរគុណ! យើងខ្ញុំបានទទួលសំណើរបស់លោកអ្នក។', en: 'Thank you! We received your inquiry.' },
    successMessage: {
      km: 'ក្រុមការងារចុះឈ្មោះនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។',
      en: 'Our admissions and support team will contact you shortly.',
    },
    fields: [
      { id: 'field_fullName', name: 'fullName', type: 'short_text', label: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' }, placeholder: { km: 'ឈ្មោះពេញ', en: 'Parent / Full Name' }, required: true, width: 'half' },
      { id: 'field_phone', name: 'phone', type: 'phone', label: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' }, placeholder: { km: 'លេខទូរស័ព្ទ', en: 'Phone Number' }, required: true, width: 'half' },
      { id: 'field_email', name: 'email', type: 'email', label: { km: 'អ៊ីមែល', en: 'Email Address' }, placeholder: { km: 'អ៊ីមែល', en: 'Email Address' }, required: false, width: 'half' },
      { id: 'field_gradeApplying', name: 'gradeApplying', type: 'short_text', label: { km: 'កម្រិតថ្នាក់', en: 'Grade Applying For' }, placeholder: { km: 'កម្រិតថ្នាក់ (ឧ. ថ្នាក់ទី ១)', en: 'Grade Applying For (e.g. Grade 1)' }, required: false, width: 'half' },
      { id: 'field_studentName', name: 'studentName', type: 'short_text', label: { km: 'ឈ្មោះសិស្ស', en: 'Student Name' }, placeholder: { km: 'ឈ្មោះសិស្ស', en: 'Student Name' }, required: false, width: 'full' },
      { id: 'field_message', name: 'message', type: 'paragraph', label: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' }, placeholder: { km: 'សារ ឬសំណួររបស់លោកអ្នក', en: 'Your Message / Questions' }, required: true, width: 'full' },
    ],
  },
};

export function InquiryForm({ type = 'contact', formSlug = '', initialSchema = null }) {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const targetSlug = (formSlug || (type === 'admission' ? 'admission' : 'contact')).toLowerCase();

  const [schema, setSchema] = useState(() => initialSchema || FALLBACK_SCHEMAS[targetSlug] || FALLBACK_SCHEMAS.contact);
  const [values, setValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  useEffect(() => {
    if (initialSchema) {
      setSchema(initialSchema);
      return;
    }
    let cancelled = false;
    fetch(`${API_BASE}/public/forms/${encodeURIComponent(targetSlug)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (!cancelled && json?.data) setSchema(json.data);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [targetSlug, initialSchema]);

  const fields = useMemo(() => schema?.fields || [], [schema]);

  const getFieldValue = (field) => {
    if (values[field.name] !== undefined) return values[field.name];
    if (values[field.id] !== undefined) return values[field.id];
    return field.type === 'multiple_choice' ? [] : '';
  };

  const setFieldValue = (field, val) => {
    setValues((prev) => ({ ...prev, [field.name]: val }));
  };

  const getFieldError = (field) => {
    if (!showErrors) return '';
    const val = getFieldValue(field);
    const label = t(field.label, lang) || field.name;
    const isEmpty = Array.isArray(val) ? val.length === 0 : String(val ?? '').trim() === '';
    if (field.required && isEmpty) {
      return lang === 'km' ? `សូមបំពេញ ${label}` : `${label} is required`;
    }
    if (!isEmpty && field.type === 'email' && !isValidEmail(val)) {
      return lang === 'km' ? 'សូមបញ្ចូលអ៊ីមែលឱ្យបានត្រឹមត្រូវ' : 'Please enter a valid email address';
    }
    if (!isEmpty && field.type === 'phone' && !isValidPhone(val)) {
      return lang === 'km'
        ? 'សូមបញ្ចូលលេខទូរស័ព្ទត្រឹមត្រូវ (ឧ. 012 345 678 ឬ +855 23 888 999)'
        : 'Please enter a valid phone number (e.g. 012 345 678 or +855 23 888 999)';
    }
    return '';
  };

  const isFieldInvalid = (field) => Boolean(getFieldError(field));

  const fieldCls = (invalid) =>
    `w-full rounded-lg border px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 transition ${
      invalid
        ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200'
        : 'border-slate-300 focus:ring-[#1d6ef5]'
    }`;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);

    const hasError = fields.some((f) => {
      const val = getFieldValue(f);
      const isEmpty = Array.isArray(val) ? val.length === 0 : String(val ?? '').trim() === '';
      if (f.required && isEmpty) return true;
      if (!isEmpty && f.type === 'email' && !isValidEmail(val)) return true;
      if (!isEmpty && f.type === 'phone' && !isValidPhone(val)) return true;
      return false;
    });

    if (hasError) {
      toast.error(lang === 'km' ? 'សូមបំពេញព័ត៌មានដែលចាំបាច់ទាំងអស់' : 'Please fill in all required fields');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${API_BASE}/public/inquiries`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          formSlug: schema?.slug || targetSlug,
          type: schema?.inquiryType || type,
          values,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Submission failed');
      toast.success(lang === 'km' ? 'បានផ្ញើសំណើដោយជោគជ័យ!' : 'Your inquiry has been submitted!');
      setShowErrors(false);
      setSubmitted(true);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-6 text-emerald-900">
        <h3 className="font-bold text-base">
          {t(schema?.successTitle, lang) ||
            (lang === 'km' ? 'សូមអរគុណ! យើងខ្ញុំបានទទួលសំណើរបស់លោកអ្នក។' : 'Thank you! We received your inquiry.')}
        </h3>
        <p className="text-sm mt-1">
          {t(schema?.successMessage, lang) ||
            (lang === 'km'
              ? 'ក្រុមការងារចុះឈ្មោះនឹងទាក់ទងទៅលោកអ្នកវិញក្នុងពេលឆាប់ៗ។'
              : 'Our admissions and support team will contact you shortly.')}
        </p>
        <button
          type="button"
          onClick={() => {
            setValues({});
            setShowErrors(false);
            setSubmitted(false);
          }}
          className="mt-4 inline-flex items-center px-4 py-2 rounded-full bg-[#0a2558] text-white text-xs font-bold hover:bg-[#154296] transition"
        >
          {lang === 'km' ? 'ផ្ញើសំណើផ្សេងទៀត' : 'Send Another Inquiry'}
        </button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4 shadow-sm">
      <div>
        <h3 className="text-lg font-extrabold text-[#0a2558]">
          {t(schema?.title, lang) ||
            (type === 'admission'
              ? lang === 'km' ? 'ទម្រង់ស្នើសុំចុះឈ្មោះចូលរៀន' : 'Online Admission Inquiry'
              : lang === 'km' ? 'ផ្ញើសារមកយើងខ្ញុំ' : 'Send Us a Message')}
        </h3>
        {t(schema?.description, lang) && (
          <p className="text-xs text-slate-500 mt-1">{t(schema.description, lang)}</p>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {fields.map((field) => {
          const invalid = isFieldInvalid(field);
          const label = t(field.label, lang) || field.name;
          const placeholder = t(field.placeholder, lang) || label;
          const val = getFieldValue(field);
          const colSpan = field.width === 'full' ? 'md:col-span-2' : 'md:col-span-1';

          return (
            <div key={field.id || field.name} className={colSpan}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {label} {field.required && <span className="text-rose-500">*</span>}
              </label>

              {field.type === 'paragraph' ? (
                <textarea
                  required={field.required}
                  rows={4}
                  placeholder={placeholder}
                  value={val}
                  onChange={(e) => setFieldValue(field, e.target.value)}
                  className={fieldCls(invalid)}
                />
              ) : field.type === 'dropdown' ? (
                <select
                  required={field.required}
                  value={val}
                  onChange={(e) => setFieldValue(field, e.target.value)}
                  className={`${fieldCls(invalid)} bg-white`}
                >
                  <option value="">{placeholder || (lang === 'km' ? 'ជ្រើសរើស...' : 'Select an option...')}</option>
                  {(field.options || []).map((opt, idx) => (
                    <option key={opt.value || idx} value={opt.value}>
                      {t(opt.label, lang) || opt.value}
                    </option>
                  ))}
                </select>
              ) : field.type === 'single_choice' ? (
                <div
                  className={`rounded-lg border p-3 space-y-2 ${
                    invalid ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  {(field.options || []).map((opt, idx) => (
                    <label key={opt.value || idx} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                      <input
                        type="radio"
                        name={field.id || field.name}
                        value={opt.value}
                        checked={val === opt.value}
                        onChange={() => setFieldValue(field, opt.value)}
                        className="text-[#1d6ef5] focus:ring-[#1d6ef5]"
                      />
                      <span>{t(opt.label, lang) || opt.value}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === 'multiple_choice' ? (
                <div
                  className={`rounded-lg border p-3 space-y-2 ${
                    invalid ? 'border-rose-500 bg-rose-50/40' : 'border-slate-200 bg-slate-50/40'
                  }`}
                >
                  {(field.options || []).map((opt, idx) => {
                    const arr = Array.isArray(val) ? val : [];
                    const checked = arr.includes(opt.value);
                    return (
                      <label key={opt.value || idx} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...arr, opt.value]
                              : arr.filter((v) => v !== opt.value);
                            setFieldValue(field, next);
                          }}
                          className="rounded text-[#1d6ef5] focus:ring-[#1d6ef5]"
                        />
                        <span>{t(opt.label, lang) || opt.value}</span>
                      </label>
                    );
                  })}
                </div>
              ) : (
                <input
                  required={field.required}
                  type={
                    field.type === 'email'
                      ? 'email'
                      : field.type === 'number'
                      ? 'number'
                      : field.type === 'date'
                      ? 'date'
                      : field.type === 'phone'
                      ? 'tel'
                      : 'text'
                  }
                  placeholder={placeholder}
                  value={val}
                  onChange={(e) => setFieldValue(field, e.target.value)}
                  className={fieldCls(invalid)}
                />
              )}

              {invalid && (
                <p className="text-[11px] text-rose-600 mt-1">
                  {getFieldError(field)}
                </p>
              )}
            </div>
          );
        })}
      </div>

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#facc15] hover:bg-[#eab308] text-[#0a2558] text-sm font-extrabold disabled:opacity-60 transition shadow-sm"
      >
        <Send className="w-4 h-4" />
        {submitting
          ? lang === 'km' ? 'កំពុងផ្ញើ...' : 'Submitting...'
          : t(schema?.submitLabel, lang) || (lang === 'km' ? 'ផ្ញើសំណើ' : 'Submit Inquiry')}
      </button>
    </form>
  );
}
