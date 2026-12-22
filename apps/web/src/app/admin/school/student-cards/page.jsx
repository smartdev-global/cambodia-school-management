'use client';

import { useEffect, useState, useMemo } from 'react';
import {
  IdCard,
  Printer,
  Phone,
  Mail,
  Globe,
  MapPin,
  Search,
  Award,
  User,
  Copy,
  Check,
  RotateCcw,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';

const COLOR_PRESETS = [
  { name: 'Royal Navy', primary: '#0a2558', accent: '#d4af37' },
  { name: 'Tech Cyan', primary: '#0c2d48', accent: '#0ea5e9' },
  { name: 'Emerald', primary: '#064e3b', accent: '#d4af37' },
  { name: 'Crimson', primary: '#7f1d1d', accent: '#f59e0b' },
];

/**
 * Subtle geometric circuit accent lines for the card body.
 */
function CircuitDecor({ color = '#0a2558', className = '' }) {
  return (
    <svg
      viewBox="0 0 180 120"
      fill="none"
      className={`pointer-events-none select-none ${className}`}
      aria-hidden="true"
    >
      <path d="M180 18H126L112 32H88" stroke={color} strokeWidth="1.2" opacity="0.12" />
      <circle cx="88" cy="32" r="2.5" fill={color} opacity="0.16" />
      <path d="M180 44H142L128 58H102" stroke={color} strokeWidth="1.2" opacity="0.1" />
      <circle cx="102" cy="58" r="2.5" fill={color} opacity="0.14" />
      <path d="M180 74H136L120 90H72" stroke={color} strokeWidth="1.2" opacity="0.1" />
      <circle cx="72" cy="90" r="2.5" fill={color} opacity="0.14" />
      <path d="M180 100H148L134 114" stroke={color} strokeWidth="1.2" opacity="0.08" />
    </svg>
  );
}

/**
 * Deterministic crisp SVG barcode graphic seeded from studentCode.
 */
function StudentBarcode({ code = 'STU-2026-001', className = 'w-[148px]', compact = false }) {
  const bars = useMemo(() => {
    const str = String(code || 'STU001');
    const out = [];
    let x = 0;
    for (let i = 0; i < 48; i += 1) {
      const ch = str.charCodeAt(i % str.length);
      const w = ((ch + i * 7) % 3) === 0 ? 3 : ((ch + i) % 2 === 0 ? 2 : 1);
      if (i % 2 === 0) out.push({ x, w });
      x += w + 1;
    }
    return { out, totalW: x };
  }, [code]);

  return (
    <div className={`flex flex-col items-center bg-white/95 rounded-lg px-2 py-1 border border-slate-200/80 shadow-xs ${className}`}>
      <svg viewBox={`0 0 ${bars.totalW} 32`} className={`${compact ? 'h-6' : 'h-7'} w-full`} preserveAspectRatio="none">
        {bars.out.map((b, idx) => (
          <rect key={idx} x={b.x} y={0} width={b.w} height={32} fill="#0f172a" />
        ))}
      </svg>
      <span className={`font-mono ${compact ? 'text-[8.5px]' : 'text-[9.5px]'} font-bold tracking-widest text-slate-800 mt-0.5 leading-none`}>
        {code}
      </span>
    </div>
  );
}

/**
 * Deterministic crisp SVG QR-style square pattern seeded from studentCode.
 */
function StudentQrBadge({ code = 'STU-2026-001', primaryColor = '#0a2558', sizeClass = 'w-14 h-14' }) {
  const modules = useMemo(() => {
    const str = String(code || 'STU001');
    const size = 15;
    const cells = [];
    const inFinder = (r, c) =>
      (r < 5 && c < 5) || (r < 5 && c >= size - 5) || (r >= size - 5 && c < 5);

    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (inFinder(r, c)) continue;
        const hash = (str.charCodeAt((r * 3 + c) % str.length) * (r + 5) + c * 17) % 7;
        if (hash < 3) cells.push({ r, c });
      }
    }
    return cells;
  }, [code]);

  const Finder = ({ x, y }) => (
    <g>
      <rect x={x} y={y} width={5} height={5} fill={primaryColor} />
      <rect x={x + 0.8} y={y + 0.8} width={3.4} height={3.4} fill="#ffffff" />
      <rect x={x + 1.5} y={y + 1.5} width={2} height={2} fill={primaryColor} />
    </g>
  );

  return (
    <div className="p-1.5 bg-white rounded-lg border border-slate-200 shadow-sm shrink-0">
      <svg viewBox="0 0 15 15" className={`${sizeClass} block`}>
        <Finder x={0} y={0} />
        <Finder x={10} y={0} />
        <Finder x={0} y={10} />
        {modules.map((m, i) => (
          <rect key={i} x={m.c} y={m.r} width={0.95} height={0.95} fill={primaryColor} />
        ))}
      </svg>
    </div>
  );
}

/**
 * Reusable CR80 Front Side Student ID Card
 */
function StudentCardFront({
  student,
  schoolNameEn,
  schoolNameKm,
  tagline,
  logoUrl,
  courseLabel,
  gradeLabel,
  validUntil,
  frontQuote,
  primaryColor,
  accentColor,
  compact = false,
}) {
  return (
    <div
      className={`relative w-full ${
        compact ? 'max-w-[430px]' : 'max-w-[560px]'
      } aspect-[1.586/1] rounded-[18px] overflow-hidden bg-gradient-to-br from-white via-[#f9fbff] to-[#edf3fb] shadow-xl border border-slate-200/90 flex flex-col`}
    >
      {/* Top Navy Header with Metallic Gold Ribbon */}
      <div
        className="relative px-5 py-2.5 flex items-center gap-3.5 overflow-hidden shrink-0"
        style={{ backgroundColor: primaryColor, minHeight: compact ? '27%' : '26%' }}
      >
        {/* Right diagonal gold & navy slashes */}
        <div
          className="absolute -right-8 -top-8 w-28 h-48 rotate-[22deg] opacity-95"
          style={{ background: `linear-gradient(135deg, ${accentColor}, #fef08a 55%, ${accentColor})` }}
        />
        <div
          className="absolute -right-12 -top-8 w-20 h-48 rotate-[22deg]"
          style={{ backgroundColor: primaryColor }}
        />
        <div
          className="absolute right-12 top-0 w-1 h-full rotate-[22deg] opacity-40"
          style={{ background: `linear-gradient(180deg, transparent, #fef08a, transparent)` }}
        />

        {logoUrl ? (
          <img
            src={resolveMediaUrl(logoUrl)}
            alt={schoolNameEn}
            className={`relative z-10 ${
              compact ? 'w-11 h-11' : 'w-14 h-14'
            } object-contain rounded-xl bg-white p-1 shadow-md shrink-0`}
          />
        ) : (
          <div
            className={`relative z-10 ${
              compact ? 'w-11 h-11' : 'w-14 h-14'
            } rounded-xl bg-white/15 border border-white/30 text-white flex items-center justify-center shrink-0`}
          >
            <Award className={compact ? 'w-6 h-6' : 'w-8 h-8'} />
          </div>
        )}

        <div className="relative z-10 text-left text-white min-w-0 pr-12">
          <div
            className={`${
              compact ? 'text-[15px]' : 'text-[20px]'
            } font-black leading-tight tracking-tight truncate`}
          >
            {schoolNameEn}
          </div>
          {schoolNameKm && (
            <div
              className={`${
                compact ? 'text-[10px]' : 'text-[12px]'
              } font-khmer opacity-90 truncate mt-0.5`}
            >
              {schoolNameKm}
            </div>
          )}
          <div
            className={`${
              compact ? 'text-[8.5px]' : 'text-[10px]'
            } italic opacity-85 mt-1 tracking-wide`}
          >
            — {tagline} —
          </div>
        </div>
      </div>

      {/* Gold divider bar */}
      <div
        className="h-[3.5px] w-full shrink-0"
        style={{ background: `linear-gradient(90deg, ${accentColor}, #fef08a, ${accentColor})` }}
      />

      {/* Card Body */}
      <div className={`relative flex-1 min-h-0 ${compact ? 'px-4 py-3' : 'px-5 py-3.5'} flex items-center gap-4 overflow-hidden`}>
        <CircuitDecor color={primaryColor} className="absolute right-0 top-1 w-44 h-28" />
        <CircuitDecor color={primaryColor} className="absolute left-0 bottom-0 w-36 h-24 rotate-180 opacity-60" />

        {/* Gold-bordered Student Photo (always fits cleanly inside body with visible rounded corners) */}
        <div
          className="relative z-10 h-full max-h-[100%] aspect-[3/4] rounded-xl overflow-hidden bg-slate-100 shrink-0 shadow-md flex items-center justify-center"
          style={{
            border: `3px solid ${accentColor}`,
            boxShadow: `0 6px 14px -4px rgba(10, 37, 88, 0.22)`,
          }}
        >
          {student.photoUrl ? (
            <img
              src={resolveMediaUrl(student.photoUrl)}
              alt={student.fullNameEn}
              className="w-full h-full object-cover object-top"
            />
          ) : (
            <User className="w-12 h-12 text-slate-400" />
          )}
        </div>

        {/* Details + QR */}
        <div className="relative z-10 flex-1 min-w-0 h-full flex flex-col justify-between py-0.5">
          {/* Clean Student ID Card Title Badge */}
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center ${
                compact ? 'px-3.5 py-1 text-[10px]' : 'px-4 py-1 text-[11.5px]'
              } rounded-md font-black uppercase tracking-[0.14em] text-white shadow-xs shrink-0`}
              style={{
                backgroundColor: primaryColor,
                borderLeft: `3.5px solid ${accentColor}`,
              }}
            >
              Student ID Card
            </span>
            <div
              className="flex-1 h-[2px] rounded-full opacity-75"
              style={{ background: `linear-gradient(90deg, ${accentColor}, transparent)` }}
            />
          </div>

          <div className="flex items-end justify-between gap-2 my-auto pt-1">
            <div
              className={`grid ${
                compact
                  ? 'grid-cols-[58px_6px_1fr] text-[10px] gap-y-1'
                  : 'grid-cols-[72px_8px_1fr] text-[12.5px] gap-y-1.5'
              } leading-snug text-slate-800 min-w-0 flex-1`}
            >
              <span className="font-bold text-slate-600">Full Name</span>
              <span className="text-slate-400">:</span>
              <span className="font-extrabold text-slate-900 truncate">{student.fullNameEn}</span>

              <span className="font-bold text-slate-600">Student ID</span>
              <span className="text-slate-400">:</span>
              <span className="font-mono font-bold text-slate-900 truncate">{student.studentCode}</span>

              <span className="font-bold text-slate-600">Course</span>
              <span className="text-slate-400">:</span>
              <span className="font-semibold capitalize truncate">{courseLabel}</span>

              <span className="font-bold text-slate-600">Grade</span>
              <span className="text-slate-400">:</span>
              <span className="font-semibold truncate">{gradeLabel}</span>

              <span className="font-bold text-slate-600">Valid Until</span>
              <span className="text-slate-400">:</span>
              <span className="font-semibold truncate">{validUntil}</span>
            </div>

            <StudentQrBadge
              code={student.studentCode}
              primaryColor={primaryColor}
              sizeClass={compact ? 'w-11 h-11' : 'w-14 h-14'}
            />
          </div>
        </div>
      </div>

      {/* Bottom Footer */}
      <div
        className={`relative ${
          compact ? 'h-8 px-4' : 'h-10 px-5'
        } flex items-center text-white overflow-hidden shrink-0`}
        style={{ backgroundColor: primaryColor }}
      >
        <span
          className={`${
            compact ? 'text-[10.5px]' : 'text-[13px]'
          } font-extrabold italic relative z-10 tracking-wide`}
        >
          {frontQuote}
        </span>
        <div
          className="absolute right-10 -bottom-4 w-12 h-20 -skew-x-[26deg]"
          style={{ background: `linear-gradient(135deg, ${accentColor}, #fde68a)` }}
        />
        <div
          className="absolute right-2 -bottom-4 w-4 h-20 -skew-x-[26deg] opacity-60"
          style={{ backgroundColor: accentColor }}
        />
      </div>
    </div>
  );
}

/**
 * Reusable CR80 Back Side Student ID Card
 */
function StudentCardBack({
  student,
  schoolNameEn,
  schoolNameKm,
  tagline,
  logoUrl,
  phone,
  email,
  website,
  address,
  backQuote,
  primaryColor,
  accentColor,
  compact = false,
}) {
  return (
    <div
      className={`relative w-full ${
        compact ? 'max-w-[430px]' : 'max-w-[560px]'
      } aspect-[1.586/1] rounded-[18px] overflow-hidden bg-gradient-to-br from-white via-[#f9fbff] to-[#edf3fb] shadow-xl border border-slate-200/90 flex flex-col`}
    >
      {/* Top Split Header: Navy School Brand + Angled Gold Tagline Ribbon */}
      <div
        className="relative flex items-stretch overflow-hidden shrink-0"
        style={{ backgroundColor: primaryColor, minHeight: compact ? '21%' : '20%' }}
      >
        {/* Left Brand (constrained so it NEVER collides with the gold ribbon) */}
        <div className="flex items-center gap-3 px-4 py-2 w-[61%] min-w-0 z-10">
          {logoUrl ? (
            <img
              src={resolveMediaUrl(logoUrl)}
              alt={schoolNameEn}
              className={`${
                compact ? 'w-9 h-9' : 'w-11 h-11'
              } object-contain rounded-xl bg-white p-0.5 shadow-sm shrink-0`}
            />
          ) : (
            <div
              className={`${
                compact ? 'w-9 h-9' : 'w-11 h-11'
              } rounded-xl bg-white/15 border border-white/30 text-white flex items-center justify-center shrink-0`}
            >
              <Award className={compact ? 'w-5 h-5' : 'w-6 h-6'} />
            </div>
          )}
          <div className="text-white min-w-0">
            <div
              className={`${
                compact ? 'text-[12px]' : 'text-[15.5px]'
              } font-black leading-tight truncate`}
            >
              {schoolNameEn}
            </div>
            {schoolNameKm && (
              <div
                className={`${
                  compact ? 'text-[8.5px]' : 'text-[10.5px]'
                } font-khmer opacity-85 truncate mt-0.5`}
              >
                {schoolNameKm}
              </div>
            )}
          </div>
        </div>

        {/* Right Gold Diagonal Ribbon */}
        <div
          className={`flex-1 flex items-center justify-end ${
            compact ? 'pr-3 pl-6 text-[9px]' : 'pr-5 pl-8 text-[11.5px]'
          } font-extrabold italic leading-tight text-right`}
          style={{
            background: `linear-gradient(135deg, ${accentColor}, #fef08a 58%, ${accentColor})`,
            color: primaryColor,
            clipPath: 'polygon(14% 0, 100% 0, 100% 100%, 0% 100%)',
          }}
        >
          <span className="truncate">{tagline}</span>
        </div>
      </div>

      {/* Gold bottom hairline under header */}
      <div
        className="h-[2.5px] w-full shrink-0"
        style={{ background: `linear-gradient(90deg, ${accentColor}, #fef08a, ${accentColor})` }}
      />

      {/* Body: Terms & Conditions + Contact + Barcode */}
      <div className={`relative flex-1 min-h-0 ${compact ? 'px-4 py-2' : 'px-5 py-2.5'} flex flex-col justify-between overflow-hidden`}>
        {/* Clean circular subtle watermark (no square box artifact) */}
        {logoUrl && (
          <div className="pointer-events-none select-none absolute right-5 top-2 w-20 h-20 rounded-full overflow-hidden opacity-[0.06] mix-blend-multiply">
            <img src={resolveMediaUrl(logoUrl)} alt="" className="w-full h-full object-contain scale-110" />
          </div>
        )}
        <CircuitDecor color={primaryColor} className="absolute right-0 bottom-0 w-44 h-28 opacity-75" />

        {/* Terms & Conditions */}
        <div className="space-y-1 relative z-10">
          <span
            className={`inline-block ${
              compact ? 'px-3 py-0.5 text-[9px]' : 'px-3.5 py-0.5 text-[10.5px]'
            } rounded-full font-extrabold text-white shadow-xs`}
            style={{ backgroundColor: primaryColor }}
          >
            Terms &amp; Conditions
          </span>
          <ul
            className={`${
              compact ? 'space-y-0.5 text-[8.5px]' : 'space-y-1 text-[10.5px]'
            } text-slate-700 font-medium leading-tight`}
          >
            <li className="flex items-start gap-1.5">
              <span style={{ color: accentColor }} className="font-black leading-none mt-0.5">•</span>
              <span>This card is the property of <strong>{schoolNameEn}</strong>.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span style={{ color: accentColor }} className="font-black leading-none mt-0.5">•</span>
              <span>It must be presented upon request.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span style={{ color: accentColor }} className="font-black leading-none mt-0.5">•</span>
              <span>Loss or damage must be reported immediately.</span>
            </li>
            <li className="flex items-start gap-1.5">
              <span style={{ color: accentColor }} className="font-black leading-none mt-0.5">•</span>
              <span>This card is non-transferable.</span>
            </li>
          </ul>
        </div>

        {/* Contact Info + Barcode */}
        <div className="flex items-end justify-between gap-3 relative z-10 pt-1">
          <div
            className={`${
              compact ? 'space-y-0.5 text-[8px]' : 'space-y-1 text-[9.5px]'
            } text-slate-700 min-w-0 flex-1`}
          >
            <div className="flex items-center gap-1.5">
              <Phone className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: accentColor }} />
              <span className="font-semibold truncate">{phone}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Mail className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: primaryColor }} />
              <span className="truncate">{email}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Globe className={compact ? 'w-2.5 h-2.5 shrink-0' : 'w-3 h-3 shrink-0'} style={{ color: primaryColor }} />
              <span className="truncate">{website}</span>
            </div>
            <div className="flex items-start gap-1.5">
              <MapPin className={`${compact ? 'w-2.5 h-2.5' : 'w-3 h-3'} shrink-0 mt-0.5`} style={{ color: primaryColor }} />
              <span className="line-clamp-2 leading-tight">{address}</span>
            </div>
          </div>

          <StudentBarcode
            code={student.studentCode}
            compact={compact}
            className={compact ? 'w-[122px] shrink-0' : 'w-[154px] shrink-0'}
          />
        </div>
      </div>

      {/* Bottom Footer */}
      <div
        className={`relative ${
          compact ? 'h-7 px-4' : 'h-9 px-5'
        } flex items-center justify-center text-white overflow-hidden shrink-0`}
        style={{ backgroundColor: primaryColor }}
      >
        <span
          className={`${
            compact ? 'text-[10.5px]' : 'text-[13px]'
          } font-extrabold italic relative z-10 tracking-wide`}
        >
          {backQuote}
        </span>
        <div
          className="absolute right-9 -bottom-4 w-11 h-20 -skew-x-[26deg]"
          style={{ background: `linear-gradient(135deg, ${accentColor}, #fde68a)` }}
        />
        <div
          className="absolute right-2 -bottom-4 w-3.5 h-20 -skew-x-[26deg] opacity-60"
          style={{ backgroundColor: accentColor }}
        />
      </div>
    </div>
  );
}

export default function StudentCardsPage() {
  const [students, setStudents] = useState([]);
  const [schoolSettings, setSchoolSettings] = useState(null);
  const [branchFilter, setBranchFilter] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState('');
  const [checkedIds, setCheckedIds] = useState([]);
  const [activeTab, setActiveTab] = useState('front'); // 'front' | 'back'
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedField, setCopiedField] = useState('');

  // Customizable card labels
  const defaultValidUntil = useMemo(() => `Dec 31, ${new Date().getFullYear() + 1}`, []);
  const [validUntil, setValidUntil] = useState(defaultValidUntil);
  const [frontQuote, setFrontQuote] = useState('Dream Big. Code Better.');
  const [backQuote, setBackQuote] = useState('Build a Smarter Future');
  const [courseOverride, setCourseOverride] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#0a2558');
  const [accentColor, setAccentColor] = useState('#d4af37');

  const copyHex = (field, value) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopiedField(field);
    setTimeout(() => setCopiedField(''), 1200);
  };

  const resetDesign = () => {
    setPrimaryColor('#0a2558');
    setAccentColor('#d4af37');
    setValidUntil(defaultValidUntil);
    setFrontQuote('Dream Big. Code Better.');
    setBackQuote('Build a Smarter Future');
    setCourseOverride('');
  };

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const qs = new URLSearchParams({ limit: '200' });
      if (branchFilter) qs.set('branchId', branchFilter);
      const res = await adminFetch(`/admin/school/students?${qs.toString()}`);
      const list = res.data || [];
      setStudents(list);
      if (list.length > 0 && !list.some((s) => s._id === selectedId)) {
        setSelectedId(list[0]._id);
      }
      fetch(`${getApiBase()}/public/settings`)
        .then((r) => (r.ok ? r.json() : null))
        .then((s) => { if (s?.data) setSchoolSettings(s.data); })
        .catch(() => {});
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load students');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    load();
  }, [branchFilter]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return students;
    return students.filter(
      (s) =>
        (s.fullNameEn || '').toLowerCase().includes(q) ||
        (s.fullNameKm || '').toLowerCase().includes(q) ||
        (s.studentCode || '').toLowerCase().includes(q)
    );
  }, [students, search]);

  const activeStudent = useMemo(
    () => students.find((s) => s._id === selectedId) || filtered[0] || null,
    [students, filtered, selectedId]
  );

  const checkedSet = useMemo(() => new Set(checkedIds), [checkedIds]);
  const allFilteredChecked = filtered.length > 0 && filtered.every((s) => checkedSet.has(s._id));

  const toggleCheck = (id) => {
    setCheckedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const toggleAllFiltered = () => {
    const filteredIds = filtered.map((s) => s._id);
    if (allFilteredChecked) {
      const fSet = new Set(filteredIds);
      setCheckedIds((prev) => prev.filter((id) => !fSet.has(id)));
    } else {
      setCheckedIds((prev) => Array.from(new Set([...prev, ...filteredIds])));
    }
  };

  const printTargets = useMemo(() => {
    if (checkedIds.length > 0) {
      return students.filter((s) => checkedSet.has(s._id));
    }
    return activeStudent ? [activeStudent] : [];
  }, [students, checkedIds, checkedSet, activeStudent]);

  const printPages = useMemo(() => {
    const pages = [];
    for (let i = 0; i < printTargets.length; i += 2) {
      pages.push(printTargets.slice(i, i + 2));
    }
    return pages;
  }, [printTargets]);

  const getStudentCardMeta = (st) => ({
    schoolNameEn: st?.branchId?.name?.en || schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap',
    schoolNameKm: st?.branchId?.name?.km || schoolSettings?.schoolName?.km || '',
    tagline: schoolSettings?.tagline?.en || 'Learn • Code • Innovate',
    logoUrl: st?.branchId?.logoUrl || schoolSettings?.logoUrl || '',
    phone: st?.branchId?.phone || schoolSettings?.phone || '+855 23 456 789',
    email: st?.branchId?.email || schoolSettings?.email || 'info@school.edu.kh',
    website: schoolSettings?.websiteUrl || 'www.school.edu.kh',
    address: st?.branchId?.address?.en || schoolSettings?.address?.en || 'Phnom Penh, Cambodia',
    courseLabel:
      courseOverride.trim() ||
      (st?.subjectIds?.[0]?.name?.en) ||
      (st?.programTrack || 'Bilingual').replace(/_/g, ' '),
    gradeLabel: st?.gradeId?.name?.en || st?.gradeLevel || '—',
  });

  const activeMeta = getStudentCardMeta(activeStudent);
  const { schoolNameEn, schoolNameKm, tagline, logoUrl, phone, email, website, address, courseLabel, gradeLabel } = activeMeta;

  const handlePrintCards = () => {
    const src = document.getElementById('student-card-printable');
    if (!src) {
      window.print();
      return;
    }
    document.getElementById('sc-direct-print-root')?.remove();
    document.getElementById('sc-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'sc-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);

    const style = document.createElement('style');
    style.id = 'sc-print-style';
    style.textContent = `
      @page { size: A4 landscape; margin: 0; }
      @media print {
        html, body {
          background: #ffffff !important;
          margin: 0 !important;
          padding: 0 !important;
          height: auto !important;
          overflow: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        body.printing-sc > *:not(#sc-direct-print-root) { display: none !important; }
        #sc-direct-print-root {
          display: block !important;
          width: 100% !important;
          padding: 0 !important;
        }
        #sc-direct-print-root * {
          visibility: visible !important;
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        #sc-direct-print-root #student-card-printable {
          display: block !important;
          width: 100% !important;
          padding: 0 !important;
        }
        #sc-direct-print-root .sc-print-page {
          display: flex !important;
          flex-direction: column !important;
          justify-content: flex-start !important;
          gap: 10mm !important;
          width: 100% !important;
          min-height: 205mm !important;
          padding: 12mm 10mm !important;
          box-sizing: border-box !important;
          break-after: page !important;
          page-break-after: always !important;
        }
        #sc-direct-print-root .sc-print-page:last-child {
          break-after: auto !important;
          page-break-after: auto !important;
        }
        #sc-direct-print-root .sc-card-pair {
          display: grid !important;
          grid-template-columns: 1fr 1fr !important;
          gap: 10mm !important;
          width: 100% !important;
          align-items: start !important;
          justify-items: center !important;
          break-inside: avoid !important;
          page-break-inside: avoid !important;
        }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-sc');
    const cleanup = () => {
      document.body.classList.remove('printing-sc');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Student Card Management"
      subtitle="Preview, customize, and print bilingual Front & Back Student ID Cards with your school branding"
      actions={
        <button
          type="button"
          onClick={handlePrintCards}
          disabled={printTargets.length === 0}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
        >
          <Printer className="w-4 h-4" />
          {checkedIds.length > 0
            ? `Print Selected (${checkedIds.length})`
            : 'Print Front & Back'}
        </button>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT: Student Picker & Card Customization */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold flex items-center gap-1.5 text-slate-900">
                <IdCard className="w-4 h-4 text-[#0a2558]" /> Select Student
              </h2>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                {filtered.length}
              </span>
            </div>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search Student ID or name..."
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:border-[#0a2558] outline-none pl-8 pr-3 py-2 text-xs transition"
              />
            </div>
            <div className="flex items-center justify-between gap-2 px-1">
              <label className="inline-flex items-center gap-2 text-[11px] font-semibold text-slate-600 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={allFilteredChecked}
                  onChange={toggleAllFiltered}
                  disabled={filtered.length === 0}
                  className="w-3.5 h-3.5 rounded border-slate-300 text-[#0a2558] accent-[#0a2558] cursor-pointer"
                />
                Select All ({filtered.length})
              </label>
              {checkedIds.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-[#0a2558]">
                    {checkedIds.length} selected
                  </span>
                  <button
                    type="button"
                    onClick={() => setCheckedIds([])}
                    className="text-[10.5px] font-semibold text-rose-600 hover:underline cursor-pointer"
                  >
                    Clear
                  </button>
                </div>
              )}
            </div>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200">
              {loading ? (
                <div className="p-3"><LoadingSkeleton rows={4} /></div>
              ) : filtered.length === 0 ? (
                <div className="p-3"><EmptyState title="No students found" message="Enroll a student first." /></div>
              ) : (
                filtered.map((s) => {
                  const active = activeStudent?._id === s._id;
                  const isChecked = checkedSet.has(s._id);
                  return (
                    <div
                      key={s._id}
                      onClick={() => setSelectedId(s._id)}
                      className={`w-full px-3 py-2.5 flex items-center justify-between gap-2 text-left transition cursor-pointer ${
                        active ? 'bg-blue-50/90 text-[#0a2558]' : isChecked ? 'bg-slate-50 text-slate-800' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleCheck(s._id)}
                          onClick={(e) => e.stopPropagation()}
                          aria-label={`Select ${s.fullNameEn}`}
                          className="w-3.5 h-3.5 rounded border-slate-300 text-[#0a2558] accent-[#0a2558] shrink-0 cursor-pointer"
                        />
                        {s.photoUrl ? (
                          <img src={resolveMediaUrl(s.photoUrl)} alt="" className="w-9 h-9 rounded-full object-cover object-top border border-slate-200 shrink-0" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-[#0a2558] shrink-0">
                            {(s.fullNameEn || 'S').charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="text-xs font-bold truncate">{s.fullNameEn}</div>
                          <div className="text-[10px] font-mono text-slate-500">{s.studentCode} • {s.gradeId?.code || s.gradeLevel}</div>
                        </div>
                      </div>
                      {active && <Check className="w-4 h-4 text-[#0a2558] shrink-0" />}
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3.5 shadow-xs">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">Card Customization</h3>
              <button
                type="button"
                onClick={resetDesign}
                className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-slate-500 hover:text-[#0a2558] transition cursor-pointer"
                title="Reset to default style"
              >
                <RotateCcw className="w-3 h-3" /> Reset
              </button>
            </div>

            {/* Quick Color Presets */}
            <div className="space-y-1.5">
              <label className="block text-[10px] font-semibold text-slate-500">Quick Theme Presets</label>
              <div className="flex flex-wrap gap-1.5">
                {COLOR_PRESETS.map((p) => {
                  const selected = primaryColor.toLowerCase() === p.primary && accentColor.toLowerCase() === p.accent;
                  return (
                    <button
                      key={p.name}
                      type="button"
                      onClick={() => {
                        setPrimaryColor(p.primary);
                        setAccentColor(p.accent);
                      }}
                      className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-semibold transition cursor-pointer ${
                        selected
                          ? 'border-[#0a2558] bg-blue-50 text-[#0a2558]'
                          : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                      }`}
                    >
                      <span className="flex -space-x-1">
                        <span className="w-2.5 h-2.5 rounded-full border border-white" style={{ backgroundColor: p.primary }} />
                        <span className="w-2.5 h-2.5 rounded-full border border-white" style={{ backgroundColor: p.accent }} />
                      </span>
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Primary Color</label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50/50 focus-within:bg-white focus-within:border-[#0a2558]">
                  <input type="color" value={primaryColor} onChange={(e) => setPrimaryColor(e.target.value)} className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0" />
                  <input
                    value={primaryColor}
                    onChange={(e) => setPrimaryColor(e.target.value)}
                    className="font-mono text-[10.5px] w-full bg-transparent outline-none text-slate-800"
                  />
                  <button type="button" onClick={() => copyHex('primary', primaryColor)} className="text-slate-400 hover:text-[#0a2558] shrink-0 cursor-pointer" title="Copy hex">
                    {copiedField === 'primary' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-500 mb-1">Gold Accent</label>
                <div className="flex items-center gap-1.5 border border-slate-200 rounded-lg px-2 py-1 bg-slate-50/50 focus-within:bg-white focus-within:border-[#0a2558]">
                  <input type="color" value={accentColor} onChange={(e) => setAccentColor(e.target.value)} className="w-5 h-5 border-0 bg-transparent cursor-pointer shrink-0" />
                  <input
                    value={accentColor}
                    onChange={(e) => setAccentColor(e.target.value)}
                    className="font-mono text-[10.5px] w-full bg-transparent outline-none text-slate-800"
                  />
                  <button type="button" onClick={() => copyHex('accent', accentColor)} className="text-slate-400 hover:text-[#0a2558] shrink-0 cursor-pointer" title="Copy hex">
                    {copiedField === 'accent' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  </button>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Course / Program Label</label>
              <input value={courseOverride} onChange={(e) => setCourseOverride(e.target.value)} placeholder="Auto from student subjects" className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#0a2558] outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Valid Until</label>
              <input value={validUntil} onChange={(e) => setValidUntil(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#0a2558] outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Front Footer Quote</label>
              <input value={frontQuote} onChange={(e) => setFrontQuote(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#0a2558] outline-none" />
            </div>
            <div>
              <label className="block text-[10px] font-semibold text-slate-500 mb-1">Back Footer Quote</label>
              <input value={backQuote} onChange={(e) => setBackQuote(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-[#0a2558] outline-none" />
            </div>
          </div>
        </div>

        {/* RIGHT: Tabbed Front / Back Card Live Preview */}
        <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {/* Preview Header with Front / Back Tabs */}
          <div className="px-6 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3 bg-slate-50/60">
            <div className="inline-flex p-1 rounded-xl bg-slate-200/70 gap-1">
              <button
                type="button"
                onClick={() => setActiveTab('front')}
                className={`px-5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  activeTab === 'front'
                    ? 'bg-white text-[#0a2558] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Front Side
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('back')}
                className={`px-5 py-1.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                  activeTab === 'back'
                    ? 'bg-white text-[#0a2558] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Back Side
              </button>
            </div>
            <div className="text-[11px] text-slate-500 font-medium">
              CR80 Standard Size (85.6 × 53.98 mm)
            </div>
          </div>

          {/* Interactive Large Preview Stage */}
          <div className="p-6 sm:p-10 min-h-[440px] flex flex-col items-center justify-center bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:18px_18px] bg-slate-50/40">
            {!activeStudent ? (
              <EmptyState title="Select a student to preview ID card" message="Pick any student from the list on the left." />
            ) : (
              <div className="w-full flex flex-col items-center gap-4">
                {activeTab === 'front' ? (
                  <StudentCardFront
                    student={activeStudent}
                    schoolNameEn={schoolNameEn}
                    schoolNameKm={schoolNameKm}
                    tagline={tagline}
                    logoUrl={logoUrl}
                    courseLabel={courseLabel}
                    gradeLabel={gradeLabel}
                    validUntil={validUntil}
                    frontQuote={frontQuote}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                  />
                ) : (
                  <StudentCardBack
                    student={activeStudent}
                    schoolNameEn={schoolNameEn}
                    schoolNameKm={schoolNameKm}
                    tagline={tagline}
                    logoUrl={logoUrl}
                    phone={phone}
                    email={email}
                    website={website}
                    address={address}
                    backQuote={backQuote}
                    primaryColor={primaryColor}
                    accentColor={accentColor}
                  />
                )}
                <p className="text-[11px] text-slate-500">
                  Showing <strong>{activeTab === 'front' ? 'Front Side' : 'Back Side'}</strong> for{' '}
                  <strong>{activeStudent.fullNameEn}</strong>. Clicking <strong>Print Front &amp; Back</strong> prints both sides on one A4 Landscape sheet.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Off-screen Dual Print Container (paginated 2 students per A4 landscape sheet with consistent margins) */}
      {printPages.length > 0 && (
        <div className="sr-only pointer-events-none" aria-hidden="true">
          <div id="student-card-printable" className="bg-white">
            {printPages.map((pageStudents, pageIdx) => (
              <div key={pageIdx} className="sc-print-page flex flex-col gap-8 p-6 bg-white">
                {pageStudents.map((st) => {
                  const meta = getStudentCardMeta(st);
                  return (
                    <div key={st._id} className="sc-card-pair grid grid-cols-2 gap-8 items-start justify-items-center">
                      <div className="flex flex-col items-center w-full">
                        <StudentCardFront
                          student={st}
                          schoolNameEn={meta.schoolNameEn}
                          schoolNameKm={meta.schoolNameKm}
                          tagline={meta.tagline}
                          logoUrl={meta.logoUrl}
                          courseLabel={meta.courseLabel}
                          gradeLabel={meta.gradeLabel}
                          validUntil={validUntil}
                          frontQuote={frontQuote}
                          primaryColor={primaryColor}
                          accentColor={accentColor}
                          compact
                        />
                      </div>
                      <div className="flex flex-col items-center w-full">
                        <StudentCardBack
                          student={st}
                          schoolNameEn={meta.schoolNameEn}
                          schoolNameKm={meta.schoolNameKm}
                          tagline={meta.tagline}
                          logoUrl={meta.logoUrl}
                          phone={meta.phone}
                          email={meta.email}
                          website={meta.website}
                          address={meta.address}
                          backQuote={backQuote}
                          primaryColor={primaryColor}
                          accentColor={accentColor}
                          compact
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
