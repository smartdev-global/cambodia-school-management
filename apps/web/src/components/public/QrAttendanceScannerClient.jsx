'use client';

import { useEffect, useState } from 'react';
import {
  MapPin,
  CheckCircle2,
  XCircle,
  Loader2,
  GraduationCap,
  Users,
  ShieldCheck,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getApiBase, resolveMediaUrl } from '@/lib/api';

function getOrCreateDeviceIdentity() {
  if (typeof window === 'undefined') return { deviceId: '', deviceLabel: '' };
  let deviceId = '';
  try {
    deviceId = localStorage.getItem('school_device_uid') || '';
    if (!deviceId) {
      deviceId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
      localStorage.setItem('school_device_uid', deviceId);
    }
  } catch {
    deviceId = `tmp-${navigator.userAgent.length}-${screen.width}x${screen.height}`;
  }

  const ua = navigator.userAgent || '';
  const os = /iPhone|iPad|iPod/i.test(ua)
    ? 'iPhone/iPad'
    : /Android/i.test(ua)
    ? 'Android'
    : /Windows/i.test(ua)
    ? 'Windows'
    : /Mac/i.test(ua)
    ? 'Mac'
    : 'Device';
  const browser = /CriOS|Chrome/i.test(ua)
    ? 'Chrome'
    : /Safari/i.test(ua)
    ? 'Safari'
    : /Firefox/i.test(ua)
    ? 'Firefox'
    : 'Browser';
  return { deviceId, deviceLabel: `${os} • ${browser}` };
}

export function QrAttendanceScannerClient({ branchId = '', token = '', defaultRole = '' }) {
  const { lang } = useLanguage();
  const isKm = lang === 'km';

  const [branch, setBranch] = useState(null);
  const [branchError, setBranchError] = useState('');
  const [loadingBranch, setLoadingBranch] = useState(true);

  const [role, setRole] = useState(defaultRole === 'student' ? 'student' : 'teacher'); // 'teacher' | 'student'
  const [memberCode, setMemberCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    try {
      const savedRole = localStorage.getItem('qr_att_role');
      const savedCode = localStorage.getItem('qr_att_code');
      if (!defaultRole && (savedRole === 'teacher' || savedRole === 'student')) setRole(savedRole);
      if (savedCode && (!defaultRole || defaultRole === savedRole)) setMemberCode(savedCode);
    } catch {
      // ignore storage errors
    }
  }, [defaultRole]);

  useEffect(() => {
    if (!branchId || !token) {
      setBranchError(isKm ? 'កូដ QR មិនត្រឹមត្រូវ។ សូមស្កេនម្តងទៀត។' : 'Invalid QR code link. Please scan the school wall poster again.');
      setLoadingBranch(false);
      return;
    }
    setLoadingBranch(true);
    fetch(`${getApiBase()}/public/attendance/branch-info?branch=${encodeURIComponent(branchId)}&token=${encodeURIComponent(token)}`)
      .then(async (r) => {
        const json = await r.json();
        if (!r.ok || !json?.data) {
          setBranchError(json?.message || 'Invalid or expired QR code.');
        } else {
          setBranch(json.data);
        }
      })
      .catch(() => setBranchError('Unable to reach server. Please check your internet connection.'))
      .finally(() => setLoadingBranch(false));
  }, [branchId, token]);

  const getCurrentGps = () =>
    new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve(null);
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
      );
    });

  const handleCheckIn = async (e) => {
    e.preventDefault();
    const cleanCode = memberCode.trim().toUpperCase();
    if (!cleanCode) {
      setErrorMsg(isKm ? 'សូមបញ្ចូលលេខកូដសម្គាល់របស់អ្នក' : 'Please enter your Staff Code or Student Code.');
      return;
    }
    setSubmitting(true);
    setErrorMsg('');
    setResult(null);

    try {
      const gps = await getCurrentGps();
      if (branch?.hasGpsConfigured && !gps) {
        setErrorMsg(
          isKm
            ? 'សូមបើកទីតាំង (GPS) នៅលើទូរស័ព្ទ ដើម្បីផ្ទៀងផ្ទាត់ថាអ្នកនៅសាលា។'
            : 'Location (GPS) is required to confirm you are at school. Please allow GPS access and try again.'
        );
        setSubmitting(false);
        return;
      }

      const { deviceId, deviceLabel } = getOrCreateDeviceIdentity();
      const res = await fetch(`${getApiBase()}/public/attendance/qr-scan`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          branchId,
          token,
          role,
          memberCode: cleanCode,
          lat: gps?.lat ?? null,
          lng: gps?.lng ?? null,
          deviceId,
          deviceLabel,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json?.message || 'Check-in rejected.');
      } else {
        setResult(json.data);
        try {
          localStorage.setItem('qr_att_role', role);
          localStorage.setItem('qr_att_code', cleanCode);
        } catch {
          // ignore
        }
      }
    } catch {
      setErrorMsg('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingBranch) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl border border-slate-200 p-10 text-center shadow-lg">
        <Loader2 className="w-8 h-8 animate-spin text-[#0a2558] mx-auto mb-3" />
        <p className="text-sm font-semibold text-slate-600">{isKm ? 'កំពុងផ្ទៀងផ្ទាត់ QR...' : 'Verifying branch QR code...'}</p>
      </div>
    );
  }

  if (branchError) {
    return (
      <div className="max-w-md mx-auto bg-white rounded-3xl border-2 border-rose-200 p-8 text-center shadow-lg space-y-3">
        <XCircle className="w-12 h-12 text-rose-600 mx-auto" />
        <h2 className="text-lg font-black text-rose-800">{isKm ? 'កូដ QR មិនត្រឹមត្រូវ' : 'Invalid QR Code'}</h2>
        <p className="text-sm text-slate-600">{branchError}</p>
      </div>
    );
  }

  return (
    <div className="max-w-md mx-auto space-y-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        {/* Branch Header */}
        <div className="bg-[#0a2558] px-6 py-5 text-white text-center space-y-2 border-b-4 border-[#d4af37]">
          {branch.logoUrl && (
            <img src={resolveMediaUrl(branch.logoUrl)} alt="" className="w-14 h-14 object-contain rounded-xl bg-white p-1 mx-auto shadow-md" />
          )}
          <div className="text-lg font-black leading-tight">{isKm ? (branch.name?.km || branch.name?.en) : branch.name?.en}</div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-[11px] font-bold">
            <ShieldCheck className="w-3.5 h-3.5 text-[#facc15]" />
            {branch.hasGpsConfigured
              ? (isKm ? `ផ្ទៀងផ្ទាត់ GPS (${branch.gpsRadiusMeters}m)` : `GPS Protected (${branch.gpsRadiusMeters}m radius)`)
              : (isKm ? 'វត្តមាន QR' : 'QR Attendance Active')}
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleCheckIn} className="p-6 space-y-4">
          {/* Role Toggle */}
          <div className="grid grid-cols-2 gap-1.5 bg-slate-100 p-1 rounded-xl">
            <button
              type="button"
              onClick={() => setRole('teacher')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                role === 'teacher' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <Users className="w-4 h-4" />
              {isKm ? 'គ្រូបង្រៀន' : 'Teacher'}
            </button>
            <button
              type="button"
              onClick={() => setRole('student')}
              className={`inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg text-xs font-extrabold transition cursor-pointer ${
                role === 'student' ? 'bg-[#0a2558] text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              <GraduationCap className="w-4 h-4" />
              {isKm ? 'សិស្ស' : 'Student'}
            </button>
          </div>

          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              {role === 'teacher'
                ? (isKm ? 'លេខកូដគ្រូបង្រៀន (Staff Code)' : 'Teacher Staff Code')
                : (isKm ? 'លេខកូដសិស្ស (Student Code)' : 'Student Code')}
            </label>
            <input
              value={memberCode}
              onChange={(e) => setMemberCode(e.target.value.toUpperCase())}
              placeholder={role === 'teacher' ? 'e.g. TCH-001' : 'e.g. STU-2026-001'}
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-base font-mono font-bold uppercase text-center focus:border-[#0a2558] outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-black shadow-md transition cursor-pointer disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> {isKm ? 'កំពុងពិនិត្យទីតាំង...' : 'Verifying GPS & Saving...'}</>
            ) : (
              <><MapPin className="w-4 h-4" /> {isKm ? 'កត់ត្រាវត្តមាន (Check In / Out)' : 'Check In / Check Out'}</>
            )}
          </button>

          {errorMsg && (
            <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 p-4 flex items-start gap-2.5 text-rose-800 text-xs font-semibold">
              <XCircle className="w-5 h-5 shrink-0 text-rose-600 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {result && (
            <div className="rounded-2xl bg-emerald-50 border-2 border-emerald-300 p-4 space-y-2 text-emerald-900">
              <div className="flex items-center gap-2 font-black text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                {result.action === 'check_out'
                  ? (isKm ? 'បានចេញពីសាលាជោគជ័យ!' : 'Checked Out Successfully!')
                  : (isKm ? 'កត់ត្រាវត្តមានជោគជ័យ!' : 'Checked In Successfully!')}
              </div>
              <div className="text-xs space-y-0.5 pl-7">
                <div><strong>{result.memberName}</strong> ({result.memberCode})</div>
                <div>{result.branchName}</div>
                <div>{result.date} • <strong>{result.time}</strong>{result.distanceM !== null ? ` • ${result.distanceM}m from campus` : ''}</div>
              </div>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
