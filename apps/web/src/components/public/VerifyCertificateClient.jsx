'use client';

import { useEffect, useState } from 'react';
import { Award, CheckCircle2, XCircle, Search, ShieldCheck, Calendar, Building2 } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { getApiBase } from '@/lib/api';

export function VerifyCertificateClient({ initialCode = '' }) {
  const { lang } = useLanguage();
  const isKm = lang === 'km';
  const [code, setCode] = useState(initialCode);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const verify = async (targetCode) => {
    const clean = String(targetCode || code || '').trim();
    if (!clean) {
      setErrorMsg(isKm ? 'សូមបញ្ចូលលេខកូដវិញ្ញាបនបត្រ' : 'Please enter a certificate or verify code.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    setResult(null);
    try {
      const res = await fetch(`${getApiBase()}/public/certificates/verify?code=${encodeURIComponent(clean)}`);
      const json = await res.json();
      if (!res.ok || !json?.data) {
        setErrorMsg(isKm ? 'រកមិនឃើញវិញ្ញាបនបត្រនេះទេ។ សូមពិនិត្យលេខកូដឡើងវិញ។' : 'Certificate not found. Please check the code and try again.');
      } else {
        setResult(json.data);
      }
    } catch {
      setErrorMsg(isKm ? 'មានបញ្ហាក្នុងការតភ្ជាប់ សូមព្យាយាមម្តងទៀត។' : 'Unable to verify right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialCode) verify(initialCode);
  }, [initialCode]);

  const handleSubmit = (e) => {
    e.preventDefault();
    verify(code);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-slate-200 shadow-lg p-6 sm:p-8 space-y-4">
        <div className="flex items-center gap-2.5 text-[#0a2558]">
          <ShieldCheck className="w-6 h-6 text-emerald-600" />
          <h2 className="text-lg font-extrabold">
            {isKm ? 'ផ្ទៀងផ្ទាត់វិញ្ញាបនបត្រផ្លូវការ' : 'Enter Certificate or Verify Code'}
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              aria-label={isKm ? 'លេខកូដវិញ្ញាបនបត្រ' : 'Certificate or Verification Code'}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase())}
              placeholder="e.g. CERT-2026-XXXXX or VRF-XXXXX"
              className="w-full rounded-xl border border-slate-300 pl-10 pr-4 py-3 text-sm font-mono font-bold focus:border-[#0a2558] outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-6 py-3 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold transition cursor-pointer disabled:opacity-60 whitespace-nowrap"
          >
            {loading ? (isKm ? 'កំពុងពិនិត្យ...' : 'Checking...') : (isKm ? 'ផ្ទៀងផ្ទាត់' : 'Verify Now')}
          </button>
        </div>

        {errorMsg && (
          <div className="rounded-xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-700 text-sm font-semibold">
            <XCircle className="w-5 h-5 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}
      </form>

      {result && (
        <div
          className={`rounded-3xl border-2 p-6 sm:p-8 shadow-lg space-y-4 ${
            result.status === 'revoked'
              ? 'bg-rose-50 border-rose-300'
              : 'bg-emerald-50 border-emerald-300'
          }`}
        >
          <div className="flex items-center gap-3">
            {result.status === 'revoked' ? (
              <XCircle className="w-10 h-10 text-rose-600 shrink-0" />
            ) : (
              <CheckCircle2 className="w-10 h-10 text-emerald-600 shrink-0" />
            )}
            <div>
              <div className={`text-lg font-black ${result.status === 'revoked' ? 'text-rose-800' : 'text-emerald-800'}`}>
                {result.status === 'revoked'
                  ? (isKm ? 'វិញ្ញាបនបត្រត្រូវបានដកហូត' : 'Certificate Revoked')
                  : (isKm ? 'វិញ្ញាបនបត្រពិតប្រាកដ ✓' : 'Authentic & Verified Certificate')}
              </div>
              <div className="text-xs font-mono font-bold text-slate-600">
                {result.certificateCode}
                {result.verifyCode ? ` • Verify: ${result.verifyCode}` : ''}
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase">{isKm ? 'ឈ្មោះសិស្ស' : 'Student Name'}</div>
              <div className="font-extrabold text-[#0a2558] mt-0.5">{result.studentNameEn}</div>
              {result.studentNameKm && result.studentNameKm !== result.studentNameEn && (
                <div className="text-xs font-khmer text-slate-600">{result.studentNameKm}</div>
              )}
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                <Award className="w-3.5 h-3.5" /> {isKm ? 'វគ្គសិក្សា' : 'Course / Program'}
              </div>
              <div className="font-bold text-slate-900 mt-0.5">{result.courseTitle}</div>
            </div>
            {result.issueDate && (
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5" /> {isKm ? 'កាលបរិច្ឆេទចេញ' : 'Issue Date'}
                </div>
                <div className="font-semibold text-slate-800 mt-0.5">{result.issueDate}</div>
              </div>
            )}
            {result.branchName && (
              <div>
                <div className="text-[11px] font-bold text-slate-500 uppercase flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5" /> {isKm ? 'សាខា' : 'Issued By'}
                </div>
                <div className="font-semibold text-slate-800 mt-0.5">{result.branchName}</div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
