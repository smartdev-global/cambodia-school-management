'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import QRCode from 'qrcode';
import {
  ClipboardCheck,
  Save,
  QrCode,
  Printer,
  Download,
  RefreshCw,
  BarChart3,
  List,
  MapPin,
  X,
  ScanFace,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { LoadingSkeleton, ErrorBanner, EmptyState } from '@/components/admin/AdminUi';
import { adminFetch, getApiBase, resolveMediaUrl } from '@/lib/api';
import { downloadWallQrPosterPng } from '@/lib/qrPosterDownload';
import { downloadCsv } from '@/lib/csvExport';
import { useToast } from '@/context/ToastContext';

const STATUS_OPTS = [
  { id: 'present', label: 'Present', cls: 'bg-emerald-600 text-white' },
  { id: 'late', label: 'Late', cls: 'bg-amber-500 text-white' },
  { id: 'absent', label: 'Absent', cls: 'bg-rose-600 text-white' },
  { id: 'leave', label: 'Leave', cls: 'bg-indigo-600 text-white' },
];

export default function TeacherAttendancePage() {
  const { toast } = useToast();
  const [tab, setTab] = useState('daily'); // 'daily' | 'report'
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [branchFilter, setBranchFilter] = useState(() =>
    typeof window !== 'undefined' ? localStorage.getItem('admin_branch_id') || '' : ''
  );

  const [branches, setBranches] = useState([]);
  const [rows, setRows] = useState([]);
  const [reportRows, setReportRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [schoolSettings, setSchoolSettings] = useState(null);

  // Wall QR Poster Modal
  const [posterOpen, setPosterOpen] = useState(false);
  const [posterBranchId, setPosterBranchId] = useState('');
  const [posterData, setPosterData] = useState(null);
  const [posterRadius, setPosterRadius] = useState(150);
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [loadingPoster, setLoadingPoster] = useState(false);

  const load = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const brRes = await adminFetch('/admin/school/branches?limit=100');
      const brList = brRes.data || [];
      setBranches(brList);
      if (!posterBranchId && brList.length > 0) {
        const picked = brList.find((b) => b._id === branchFilter) || brList.find((b) => b.isMain) || brList[0];
        setPosterBranchId(picked._id);
      }

      if (tab === 'daily') {
        const qs = new URLSearchParams({ date });
        if (branchFilter) qs.set('branchId', branchFilter);
        const res = await adminFetch(`/admin/school/teacher-attendance/sheet?${qs.toString()}`);
        setRows(res.data?.rows || []);
      } else {
        const qs = new URLSearchParams({ month });
        if (branchFilter) qs.set('branchId', branchFilter);
        const res = await adminFetch(`/admin/school/teacher-attendance/report?${qs.toString()}`);
        setReportRows(res.data?.rows || []);
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load teacher attendance');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => { if (s?.data) setSchoolSettings(s.data); })
      .catch(() => {});
    const onBranch = (e) => setBranchFilter(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => { load(); }, [tab, date, month, branchFilter]);

  const loadPoster = async (bId, opts = {}) => {
    if (!bId) return;
    setLoadingPoster(true);
    try {
      const res = await adminFetch(`/admin/school/branches/${bId}/qr-poster`, {
        method: 'POST',
        body: JSON.stringify(opts),
      });
      const d = res.data;
      setPosterData(d);
      setPosterRadius(d.gpsRadiusMeters || 150);
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const scanUrl = `${origin}/scan-attendance?branch=${d._id}&token=${d.qrToken}`;
      const png = await QRCode.toDataURL(scanUrl, {
        width: 520,
        margin: 2,
        color: { dark: '#0a2558', light: '#ffffff' },
      });
      setQrDataUrl(png);
    } catch (err) {
      toast.error(err.message || 'Failed to generate QR poster');
    } finally {
      setLoadingPoster(false);
    }
  };

  const openPosterModal = () => {
    const targetId = branchFilter || posterBranchId || branches[0]?._id;
    setPosterBranchId(targetId);
    setPosterOpen(true);
    loadPoster(targetId);
  };

  const handleSaveBulk = async () => {
    const entries = rows
      .filter((r) => r.status)
      .map((r) => ({
        teacherId: r.teacher._id,
        branchId: r.teacher.branchId?._id || r.teacher.branchId || branchFilter || null,
        status: r.status,
        checkInTime: r.checkInTime || '',
        checkOutTime: r.checkOutTime || '',
        note: r.note || '',
      }));
    if (entries.length === 0) {
      toast.error('Please mark at least one teacher status');
      return;
    }
    setSaving(true);
    try {
      const res = await adminFetch('/admin/school/teacher-attendance/bulk', {
        method: 'POST',
        body: JSON.stringify({ date, entries }),
      });
      toast.success(res.message || 'Teacher attendance saved');
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePrintPoster = () => {
    const src = document.getElementById('wall-qr-poster-printable');
    if (!src) { window.print(); return; }
    document.getElementById('qrp-direct-print-root')?.remove();
    document.getElementById('qrp-print-style')?.remove();
    const portal = document.createElement('div');
    portal.id = 'qrp-direct-print-root';
    portal.appendChild(src.cloneNode(true));
    document.body.appendChild(portal);
    const style = document.createElement('style');
    style.id = 'qrp-print-style';
    style.textContent = `
      @page { size: A4 portrait; margin: 10mm; }
      @media print {
        html, body { background: #fff !important; height: auto !important; overflow: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
        body.printing-qrp > *:not(#qrp-direct-print-root) { display: none !important; }
        #qrp-direct-print-root { display: block !important; width: 100% !important; }
        #qrp-direct-print-root * { visibility: visible !important; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
      }
    `;
    document.head.appendChild(style);
    document.body.classList.add('printing-qrp');
    const cleanup = () => {
      document.body.classList.remove('printing-qrp');
      portal.remove();
      style.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    setTimeout(() => window.print(), 80);
  };

  return (
    <AdminShell
      title="Teacher Attendance & QR Check-In"
      subtitle="Daily teacher check-in/out sheet, monthly report, and printable GPS-verified Wall QR Code Posters"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs font-bold">
            <button type="button" onClick={() => setTab('daily')} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${tab === 'daily' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}>
              <List className="w-3.5 h-3.5" /> Daily
            </button>
            <button type="button" onClick={() => setTab('report')} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md cursor-pointer ${tab === 'report' ? 'bg-[#0a2558] text-white' : 'text-slate-600'}`}>
              <BarChart3 className="w-3.5 h-3.5" /> Report
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              const isDaily = tab === 'daily';
              downloadCsv({
                filename: isDaily ? `teacher-attendance-${date}.csv` : `teacher-attendance-summary-${month}.csv`,
                columns: isDaily
                  ? [
                      { label: 'Code', value: (r) => r.teacher?.staffCode || r.staffCode || '' },
                      { label: 'Name (EN)', value: (r) => r.teacher?.fullName?.en || r.fullName?.en || '' },
                      { label: 'Name (KM)', value: (r) => r.teacher?.fullName?.km || r.fullName?.km || '' },
                      { label: 'Status', key: 'status' },
                      { label: 'Check-In', key: 'checkInTime' },
                      { label: 'Check-Out', key: 'checkOutTime' },
                      { label: 'Note', key: 'note' },
                    ]
                  : [
                      { label: 'Code', value: (r) => r.teacher?.staffCode || r.staffCode || '' },
                      { label: 'Name (EN)', value: (r) => r.teacher?.fullName?.en || r.fullName?.en || '' },
                      { label: 'Present', key: 'present' },
                      { label: 'Late', key: 'late' },
                      { label: 'Absent', key: 'absent' },
                      { label: 'Leave', key: 'leave' },
                    ],
                rows: isDaily ? rows : reportRows,
              });
            }}
            disabled={(tab === 'daily' ? rows : reportRows).length === 0}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer disabled:opacity-50"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <Link
            href="/admin/school/face-attendance?role=teacher"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold"
          >
            <ScanFace className="w-3.5 h-3.5" /> AI Face Kiosk
          </Link>
          <button type="button" onClick={openPosterModal} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer">
            <QrCode className="w-3.5 h-3.5" /> Print Wall QR Poster
          </button>
          {tab === 'daily' && (
            <button type="button" onClick={handleSaveBulk} disabled={saving || rows.length === 0} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
              <Save className="w-3.5 h-3.5" /> {saving ? 'Saving...' : 'Save Attendance'}
            </button>
          )}
        </div>
      }
    >
      <ErrorBanner message={errorMsg} onRetry={load} />

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          {tab === 'daily' ? (
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold" />
          ) : (
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-bold" />
          )}
        </div>
        {tab === 'daily' && rows.length > 0 && (
          <button
            type="button"
            onClick={() => setRows((prev) => prev.map((r) => ({ ...r, status: 'present' })))}
            className="text-xs font-bold text-emerald-700 hover:underline cursor-pointer"
          >
            <ClipboardCheck className="w-3.5 h-3.5 inline mr-1" /> Mark All Present
          </button>
        )}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : tab === 'daily' ? (
          rows.length === 0 ? (
            <EmptyState title="No teachers found" message="Add teachers or switch branch in the top bar." />
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full min-w-[780px] text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                    <th className="py-3 px-3">Teacher</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 px-3">Check-In / Out</th>
                    <th className="py-3 px-3">Source</th>
                    <th className="py-3 px-3">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {rows.map((r, idx) => (
                    <tr key={r.teacher._id} className="hover:bg-slate-50/70">
                      <td className="py-3 px-3">
                        <div className="font-bold text-slate-900">{r.teacher.fullName?.en}</div>
                        <div className="text-[10px] font-mono text-slate-500">{r.teacher.staffCode} • {r.teacher.branchId?.name?.en || 'Global'}</div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex flex-wrap gap-1">
                          {STATUS_OPTS.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => {
                                const next = [...rows];
                                next[idx] = { ...r, status: opt.id };
                                setRows(next);
                              }}
                              className={`px-2 py-1 rounded-md text-[10.5px] font-bold transition cursor-pointer ${
                                r.status === opt.id ? opt.cls : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          <input type="time" value={r.checkInTime} onChange={(e) => { const n = [...rows]; n[idx] = { ...r, checkInTime: e.target.value }; setRows(n); }} className="rounded border border-slate-300 px-1.5 py-1 text-[11px]" />
                          <span className="text-slate-400">–</span>
                          <input type="time" value={r.checkOutTime} onChange={(e) => { const n = [...rows]; n[idx] = { ...r, checkOutTime: e.target.value }; setRows(n); }} className="rounded border border-slate-300 px-1.5 py-1 text-[11px]" />
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        {r.source === 'qr_gps' ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            <QrCode className="w-3 h-3" /> QR+GPS {r.checkInDistanceM !== null ? `(${r.checkInDistanceM}m)` : ''}
                          </span>
                        ) : (
                          <span className="text-[10px] text-slate-400 font-medium">Manual</span>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        <input value={r.note} onChange={(e) => { const n = [...rows]; n[idx] = { ...r, note: e.target.value }; setRows(n); }} placeholder="Note..." className="w-full rounded border border-slate-200 px-2 py-1 text-[11px]" />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[680px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] uppercase font-bold text-slate-500">
                  <th className="py-3 px-3">Teacher</th>
                  <th className="py-3 px-3 text-center">Present</th>
                  <th className="py-3 px-3 text-center">Late</th>
                  <th className="py-3 px-3 text-center">Absent</th>
                  <th className="py-3 px-3 text-center">Leave</th>
                  <th className="py-3 px-3 text-center">QR Scans</th>
                  <th className="py-3 px-3 text-right">Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {reportRows.map((r) => (
                  <tr key={r.teacher._id}>
                    <td className="py-3 px-3 font-bold text-slate-900">{r.teacher.fullName?.en} <span className="font-mono text-[10px] text-slate-400">({r.teacher.staffCode})</span></td>
                    <td className="py-3 px-3 text-center font-bold text-emerald-700">{r.present}</td>
                    <td className="py-3 px-3 text-center font-bold text-amber-700">{r.late}</td>
                    <td className="py-3 px-3 text-center font-bold text-rose-700">{r.absent}</td>
                    <td className="py-3 px-3 text-center font-bold text-indigo-700">{r.leave}</td>
                    <td className="py-3 px-3 text-center font-semibold text-blue-700">{r.qrScans}</td>
                    <td className="py-3 px-3 text-right font-extrabold text-[#0a2558]">{r.rate}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Printable Wall QR Poster Modal */}
      {posterOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 space-y-4 shadow-2xl my-auto">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2 flex-wrap">
                <select
                  value={posterBranchId}
                  onChange={(e) => { setPosterBranchId(e.target.value); loadPoster(e.target.value); }}
                  className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-bold"
                >
                  {branches.map((b) => <option key={b._id} value={b._id}>{b.name?.en || b.code}</option>)}
                </select>
                <select
                  value={posterRadius}
                  onChange={(e) => {
                    const rad = Number(e.target.value);
                    setPosterRadius(rad);
                    loadPoster(posterBranchId, { gpsRadiusMeters: rad });
                  }}
                  className="rounded-lg border border-slate-300 bg-white px-2 py-1.5 text-xs font-semibold"
                  title="Allowed GPS radius around school"
                >
                  {[50, 100, 150, 300, 500].map((m) => <option key={m} value={m}>GPS Radius: {m}m</option>)}
                </select>
                <button
                  type="button"
                  onClick={() => loadPoster(posterBranchId, { regenerate: true })}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
                  title="Generate new QR token (invalidates old printed poster)"
                >
                  <RefreshCw className="w-3 h-3" /> Reset QR
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() =>
                    downloadWallQrPosterPng({
                      qrDataUrl,
                      branchNameEn: posterData?.name?.en || 'School Campus',
                      branchNameKm: posterData?.name?.km || '',
                      branchCode: posterData?.code || 'BRANCH',
                      logoUrl: posterData?.logoUrl || schoolSettings?.logoUrl ? resolveMediaUrl(posterData?.logoUrl || schoolSettings?.logoUrl) : '',
                      gpsRadiusMeters: posterData?.gpsRadiusMeters || 150,
                      badgeLabel: 'SCAN QR FOR ATTENDANCE',
                      filenameSuffix: 'teacher',
                      steps: [
                        '1. Open your phone camera & scan this QR code.',
                        '2. Choose Teacher or Student & enter your ID Code.',
                        '3. Allow Location (GPS) access & tap Check In.',
                      ],
                    })
                  }
                  disabled={!qrDataUrl}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                >
                  <Download className="w-3.5 h-3.5" /> Download
                </button>
                <button type="button" onClick={handlePrintPoster} disabled={!qrDataUrl} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#0a2558] text-white text-xs font-bold cursor-pointer disabled:opacity-50">
                  <Printer className="w-3.5 h-3.5" /> Print Poster
                </button>
                <button type="button" onClick={() => setPosterOpen(false)} className="p-1.5 rounded-lg border border-slate-200 cursor-pointer"><X className="w-4 h-4 text-slate-500" /></button>
              </div>
            </div>

            {loadingPoster ? (
              <div className="py-12"><LoadingSkeleton rows={4} /></div>
            ) : posterData && (
              <div
                id="wall-qr-poster-printable"
                style={{ backgroundColor: '#ffffff', borderColor: '#0a2558' }}
                className="rounded-2xl border-4 overflow-hidden text-center"
              >
                <div style={{ backgroundColor: '#0a2558', borderBottom: '5px solid #d4af37' }} className="px-6 py-6 text-white space-y-2">
                  {(posterData.logoUrl || schoolSettings?.logoUrl) && (
                    <img src={resolveMediaUrl(posterData.logoUrl || schoolSettings?.logoUrl)} alt="" className="w-16 h-16 object-contain rounded-2xl bg-white p-1.5 mx-auto shadow-md" />
                  )}
                  <div className="text-2xl font-black">{posterData.name?.en || 'School Campus'}</div>
                  {posterData.name?.km && <div className="font-khmer text-sm opacity-90">{posterData.name.km}</div>}
                  <div className="inline-block px-4 py-1 rounded-full text-xs font-black uppercase tracking-widest mt-1" style={{ backgroundColor: '#facc15', color: '#0a2558' }}>
                    Scan QR for Attendance
                  </div>
                </div>

                <div className="p-6 space-y-4">
                  <div className="inline-block p-3 rounded-2xl border-4 bg-white shadow-md" style={{ borderColor: '#d4af37' }}>
                    {qrDataUrl && <img src={qrDataUrl} alt="Branch Attendance QR" className="w-60 h-60 block" />}
                  </div>

                  <div className="flex items-center justify-center gap-1.5 text-xs font-bold text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-full px-4 py-1.5 w-fit mx-auto">
                    <MapPin className="w-3.5 h-3.5" />
                    GPS Verified • Must be within {posterData.gpsRadiusMeters}m of campus
                  </div>

                  {(posterData.address?.en || posterData.gpsCoords) && (
                    <div className="text-[11px] text-slate-600 max-w-md mx-auto leading-snug space-y-0.5">
                      {posterData.address?.en && <div>{posterData.address.en}</div>}
                      {posterData.gpsCoords && (
                        <div className="font-mono text-[10px] text-slate-500">GPS: {posterData.gpsCoords}</div>
                      )}
                    </div>
                  )}

                  {!posterData.gpsCoords && (
                    <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                      Tip: Set this branch&apos;s GPS coordinates in School Branches to enable strict geofence checking.
                    </p>
                  )}

                  <div className="text-xs text-slate-700 space-y-1 max-w-sm mx-auto text-left bg-slate-50 rounded-xl p-3.5 border border-slate-200">
                    <div className="font-extrabold text-[#0a2558] mb-1">How to Check In (Teachers &amp; Students):</div>
                    <div>1. Open your phone camera &amp; scan this QR code.</div>
                    <div>2. Choose <strong>Teacher</strong> or <strong>Student</strong> &amp; enter your ID Code.</div>
                    <div>3. Allow <strong>Location (GPS)</strong> access &amp; tap Check In.</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AdminShell>
  );
}
