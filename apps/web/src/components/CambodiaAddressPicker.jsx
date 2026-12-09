'use client';

import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

const EMPTY_ADDRESS = {
  provinceCode: '',
  provinceName: { km: '', en: '' },
  districtCode: '',
  districtName: { km: '', en: '' },
  communeCode: '',
  communeName: { km: '', en: '' },
  villageCode: '',
  villageName: { km: '', en: '' },
  streetDetail: '',
};

export function formatCambodiaAddress(addr = {}, lang = 'en') {
  const parts = [];
  if (addr.streetDetail) parts.push(addr.streetDetail);
  const v = lang === 'km' ? addr.villageName?.km || addr.villageName?.en : addr.villageName?.en || addr.villageName?.km;
  const c = lang === 'km' ? addr.communeName?.km || addr.communeName?.en : addr.communeName?.en || addr.communeName?.km;
  const d = lang === 'km' ? addr.districtName?.km || addr.districtName?.en : addr.districtName?.en || addr.districtName?.km;
  const p = lang === 'km' ? addr.provinceName?.km || addr.provinceName?.en : addr.provinceName?.en || addr.provinceName?.km;
  if (v) parts.push(lang === 'km' ? `ភូមិ${v}` : `${v} Village`);
  if (c) parts.push(lang === 'km' ? `ឃុំ/សង្កាត់${c}` : `${c}`);
  if (d) parts.push(lang === 'km' ? `ស្រុក/ខណ្ឌ${d}` : `${d}`);
  if (p) parts.push(p);
  return parts.join(', ');
}

export function CambodiaAddressPicker({
  label = 'Cambodia Address (MEF)',
  value = EMPTY_ADDRESS,
  onChange,
  showStreetDetail = true,
}) {
  const addr = { ...EMPTY_ADDRESS, ...(value || {}) };
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [villages, setVillages] = useState([]);

  useEffect(() => {
    fetch(`${API_BASE}/public/cambodia-addresses?level=provinces`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setProvinces(j?.data || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!addr.provinceCode) {
      setDistricts([]);
      return;
    }
    fetch(`${API_BASE}/public/cambodia-addresses?level=districts&provinceCode=${encodeURIComponent(addr.provinceCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setDistricts(j?.data || []))
      .catch(() => {});
  }, [addr.provinceCode]);

  useEffect(() => {
    if (!addr.districtCode) {
      setCommunes([]);
      return;
    }
    fetch(`${API_BASE}/public/cambodia-addresses?level=communes&districtCode=${encodeURIComponent(addr.districtCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setCommunes(j?.data || []))
      .catch(() => {});
  }, [addr.districtCode]);

  useEffect(() => {
    if (!addr.communeCode) {
      setVillages([]);
      return;
    }
    fetch(`${API_BASE}/public/cambodia-addresses?level=villages&communeCode=${encodeURIComponent(addr.communeCode)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => setVillages(j?.data || []))
      .catch(() => {});
  }, [addr.communeCode]);

  const handleProvince = (code) => {
    const found = provinces.find((p) => p.code === code);
    onChange({
      ...EMPTY_ADDRESS,
      streetDetail: addr.streetDetail,
      provinceCode: code,
      provinceName: found ? { km: found.km, en: found.en } : { km: '', en: '' },
    });
  };

  const handleDistrict = (code) => {
    const found = districts.find((d) => d.code === code);
    onChange({
      ...addr,
      districtCode: code,
      districtName: found ? { km: found.km, en: found.en } : { km: '', en: '' },
      communeCode: '',
      communeName: { km: '', en: '' },
      villageCode: '',
      villageName: { km: '', en: '' },
    });
  };

  const handleCommune = (code) => {
    const found = communes.find((c) => c.code === code);
    onChange({
      ...addr,
      communeCode: code,
      communeName: found ? { km: found.km, en: found.en } : { km: '', en: '' },
      villageCode: '',
      villageName: { km: '', en: '' },
    });
  };

  const handleVillage = (code) => {
    const found = villages.find((v) => v.code === code);
    onChange({
      ...addr,
      villageCode: code,
      villageName: found ? { km: found.km, en: found.en } : { km: '', en: '' },
    });
  };

  const previewEn = formatCambodiaAddress(addr, 'en');

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0a2558]">
          <MapPin className="w-3.5 h-3.5 text-[#1d6ef5]" />
          {label}
        </span>
        {previewEn && <span className="text-[10px] text-slate-500 truncate max-w-[200px]">{previewEn}</span>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <select
          value={addr.provinceCode}
          onChange={(e) => handleProvince(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs"
        >
          <option value="">-- Province / Capital (ខេត្ត/រាជធានី) --</option>
          {provinces.map((p) => (
            <option key={p.code} value={p.code}>
              {p.en} ({p.km})
            </option>
          ))}
        </select>

        <select
          disabled={!addr.provinceCode}
          value={addr.districtCode}
          onChange={(e) => handleDistrict(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs disabled:bg-slate-100"
        >
          <option value="">-- District / Khan (ស្រុក/ខណ្ឌ) --</option>
          {districts.map((d) => (
            <option key={d.code} value={d.code}>
              {d.en} ({d.km})
            </option>
          ))}
        </select>

        <select
          disabled={!addr.districtCode}
          value={addr.communeCode}
          onChange={(e) => handleCommune(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs disabled:bg-slate-100"
        >
          <option value="">-- Commune / Sangkat (ឃុំ/សង្កាត់) --</option>
          {communes.map((c) => (
            <option key={c.code} value={c.code}>
              {c.en} ({c.km})
            </option>
          ))}
        </select>

        <select
          disabled={!addr.communeCode}
          value={addr.villageCode}
          onChange={(e) => handleVillage(e.target.value)}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs disabled:bg-slate-100"
        >
          <option value="">-- Village (ភូមិ) --</option>
          {villages.map((v) => (
            <option key={v.code} value={v.code}>
              {v.en} ({v.km})
            </option>
          ))}
        </select>
      </div>

      {showStreetDetail && (
        <input
          type="text"
          placeholder="House / Street No. (e.g. No. 128, St. 271)"
          value={addr.streetDetail || ''}
          onChange={(e) => onChange({ ...addr, streetDetail: e.target.value })}
          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
        />
      )}
    </div>
  );
}
