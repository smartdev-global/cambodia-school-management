import {
  getProvinces,
  getDistricts,
  getCommunes,
  getVillages,
  loadVillages,
  search as searchGazetteer,
} from '@sothikhorn/cambodia-gazetteer';
import { CambodiaAddress } from '../models/CambodiaAddress.js';

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

let indexCache = null;
let indexExpiresAt = 0;
let loadingPromise = null;

async function buildRowsFromGazetteer() {
  await loadVillages();
  const rows = [];
  const provinces = getProvinces();

  for (const p of provinces) {
    const districts = getDistricts(p.code) || [];
    for (const d of districts) {
      const communes = getCommunes(d.code) || [];
      for (const c of communes) {
        const villages = getVillages(c.code) || [];
        for (const v of villages) {
          rows.push({
            province_code: p.code,
            province_kh: p.name || '',
            province_en: p.en_name || '',
            district_code: d.code,
            district_kh: d.name || '',
            district_en: d.en_name || '',
            commune_code: c.code,
            commune_kh: c.name || '',
            commune_en: c.en_name || '',
            village_code: v.code,
            village_kh: v.name || '',
            village_en: v.en_name || '',
          });
        }
      }
    }
  }
  return rows;
}

function buildIndex(rows, source = 'gazetteer') {
  const provincesMap = new Map();
  const districtsMap = new Map();
  const communesMap = new Map();
  const villagesMap = new Map();

  for (const r of rows) {
    if (r.province_code && !provincesMap.has(r.province_code)) {
      provincesMap.set(r.province_code, {
        code: r.province_code,
        km: r.province_kh || '',
        en: r.province_en || '',
      });
    }
    if (r.province_code && r.district_code) {
      if (!districtsMap.has(r.province_code)) districtsMap.set(r.province_code, new Map());
      const dMap = districtsMap.get(r.province_code);
      if (!dMap.has(r.district_code)) {
        dMap.set(r.district_code, {
          code: r.district_code,
          km: r.district_kh || '',
          en: r.district_en || '',
        });
      }
    }
    if (r.district_code && r.commune_code) {
      if (!communesMap.has(r.district_code)) communesMap.set(r.district_code, new Map());
      const cMap = communesMap.get(r.district_code);
      if (!cMap.has(r.commune_code)) {
        cMap.set(r.commune_code, {
          code: r.commune_code,
          km: r.commune_kh || '',
          en: r.commune_en || '',
        });
      }
    }
    if (r.commune_code && r.village_code) {
      if (!villagesMap.has(r.commune_code)) villagesMap.set(r.commune_code, new Map());
      const vMap = villagesMap.get(r.commune_code);
      if (!vMap.has(r.village_code)) {
        vMap.set(r.village_code, {
          code: r.village_code,
          km: r.village_kh || '',
          en: r.village_en || '',
        });
      }
    }
  }

  const toSortedArray = (map) =>
    Array.from(map.values()).sort((a, b) => a.code.localeCompare(b.code));

  const districtsByProvince = {};
  for (const [k, m] of districtsMap.entries()) districtsByProvince[k] = toSortedArray(m);

  const communesByDistrict = {};
  for (const [k, m] of communesMap.entries()) communesByDistrict[k] = toSortedArray(m);

  const villagesByCommune = {};
  for (const [k, m] of villagesMap.entries()) villagesByCommune[k] = toSortedArray(m);

  return {
    source,
    totalVillages: rows.length,
    provinces: toSortedArray(provincesMap),
    districtsByProvince,
    communesByDistrict,
    villagesByCommune,
  };
}

async function saveRowsToDb(rows) {
  if (!rows.length) return 0;
  const CHUNK = 2000;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const slice = rows.slice(i, i + CHUNK);
    await CambodiaAddress.bulkWrite(
      slice.map((r) => ({
        updateOne: {
          filter: { village_code: r.village_code },
          update: { $set: r },
          upsert: true,
        },
      })),
      { ordered: false }
    );
  }
  return rows.length;
}

export async function syncCambodiaAddressesToDb() {
  const rows = await buildRowsFromGazetteer();
  const count = await saveRowsToDb(rows);
  const idx = buildIndex(rows, 'mongodb');
  indexCache = idx;
  indexExpiresAt = Date.now() + CACHE_TTL_MS;
  return { count, provinces: idx.provinces.length };
}

export async function getCambodiaAddressIndex() {
  if (indexCache && Date.now() < indexExpiresAt) {
    return indexCache;
  }
  if (!loadingPromise) {
    loadingPromise = (async () => {
      try {
        const existingCount = await CambodiaAddress.countDocuments();
        if (existingCount >= 14000) {
          const dbRows = await CambodiaAddress.find().lean();
          const idx = buildIndex(dbRows, 'mongodb');
          indexCache = idx;
          indexExpiresAt = Date.now() + CACHE_TTL_MS;
          return idx;
        }

        const rows = await buildRowsFromGazetteer();
        const idx = buildIndex(rows, 'gazetteer');
        indexCache = idx;
        indexExpiresAt = Date.now() + CACHE_TTL_MS;
        // Persist to MongoDB in background without blocking the dropdown response
        saveRowsToDb(rows).catch(() => {});
        return idx;
      } finally {
        loadingPromise = null;
      }
    })();
  }
  return loadingPromise;
}

export async function reverseGeocodeCambodia(latInput, lngInput) {
  const lat = Number(latInput);
  const lng = Number(lngInput);
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    const err = new Error('Invalid GPS coordinates (lat, lng)');
    err.statusCode = 400;
    throw err;
  }

  await loadVillages();
  const headers = { 'User-Agent': 'SmartEduSchoolCMS/1.0' };
  const [enRes, kmRes] = await Promise.all([
    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=en&addressdetails=1`, {
      headers,
      signal: AbortSignal.timeout(10000),
    }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
    fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&accept-language=km&addressdetails=1`, {
      headers,
      signal: AbortSignal.timeout(10000),
    }).then((r) => (r.ok ? r.json() : null)).catch(() => null),
  ]);

  const addrEn = enRes?.address || {};
  const addrKm = kmRes?.address || {};
  const iso = String(addrEn['ISO3166-2-lvl4'] || addrKm['ISO3166-2-lvl4'] || '');
  const isoProvCode = iso.startsWith('KH-') ? iso.slice(3).padStart(2, '0') : '';

  const streetEn = [addrEn.house_number, addrEn.road].filter(Boolean).join(' ').trim() || addrEn.road || '';
  const streetKm = [addrKm.house_number, addrKm.road].filter(Boolean).join(' ').trim() || addrKm.road || '';
  const postcode = addrEn.postcode || addrKm.postcode || '';

  let province = getProvinces().find((p) => p.code === isoProvCode) || null;
  if (!province && addrEn.state) {
    const stLower = addrEn.state.toLowerCase().replace(/\s+/g, '');
    province = getProvinces().find((p) => p.en_name.toLowerCase().replace(/\s+/g, '') === stLower) || null;
  }

  let district = null;
  let commune = null;
  let village = null;

  // Try matching village/commune from road/suburb/village/hamlet keywords
  const candidates = [
    addrEn.hamlet,
    addrEn.village,
    addrEn.neighbourhood,
    addrEn.suburb,
    ...(streetEn ? streetEn.split(/[\s,]+/).filter((w) => w.length >= 3) : []),
    addrEn.city,
    addrEn.county,
  ].filter(Boolean);

  for (const kw of candidates) {
    const hits = searchGazetteer(kw, { limit: 15 }) || [];
    const matched = hits.find((h) => !province || h.province?.code === province.code || h.code?.startsWith(province.code));
    if (matched) {
      if (matched.level === 'village') {
        village = { code: matched.code, name: matched.name, en_name: matched.en_name };
        commune = matched.commune || commune;
        district = matched.district || district;
        province = matched.province ? { code: matched.province.code, name: matched.province.name, en_name: matched.province.en_name } : province;
        break;
      } else if (matched.level === 'commune' && !commune) {
        commune = { code: matched.code, name: matched.name, en_name: matched.en_name };
        district = matched.district || district;
        province = matched.province ? { code: matched.province.code, name: matched.province.name, en_name: matched.province.en_name } : province;
      } else if (matched.level === 'district' && !district) {
        district = { code: matched.code, name: matched.name, en_name: matched.en_name };
        province = matched.province ? { code: matched.province.code, name: matched.province.name, en_name: matched.province.en_name } : province;
      }
    }
  }

  // Fallback district match within province if still missing
  if (province && !district && (addrEn.city || addrEn.county)) {
    const cityName = (addrEn.city || addrEn.county).toLowerCase();
    district = (getDistricts(province.code) || []).find(
      (d) => cityName.includes(d.en_name.toLowerCase()) || d.en_name.toLowerCase().includes(cityName)
    ) || null;
  }

  return {
    lat,
    lng,
    streetEn,
    streetKm,
    postalCode: postcode,
    // countryEn: addrEn.country || 'Cambodia',
    // countryKm: addrKm.country || 'ព្រះរាជាណាចក្រកម្ពុជា',
    provinceCode: province?.code || '',
    provinceName: province ? { km: province.name, en: province.en_name } : { km: addrKm.state || '', en: addrEn.state || '' },
    districtCode: district?.code || '',
    districtName: district ? { km: district.name, en: district.en_name } : { km: addrKm.city || '', en: addrEn.city || '' },
    communeCode: commune?.code || '',
    communeName: commune ? { km: commune.name, en: commune.en_name } : { km: addrKm.suburb || '', en: addrEn.suburb || '' },
    villageCode: village?.code || '',
    villageName: village ? { km: village.name, en: village.en_name } : { km: addrKm.village || '', en: addrEn.village || '' },
    streetDetail: streetEn,
    mapEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(
      [streetEn, district?.en_name, province?.en_name, 'Cambodia'].filter(Boolean).join(', ') || `${lat},${lng}`
    )}&ll=${lat},${lng}&z=16&output=embed`,
  };
}
