'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Building2,
  MapPin,
  Phone,
  Mail,
  ExternalLink,
  ArrowRight,
  Star,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { resolveMediaUrl } from '@/lib/api';

function buildMapLink(branch) {
  if (branch.googleMapUrl?.trim()) return branch.googleMapUrl.trim();
  const gps = branch.cambodiaAddress?.gpsCoords?.trim();
  if (gps) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(gps)}`;
  const addr = branch.address?.en || branch.name?.en;
  if (addr) return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(addr)}`;
  return '';
}

function formatAddress(branch, isKm) {
  if (isKm && branch.address?.km) return branch.address.km;
  if (branch.address?.en) return branch.address.en;
  const ca = branch.cambodiaAddress || {};
  const parts = isKm
    ? [ca.streetKm, ca.villageName?.km, ca.communeName?.km, ca.districtName?.km, ca.provinceName?.km]
    : [ca.streetDetail, ca.villageName?.en, ca.communeName?.en, ca.districtName?.en, ca.provinceName?.en];
  return parts.filter(Boolean).join(', ');
}

export function BranchesClient({ branches = [] }) {
  const { lang } = useLanguage();
  const isKm = lang === 'km';
  const [selectedProvince, setSelectedProvince] = useState('all');

  const provinces = useMemo(() => {
    const map = new Map();
    for (const b of branches) {
      const code = b.cambodiaAddress?.provinceCode || b.cambodiaAddress?.provinceName?.en || '';
      if (!code) continue;
      if (!map.has(code)) {
        map.set(code, {
          code,
          en: b.cambodiaAddress?.provinceName?.en || code,
          km: b.cambodiaAddress?.provinceName?.km || b.cambodiaAddress?.provinceName?.en || code,
        });
      }
    }
    return [...map.values()];
  }, [branches]);

  const filtered = useMemo(() => {
    if (selectedProvince === 'all') return branches;
    return branches.filter((b) => {
      const code = b.cambodiaAddress?.provinceCode || b.cambodiaAddress?.provinceName?.en || '';
      return code === selectedProvince;
    });
  }, [branches, selectedProvince]);

  if (branches.length === 0) {
    return (
      <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center shadow-sm">
        <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
        <h3 className="text-lg font-bold text-[#0a2558]">
          {isKm ? 'មិនទាន់មានសាខាសាលាទេ' : 'No Campuses Listed Yet'}
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          {isKm ? 'សូមទាក់ទងមកកាន់សាលារបស់យើងសម្រាប់ព័ត៌មានទីតាំង។' : 'Please contact our school office for location details.'}
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Province Filter Chips (only shown when branches span 2+ provinces) */}
      {provinces.length > 1 && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-3 shadow-sm flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedProvince('all')}
            className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
              selectedProvince === 'all'
                ? 'bg-[#0a2558] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isKm ? `សាខាទាំងអស់ (${branches.length})` : `All Campuses (${branches.length})`}
          </button>
          {provinces.map((p) => (
            <button
              key={p.code}
              type="button"
              onClick={() => setSelectedProvince(p.code)}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                selectedProvince === p.code
                  ? 'bg-[#0a2558] text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {isKm ? p.km : p.en}
            </button>
          ))}
        </div>
      )}

      {/* Campus Cards Grid */}
      <div className={`grid grid-cols-1 gap-6 ${filtered.length === 1 ? 'max-w-2xl mx-auto' : 'md:grid-cols-2'}`}>
        {filtered.map((branch) => {
          const name = isKm
            ? branch.name?.km || branch.name?.en
            : branch.name?.en || branch.name?.km;
          const secondaryName = isKm ? branch.name?.en : branch.name?.km;
          const addr = formatAddress(branch, isKm);
          const mapLink = buildMapLink(branch);

          return (
            <article
              key={branch._id}
              className="group bg-white rounded-3xl border border-slate-200/90 shadow-sm hover:shadow-xl hover:border-[#1d6ef5]/40 transition-all overflow-hidden flex flex-col"
            >
              {/* Top Navy Accent Header */}
              <div className="relative bg-gradient-to-r from-[#0a2558] to-[#154296] px-6 py-5 text-white flex items-center gap-4">
                {branch.logoUrl ? (
                  <img
                    src={resolveMediaUrl(branch.logoUrl)}
                    alt={name}
                    className="w-14 h-14 rounded-2xl object-contain bg-white p-1.5 shadow-md shrink-0"
                  />
                ) : (
                  <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/25 flex items-center justify-center shrink-0">
                    <Building2 className="w-7 h-7 text-[#facc15]" />
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded-md bg-white/15 text-[10px] font-mono font-bold tracking-wider">
                      {branch.code}
                    </span>
                    {branch.isMain && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#facc15] text-[#0a2558] text-[10px] font-black uppercase">
                        <Star className="w-2.5 h-2.5 fill-current" />
                        {isKm ? 'សាខាធំ' : 'Main Campus'}
                      </span>
                    )}
                  </div>
                  <h2 className="text-lg font-extrabold leading-tight truncate">{name}</h2>
                  {secondaryName && secondaryName !== name && (
                    <p className="text-xs text-blue-100/85 truncate mt-0.5">{secondaryName}</p>
                  )}
                </div>
              </div>

              {/* Card Body */}
              <div className="p-6 flex-1 flex flex-col justify-between gap-5">
                <div className="space-y-3 text-sm text-slate-700">
                  {addr && (
                    <div className="flex items-start gap-3">
                      <span className="w-8 h-8 rounded-xl bg-blue-50 text-[#0a2558] flex items-center justify-center shrink-0 mt-0.5">
                        <MapPin className="w-4 h-4" />
                      </span>
                      <span className="leading-relaxed text-slate-700">{addr}</span>
                    </div>
                  )}

                  {branch.phone && (
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                        <Phone className="w-4 h-4" />
                      </span>
                      <a
                        href={`tel:${branch.phone.replace(/\s+/g, '')}`}
                        className="font-semibold text-slate-800 hover:text-[#1d6ef5] transition"
                      >
                        {branch.phone}
                      </a>
                    </div>
                  )}

                  {branch.email && (
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0">
                        <Mail className="w-4 h-4" />
                      </span>
                      <a
                        href={`mailto:${branch.email}`}
                        className="font-medium text-slate-700 hover:text-[#1d6ef5] transition truncate"
                      >
                        {branch.email}
                      </a>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-100">
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 transition"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      {isKm ? 'មើលផែនទី Google' : 'Open in Google Maps'}
                    </a>
                  )}
                  <Link
                    href={`/apply?branch=${branch._id}`}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-xs transition"
                  >
                    {isKm ? 'ចុះឈ្មោះនៅសាខានេះ' : 'Apply at This Campus'}
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

/**
 * Compact Homepage "Our Campuses" strip linking to /branches and /apply?branch=<id>.
 */
export function HomeCampusesStrip({ branches = [] }) {
  const { lang } = useLanguage();
  const isKm = lang === 'km';
  if (!Array.isArray(branches) || branches.length === 0) return null;

  return (
    <section className="py-14 bg-gradient-to-b from-slate-50 to-white border-t border-slate-200/70">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-[#0a2558] text-xs font-extrabold uppercase tracking-wider mb-2">
              <Building2 className="w-3.5 h-3.5" />
              {isKm ? 'សាខាសាលា' : 'Our Campuses'}
            </span>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0a2558] tracking-tight">
              {isKm ? 'ទីតាំងសាលារបស់យើង' : 'Visit Our School Locations'}
            </h2>
          </div>
          <Link
            href="/branches"
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#1d6ef5] hover:text-[#0a2558] transition"
          >
            {isKm ? 'មើលសាខាទាំងអស់' : 'View All Campuses'}
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className={`grid grid-cols-1 gap-5 ${branches.length === 1 ? 'max-w-md' : branches.length === 2 ? 'md:grid-cols-2 max-w-4xl' : 'md:grid-cols-2 lg:grid-cols-3'}`}>
          {branches.slice(0, 3).map((branch) => {
            const name = isKm
              ? branch.name?.km || branch.name?.en
              : branch.name?.en || branch.name?.km;
            const addr = formatAddress(branch, isKm);
            const mapLink = buildMapLink(branch);

            return (
              <div
                key={branch._id}
                className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-sm hover:shadow-md hover:border-[#1d6ef5]/40 transition flex flex-col justify-between gap-4"
              >
                <div className="flex items-start gap-3.5 min-w-0 flex-1">
                  {branch.logoUrl ? (
                    <img
                      src={resolveMediaUrl(branch.logoUrl)}
                      alt={name}
                      className="w-11 h-11 rounded-xl object-contain bg-slate-50 border border-slate-200 p-1 shrink-0"
                    />
                  ) : (
                    <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-100 text-[#0a2558] flex items-center justify-center shrink-0">
                      <Building2 className="w-5 h-5" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#0a2558] truncate">{name}</h3>
                      {branch.isMain && (
                        <span className="px-2 py-0.5 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-black uppercase tracking-wide shrink-0">
                          {isKm ? 'សាខាធំ' : 'Main'}
                        </span>
                      )}
                    </div>
                    {addr && (
                      <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed flex items-start gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span>{addr}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2">
                      {branch.phone && (
                        <a
                          href={`tel:${branch.phone.replace(/\s+/g, '')}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 hover:text-[#1d6ef5] transition"
                        >
                          <Phone className="w-3.5 h-3.5 text-[#1d6ef5]" />
                          {branch.phone}
                        </a>
                      )}
                      {branch.email && (
                        <a
                          href={`mailto:${branch.email}`}
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-[#1d6ef5] transition truncate"
                        >
                          <Mail className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0" />
                          <span className="truncate">{branch.email}</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5 pt-3.5 border-t border-slate-100">
                  {mapLink && (
                    <a
                      href={mapLink}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 hover:border-slate-300 text-xs font-bold text-slate-700 transition whitespace-nowrap"
                    >
                      <MapPin className="w-3.5 h-3.5 text-[#1d6ef5]" />
                      {isKm ? 'មើលផែនទី' : 'View Map'}
                    </a>
                  )}
                  <Link
                    href={`/apply?branch=${branch._id}`}
                    className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold shadow-xs hover:shadow transition whitespace-nowrap ${
                      !mapLink ? 'col-span-2' : ''
                    }`}
                  >
                    {isKm ? 'ចុះឈ្មោះសិក្សា' : 'Apply Here'}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
