'use client';

import { useEffect, useState } from 'react';
import { MapPin, Navigation } from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { getApiBase } from '@/lib/api';

const addressCache = new Map();
const inFlightAddress = new Map();

async function fetchAddressLevel(query) {
  if (addressCache.has(query)) return addressCache.get(query);
  if (inFlightAddress.has(query)) return inFlightAddress.get(query);
  const p = fetch(`${getApiBase()}/public/cambodia-addresses?${query}`)
    .then((r) => (r.ok ? r.json() : null))
    .then((j) => {
      const data = j?.data || [];
      addressCache.set(query, data);
      return data;
    })
    .catch(() => [])
    .finally(() => inFlightAddress.delete(query));
  inFlightAddress.set(query, p);
  return p;
}

const EMPTY_ADDRESS = {
  gpsCoords: '',
  provinceCode: '',
  provinceName: { km: '', en: '' },
  districtCode: '',
  districtName: { km: '', en: '' },
  communeCode: '',
  communeName: { km: '', en: '' },
  villageCode: '',
  villageName: { km: '', en: '' },
  streetDetail: '',
  streetKm: '',
  postalCode: '',
  countryEn: '',
  countryKm: '',
  mapEmbedUrl: '',
};

export function formatCambodiaAddress(addr = {}, lang = 'en') {
  const parts = [];
  const street = lang === 'km' ? addr.streetKm || addr.streetDetail : addr.streetDetail;
  if (street) parts.push(street);
  const v = lang === 'km' ? addr.villageName?.km || addr.villageName?.en : addr.villageName?.en || addr.villageName?.km;
  const c = lang === 'km' ? addr.communeName?.km || addr.communeName?.en : addr.communeName?.en || addr.communeName?.km;
  const d = lang === 'km' ? addr.districtName?.km || addr.districtName?.en : addr.districtName?.en || addr.districtName?.km;
  const p = lang === 'km' ? addr.provinceName?.km || addr.provinceName?.en : addr.provinceName?.en || addr.provinceName?.km;
  if (v) parts.push(lang === 'km' ? `ភូមិ${v}` : `${v} Village`);
  if (c) parts.push(lang === 'km' ? `ឃុំ/សង្កាត់${c}` : c);
  if (d) parts.push(lang === 'km' ? `ស្រុក/ខណ្ឌ${d}` : d);
  if (p) parts.push(p);
  if (addr.postalCode) parts.push(addr.postalCode);
  const country = lang === 'km' ? addr.countryKm : addr.countryEn;
  if (country) parts.push(country);
  return parts.join(', ');
}

export function CambodiaAddressPicker({
  label = 'Cambodia Address (MEF)',
  value = EMPTY_ADDRESS,
  onChange,
  showStreetDetail = true,
  enableGpsLookup = true,
}) {
  const { toast } = useToast();
  const addr = { ...EMPTY_ADDRESS, ...(value || {}) };
  const [provinces, setProvinces] = useState([]);
  const [districts, setDistricts] = useState([]);
  const [communes, setCommunes] = useState([]);
  const [villages, setVillages] = useState([]);
  const [gpsInput, setGpsInput] = useState(value?.gpsCoords || '');
  const [gpsLoading, setGpsLoading] = useState(false);

  useEffect(() => {
    if (value?.gpsCoords !== undefined) {
      setGpsInput(value.gpsCoords || '');
    }
  }, [value?.gpsCoords]);

  useEffect(() => {
    fetchAddressLevel('level=provinces').then(setProvinces);
  }, []);

  useEffect(() => {
    if (!addr.provinceCode) {
      setDistricts([]);
      return;
    }
    fetchAddressLevel(`level=districts&provinceCode=${encodeURIComponent(addr.provinceCode)}`).then(setDistricts);
  }, [addr.provinceCode]);

  useEffect(() => {
    if (!addr.districtCode) {
      setCommunes([]);
      return;
    }
    fetchAddressLevel(`level=communes&districtCode=${encodeURIComponent(addr.districtCode)}`).then(setCommunes);
  }, [addr.districtCode]);

  useEffect(() => {
    if (!addr.communeCode) {
      setVillages([]);
      return;
    }
    fetchAddressLevel(`level=villages&communeCode=${encodeURIComponent(addr.communeCode)}`).then(setVillages);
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

  const handleGpsLookup = async () => {
    const parts = gpsInput.split(/[,\s]+/).map((s) => s.trim()).filter(Boolean);
    if (parts.length < 2 || Number.isNaN(Number(parts[0])) || Number.isNaN(Number(parts[1]))) {
      toast.error('Enter valid GPS coordinates (e.g. 13.353017770366, 103.86119605588)');
      return;
    }
    setGpsLoading(true);
    try {
      const res = await fetch(
        `${getApiBase()}/public/cambodia-addresses/reverse-geocode?lat=${encodeURIComponent(parts[0])}&lng=${encodeURIComponent(parts[1])}`
      );
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'GPS lookup failed');
      const d = json.data;
      onChange({
        ...EMPTY_ADDRESS,
        gpsCoords: `${parts[0]}, ${parts[1]}`,
        provinceCode: d.provinceCode || '',
        provinceName: d.provinceName || { km: '', en: '' },
        districtCode: d.districtCode || '',
        districtName: d.districtName || { km: '', en: '' },
        communeCode: d.communeCode || '',
        communeName: d.communeName || { km: '', en: '' },
        villageCode: d.villageCode || '',
        villageName: d.villageName || { km: '', en: '' },
        streetDetail: d.streetEn || d.streetDetail || '',
        streetKm: d.streetKm || '',
        postalCode: d.postalCode || '',
        // countryEn: d.countryEn || 'Cambodia',
        // countryKm: d.countryKm || 'ព្រះរាជាណាចក្រកម្ពុជា',
        mapEmbedUrl: d.mapEmbedUrl || '',
      });
      toast.success('GPS coordinates converted to Cambodia address!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setGpsLoading(false);
    }
  };

  const previewEn = formatCambodiaAddress(addr, 'en');

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0a2558]">
          <MapPin className="w-3.5 h-3.5 text-[#1d6ef5]" />
          {label}
        </span>
        {previewEn && <span className="text-[10px] text-slate-500 truncate max-w-[260px]">{previewEn}</span>}
      </div>

      {enableGpsLookup && (
        <div className="flex items-center gap-1.5">
          <input
            type="text"
            value={gpsInput}
            onChange={(e) => setGpsInput(e.target.value)}
            placeholder="GPS Lat, Lng (e.g. 13.35, 103.86)"
            className="flex-1 min-w-0 w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
          />
          <button
            type="button"
            disabled={gpsLoading}
            onClick={handleGpsLookup}
            className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-[11px] font-bold disabled:opacity-60 shrink-0 whitespace-nowrap transition cursor-pointer"
          >
            <Navigation className="w-3 h-3 shrink-0" />
            {gpsLoading ? 'Finding...' : 'Find GPS'}
          </button>
        </div>
      )}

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
        <div className="grid grid-cols-2 gap-2">
          <input
            type="text"
            placeholder="Street / House No. (e.g. Street 26 Watbo)"
            value={addr.streetDetail || ''}
            onChange={(e) => onChange({ ...addr, streetDetail: e.target.value })}
            className="col-span-2 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            placeholder="Postal Code"
            value={addr.postalCode || ''}
            onChange={(e) => onChange({ ...addr, postalCode: e.target.value })}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            placeholder="Country"
            value={addr.countryEn || (addr.provinceCode ? 'Cambodia' : '')}
            onChange={(e) => onChange({ ...addr, countryEn: e.target.value, countryKm: addr.countryKm || 'ព្រះរាជាណាចក្រកម្ពុជា' })}
            className="w-full min-w-0 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs"
          />
        </div>
      )}

      {(previewEn || formatCambodiaAddress(addr, 'km')) && (
        <div className="rounded-lg bg-white border border-slate-200 px-3 py-2 text-[11px] space-y-1">
          {previewEn && (
            <div>
              <span className="font-bold text-slate-600">EN: </span>
              <span className="text-slate-800">{previewEn}</span>
            </div>
          )}
          {formatCambodiaAddress(addr, 'km') && (
            <div className="font-khmer">
              <span className="font-bold text-slate-600">KM: </span>
              <span className="text-slate-800">{formatCambodiaAddress(addr, 'km')}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
