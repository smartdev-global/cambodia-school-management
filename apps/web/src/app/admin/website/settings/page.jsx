'use client';

import { useEffect, useState } from 'react';
import { Save, Palette, RotateCcw } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { BilingualInput } from '@/components/admin/BilingualInput';
import { ImageUploadField } from '@/components/admin/ImageUploadField';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { isValidEmail, isValidPhone } from '@/lib/validators';
import { CambodiaAddressPicker, formatCambodiaAddress } from '@/components/CambodiaAddressPicker';
import { LoadingSkeleton, ErrorBanner } from '@/components/admin/AdminUi';

const DEFAULT_THEME = {
  preset: 'navy-gold',
  template: 'modern',
  headerStyle: 'light',
  primaryColor: '#0a2558',
  secondaryColor: '#1d6ef5',
  accentColor: '#facc15',
  pageBgColor: '#f8fafc',
  pageBgImage: '',
  cardRadius: 'rounded-2xl',
};

const THEME_PRESETS = [
  {
    id: 'navy-gold',
    name: 'Classic Navy & Gold',
    primaryColor: '#0a2558',
    secondaryColor: '#1d6ef5',
    accentColor: '#facc15',
    pageBgColor: '#f8fafc',
  },
  {
    id: 'stem-cyan',
    name: 'STEM Royal & Cyan',
    primaryColor: '#0f172a',
    secondaryColor: '#0284c7',
    accentColor: '#38bdf8',
    pageBgColor: '#f1f5f9',
  },
  {
    id: 'emerald-gold',
    name: 'Emerald Academy',
    primaryColor: '#064e3b',
    secondaryColor: '#10b981',
    accentColor: '#facc15',
    pageBgColor: '#f0fdf4',
  },
  {
    id: 'crimson-heritage',
    name: 'Crimson Heritage',
    primaryColor: '#7f1d1d',
    secondaryColor: '#dc2626',
    accentColor: '#fbbf24',
    pageBgColor: '#fef2f2',
  },
  {
    id: 'modern-indigo',
    name: 'Modern Indigo',
    primaryColor: '#1e1b4b',
    secondaryColor: '#4f46e5',
    accentColor: '#facc15',
    pageBgColor: '#f8fafc',
  },
];

export default function WebsiteSettingsPage() {
  const { toast } = useToast();
  const [showErrors, setShowErrors] = useState(false);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    schoolName: { km: '', en: '' },
    tagline: { km: '', en: '' },
    email: '',
    phone: '',
    address: { km: '', en: '' },
    cambodiaAddress: {},
    workingHours: { km: '', en: '' },
    footerDescription: { km: '', en: '' },
    copyrightText: { km: '', en: '' },
    footerQuickLinksTitle: { km: '', en: '' },
    footerExploreTitle: { km: '', en: '' },
    footerContactTitle: { km: '', en: '' },
    maintenanceMessage: { km: '', en: '' },
    headerCtaLabel: { km: '', en: '' },
    headerCtaUrl: '/admissions',
    socialLinks: { facebook: '', telegram: '', youtube: '' },
    defaultLanguage: 'en',
    careersEnabled: true,
    theme: { ...DEFAULT_THEME },
  });

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadSettings = () => {
    setLoading(true);
    setErrorMsg('');
    adminFetch('/admin/website/settings')
      .then((res) => {
        if (res.data && res.data.schoolName) {
          setForm((prev) => ({
            ...prev,
            ...res.data,
            theme: { ...DEFAULT_THEME, ...(res.data.theme || {}) },
          }));
        }
      })
      .catch((err) => setErrorMsg(err?.message || 'Failed to load website settings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadSettings();
  }, []);

  const save = async (e) => {
    e.preventDefault();
    if (saving || errorMsg) return;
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
    setSaving(true);
    try {
      await adminFetch('/admin/website/settings', { method: 'PUT', body: JSON.stringify(form) });
      setShowErrors(false);
      toast.success('Website settings saved & published');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminShell title="Website Settings & Footer" subtitle="Configure school branding, contact info, social links, and footer">
      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadSettings} />}
      {loading ? (
        <div className="bg-white rounded-xl border border-slate-200 p-6">
          <LoadingSkeleton rows={6} />
        </div>
      ) : (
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
                  ? 'border-rose-500 focus:ring-rose-200'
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
                  ? 'border-rose-500 focus:ring-rose-200'
                  : 'border-slate-300 focus:ring-[#1d6ef5]'
              }`}
            />
            {showErrors && form.phone?.trim() && !isValidPhone(form.phone) && (
              <p className="text-[11px] text-rose-600 mt-1">Please enter a valid phone number</p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">VATTIN / Tax ID (Invoices &amp; Receipts)</label>
            <input
              type="text"
              value={form.vattin || ''}
              onChange={(e) => setForm({ ...form, vattin: e.target.value })}
              placeholder="e.g. E116-2500002100"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">School Director Name (Official Documents)</label>
            <input
              type="text"
              value={form.directorName || ''}
              onChange={(e) => setForm({ ...form, directorName: e.target.value })}
              placeholder="e.g. Dr. Sok Vannak"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]"
            />
          </div>
        </div>

        <BilingualInput label="Campus Address" value={form.address} onChange={(address) => setForm({ ...form, address })} />
        <CambodiaAddressPicker
          label="Quick Fill Campus Address from Cambodia MEF Dataset"
          value={form.cambodiaAddress || {}}
          onChange={(addr) => {
            const km = formatCambodiaAddress(addr, 'km');
            const en = formatCambodiaAddress(addr, 'en');
            setForm((prev) => ({
              ...prev,
              cambodiaAddress: addr,
              address: {
                km: km || prev.address?.km || '',
                en: en || prev.address?.en || '',
              },
              mapEmbedUrl: prev.mapEmbedUrl || addr.mapEmbedUrl || '',
            }));
          }}
        />
        <BilingualInput label="Working Hours" value={form.workingHours} onChange={(workingHours) => setForm({ ...form, workingHours })} />
        <BilingualInput label="Footer Description" multiline value={form.footerDescription} onChange={(footerDescription) => setForm({ ...form, footerDescription })} />
        <BilingualInput label="Copyright Text" value={form.copyrightText} onChange={(copyrightText) => setForm({ ...form, copyrightText })} />
        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 pt-2 border-t border-slate-100">
          <div className="md:col-span-8">
            <BilingualInput
              label="Header & Footer CTA Button Label"
              value={form.headerCtaLabel || { km: '', en: '' }}
              onChange={(headerCtaLabel) => setForm({ ...form, headerCtaLabel })}
            />
          </div>
          <div className="md:col-span-4">
            <label className="block text-xs font-semibold text-slate-700 mb-1">CTA Target URL</label>
            <input
              type="text"
              placeholder="/admissions"
              value={form.headerCtaUrl || ''}
              onChange={(e) => setForm({ ...form, headerCtaUrl: e.target.value })}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
          <BilingualInput
            label="Footer Column 1 Heading"
            value={form.footerQuickLinksTitle || { km: '', en: '' }}
            onChange={(footerQuickLinksTitle) => setForm({ ...form, footerQuickLinksTitle })}
          />
          <BilingualInput
            label="Footer Column 2 Heading"
            value={form.footerExploreTitle || { km: '', en: '' }}
            onChange={(footerExploreTitle) => setForm({ ...form, footerExploreTitle })}
          />
          <BilingualInput
            label="Footer Column 3 Heading"
            value={form.footerContactTitle || { km: '', en: '' }}
            onChange={(footerContactTitle) => setForm({ ...form, footerContactTitle })}
          />
        </div>
        <BilingualInput
          label="Maintenance Mode Message"
          multiline
          value={form.maintenanceMessage || { km: '', en: '' }}
          onChange={(maintenanceMessage) => setForm({ ...form, maintenanceMessage })}
        />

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

        {/* THEME, COLORS, BACKGROUND & WEBSITE TEMPLATE */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 rounded-xl bg-[#0a2558] text-[#facc15] flex items-center justify-center">
                <Palette className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-sm font-extrabold text-slate-900">Theme, Colors, Background &amp; Template</h2>
                <p className="text-[11px] text-slate-500">Customize your school website color palette, background, and header style</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setForm({ ...form, theme: { ...DEFAULT_THEME } })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-xs font-semibold text-slate-600 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" /> Reset Default
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">1-Click School Color Presets</label>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {THEME_PRESETS.map((p) => {
                const active = form.theme?.preset === p.id;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        theme: {
                          ...DEFAULT_THEME,
                          ...(form.theme || {}),
                          preset: p.id,
                          primaryColor: p.primaryColor,
                          secondaryColor: p.secondaryColor,
                          accentColor: p.accentColor,
                          pageBgColor: p.pageBgColor,
                        },
                      })
                    }
                    className={`p-3 rounded-xl border text-left transition cursor-pointer bg-white ${
                      active ? 'border-[#1d6ef5] ring-2 ring-[#1d6ef5]/25 shadow-sm' : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: p.primaryColor }} />
                      <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: p.secondaryColor }} />
                      <span className="w-5 h-5 rounded-full border border-black/10" style={{ backgroundColor: p.accentColor }} />
                    </div>
                    <div className="text-[11px] font-bold text-slate-800 truncate">{p.name}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { key: 'primaryColor', label: 'Primary Color' },
              { key: 'secondaryColor', label: 'Secondary Color' },
              { key: 'accentColor', label: 'Accent / CTA Color' },
              { key: 'pageBgColor', label: 'Page Background' },
            ].map((c) => (
              <div key={c.key} className="bg-white rounded-xl border border-slate-200 p-3">
                <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">{c.label}</label>
                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={form.theme?.[c.key] || DEFAULT_THEME[c.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        theme: { ...DEFAULT_THEME, ...(form.theme || {}), preset: 'custom', [c.key]: e.target.value },
                      })
                    }
                    className="w-8 h-8 rounded-lg border border-slate-200 cursor-pointer p-0.5"
                  />
                  <input
                    type="text"
                    value={form.theme?.[c.key] || DEFAULT_THEME[c.key]}
                    onChange={(e) =>
                      setForm({
                        ...form,
                        theme: { ...DEFAULT_THEME, ...(form.theme || {}), preset: 'custom', [c.key]: e.target.value },
                      })
                    }
                    className="w-full text-xs font-mono border border-slate-200 rounded-lg px-2 py-1.5"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Website Template</label>
              <select
                value={form.theme?.template || 'modern'}
                onChange={(e) =>
                  setForm({ ...form, theme: { ...DEFAULT_THEME, ...(form.theme || {}), template: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="modern">Modern SaaS School</option>
                <option value="classic">Classic Academic</option>
                <option value="minimal">Clean Minimal</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Header Style</label>
              <select
                value={form.theme?.headerStyle || 'light'}
                onChange={(e) =>
                  setForm({ ...form, theme: { ...DEFAULT_THEME, ...(form.theme || {}), headerStyle: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="light">Light Clean Header</option>
                <option value="brand">Full Brand Color Header</option>
                <option value="glass">Frosted Glass Header</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Card Corner Style</label>
              <select
                value={form.theme?.cardRadius || 'rounded-2xl'}
                onChange={(e) =>
                  setForm({ ...form, theme: { ...DEFAULT_THEME, ...(form.theme || {}), cardRadius: e.target.value } })
                }
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="rounded-xl">Medium Rounded</option>
                <option value="rounded-2xl">Soft Rounded (Default)</option>
                <option value="rounded-3xl">Extra Rounded</option>
              </select>
            </div>
          </div>

          <ImageUploadField
            label="Optional Website Page Background Image"
            folder="branding"
            value={form.theme?.pageBgImage || ''}
            onChange={(pageBgImage) =>
              setForm({ ...form, theme: { ...DEFAULT_THEME, ...(form.theme || {}), pageBgImage } })
            }
          />

          {/* LIVE MINI PREVIEW */}
          <div className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">Live Theme Preview</div>
            <div
              className="rounded-xl border border-slate-200 overflow-hidden shadow-sm"
              style={{
                backgroundColor: form.theme?.pageBgColor || '#f8fafc',
                ...(form.theme?.pageBgImage
                  ? {
                      backgroundImage: `linear-gradient(rgba(255,255,255,0.85), rgba(255,255,255,0.9)), url("${resolveMediaUrl(form.theme.pageBgImage)}")`,
                      backgroundSize: 'cover',
                    }
                  : {}),
              }}
            >
              <div
                className="px-4 py-2 flex items-center justify-between text-xs font-bold"
                style={{
                  backgroundColor: form.theme?.headerStyle === 'brand' ? form.theme?.primaryColor || '#0a2558' : '#ffffff',
                  color: form.theme?.headerStyle === 'brand' ? '#ffffff' : form.theme?.primaryColor || '#0a2558',
                  borderBottom: '1px solid rgba(0,0,0,0.08)',
                }}
              >
                <span>{form.schoolName?.en || 'School Website'}</span>
                <span
                  className="px-2.5 py-1 rounded-full text-[10px] font-extrabold"
                  style={{
                    backgroundColor: form.theme?.accentColor || '#facc15',
                    color: form.theme?.primaryColor || '#0a2558',
                  }}
                >
                  Apply Now
                </span>
              </div>
              <div
                className="p-5 text-white"
                style={{
                  background: `linear-gradient(135deg, ${form.theme?.primaryColor || '#0a2558'} 0%, ${form.theme?.secondaryColor || '#1d6ef5'} 100%)`,
                }}
              >
                <div className="text-sm font-extrabold">Shaping Tomorrow&apos;s Leaders</div>
                <div className="text-[11px] opacity-85 mt-1">Bilingual Khmer &amp; International STEM Education</div>
              </div>
              <div className="p-4 flex gap-3">
                <div className={`flex-1 bg-white p-3 border border-slate-200 ${form.theme?.cardRadius || 'rounded-2xl'}`}>
                  <div className="text-xs font-bold" style={{ color: form.theme?.primaryColor || '#0a2558' }}>
                    Featured Card
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5">Preview card surface &amp; corner radius</div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Careers Page & Menu Visibility */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#0a2558]">Careers Page &amp; Menu Visibility</h3>
            <p className="text-xs text-slate-500">
              When disabled, the Careers link is automatically hidden from the website navigation menu and /careers returns 404.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={form.careersEnabled !== false}
              onChange={(e) => setForm({ ...form, careersEnabled: e.target.checked })}
              className="rounded border-slate-300"
            />
            Enable Careers Page
          </label>
        </div>

        {/* Announcement Notice Bar */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#0a2558]">Top Announcement Notice Bar</h3>
              <p className="text-xs text-slate-500">Show a slim dismissible bilingual notice bar above the public website header.</p>
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(form.announcementBar?.enabled)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    announcementBar: {
                      text: { km: '', en: '' },
                      linkUrl: '/apply',
                      bgColor: '#1d6ef5',
                      ...(form.announcementBar || {}),
                      enabled: e.target.checked,
                    },
                  })
                }
                className="rounded border-slate-300"
              />
              Enable Notice Bar
            </label>
          </div>
          <BilingualInput
            label="Announcement Text (EN / KM)"
            value={form.announcementBar?.text || { km: '', en: '' }}
            onChange={(text) =>
              setForm({
                ...form,
                announcementBar: { ...(form.announcementBar || {}), text },
              })
            }
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Link URL</label>
              <input
                type="text"
                value={form.announcementBar?.linkUrl ?? '/apply'}
                onChange={(e) =>
                  setForm({
                    ...form,
                    announcementBar: { ...(form.announcementBar || {}), linkUrl: e.target.value },
                  })
                }
                placeholder="/apply"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Background Color</label>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={form.announcementBar?.bgColor || '#1d6ef5'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      announcementBar: { ...(form.announcementBar || {}), bgColor: e.target.value },
                    })
                  }
                  className="w-9 h-9 rounded-lg border border-slate-200 p-0.5 cursor-pointer"
                />
                <input
                  type="text"
                  value={form.announcementBar?.bgColor || '#1d6ef5'}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      announcementBar: { ...(form.announcementBar || {}), bgColor: e.target.value },
                    })
                  }
                  className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs font-mono bg-white"
                />
              </div>
            </div>
          </div>
        </div>

        <button type="submit" className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer">
          <Save className="w-4 h-4" /> Save Settings
        </button>
      </form>
      )}
    </AdminShell>
  );
}
