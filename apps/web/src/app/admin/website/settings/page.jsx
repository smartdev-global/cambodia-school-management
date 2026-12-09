'use client';

import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { isValidEmail, isValidPhone } from '@/lib/validators';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';

export default function WebsiteSettingsPage() {
  const { toast } = useToast();
  const [showErrors, setShowErrors] = useState(false);
  const [form, setForm] = useState({
    schoolName: { km: '', en: '' },
    tagline: { km: '', en: '' },
    email: '',
    phone: '',
    address: { km: '', en: '' },
    workingHours: { km: '', en: '' },
    footerDescription: { km: '', en: '' },
    copyrightText: { km: '', en: '' },
    socialLinks: { facebook: '', telegram: '', youtube: '' },
    defaultLanguage: 'en',
  });
  const [campusAddrPicker, setCampusAddrPicker] = useState({});

  useEffect(() => {
    adminFetch('/admin/website/settings')
      .then((res) => {
        if (res.data && res.data.schoolName) setForm((prev) => ({ ...prev, ...res.data }));
      })
      .catch(() => {});
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    const emailInvalid = Boolean(form.email?.trim()) && !isValidEmail(form.email);
    const phoneInvalid = Boolean(form.phone?.trim()) && !isValidPhone(form.phone);
    if (!form.schoolName?.en?.trim() || !form.schoolName?.km?.trim() || emailInvalid || phoneInvalid) {
      toast.error(
        emailInvalid
          ? 'Please enter a valid contact email address'
          : phoneInvalid
          ? 'Please enter a valid phone number (e.g. +855 23 888 999)'
          : 'Please fill in all required fields'
      );
      return;
    }
    try {
      await adminFetch('/admin/website/settings', { method: 'PUT', body: JSON.stringify(form) });
      setShowErrors(false);
      toast.success('Website settings saved & published');
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell title="Website Settings & Footer" subtitle="Configure school branding, contact info, social links, and footer">
      <form noValidate onSubmit={save} className="bg-white rounded-xl border border-slate-200 p-6 space-y-5">
        <BilingualInput label="School Name" required showError={showErrors} value={form.schoolName} onChange={(schoolName) => setForm({ ...form, schoolName })} />
        <BilingualInput label="Tagline" value={form.tagline} onChange={(tagline) => setForm({ ...form, tagline })} />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <ImageUploadField
            label="School Logo"
            folder="branding"
            value={form.logoUrl || ''}
            onChange={(logoUrl) => setForm({ ...form, logoUrl })}
          />
          <ImageUploadField
            label="Favicon"
            folder="branding"
            value={form.faviconUrl || ''}
            onChange={(faviconUrl) => setForm({ ...form, faviconUrl })}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Email</label>
            <input
              type="email"
              value={form.email || ''}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                showErrors && form.email?.trim() && !isValidEmail(form.email)
                  ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200'
                  : 'border-slate-300 focus:ring-[#1d6ef5]'
              }`}
            />
            {showErrors && form.email?.trim() && !isValidEmail(form.email) && (
              <p className="text-[11px] text-rose-600 mt-1">Please enter a valid email address</p>
            )}
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
            <input
              type="text"
              value={form.phone || ''}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+855 23 888 999"
              className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                showErrors && form.phone?.trim() && !isValidPhone(form.phone)
                  ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200'
                  : 'border-slate-300 focus:ring-[#1d6ef5]'
              }`}
            />
            {showErrors && form.phone?.trim() && !isValidPhone(form.phone) && (
              <p className="text-[11px] text-rose-600 mt-1">Please enter a valid phone number</p>
            )}
          </div>
        </div>

        <BilingualInput label="Campus Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
        <CambodiaAddressPicker
          label="Quick Fill Campus Address from Cambodia MEF Dataset"
          value={campusAddrPicker}
          onChange={(addr) => {
            setCampusAddrPicker(addr);
            const km = formatCambodiaAddress(addr, 'km');
            const en = formatCambodiaAddress(addr, 'en');
            if (km || en) {
              setForm((prev) => ({
                ...prev,
                address: {
                  km: km || prev.address?.km || '',
                  en: en || prev.address?.en || '',
                },
              }));
            }
          }}
        />
        <BilingualInput label="Working Hours" value={form.workingHours} onChange={(workingHours) => setForm({ ...form, workingHours })} />
        <BilingualInput label="Footer Description" multiline value={form.footerDescription} onChange={(footerDescription) => setForm({ ...form, footerDescription })} />
        <BilingualInput label="Copyright Text" value={form.copyrightText} onChange={(copyrightText) => setForm({ ...form, copyrightText })} />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Facebook URL</label>
            <input type="text" value={form.socialLinks?.facebook || ''} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, facebook: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Telegram URL</label>
            <input type="text" value={form.socialLinks?.telegram || ''} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, telegram: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">YouTube URL</label>
            <input type="text" value={form.socialLinks?.youtube || ''} onChange={(e) => setForm({ ...form, socialLinks: { ...form.socialLinks, youtube: e.target.value } })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>
    </AdminShell>
  );
}
