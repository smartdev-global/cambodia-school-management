import {
  getProvinces,
  getDistricts,
  getCommunes,
  getVillages,
  loadVillages,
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
