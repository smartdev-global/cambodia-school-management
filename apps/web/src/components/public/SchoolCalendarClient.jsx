'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, CalendarDays, MapPin, Download, ArrowRight } from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t } from '@/lib/api';

const WEEKDAYS_EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_KM = ['អា', 'ច', 'អ', 'ព', 'ព្រ', 'សុ', 'ស'];

function toYmd(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function downloadIcsEvent(ev, lang) {
  const start = ev.eventDate ? new Date(ev.eventDate) : new Date();
  const end = ev.endDate ? new Date(ev.endDate) : new Date(start.getTime() + 2 * 3600 * 1000);
  const fmt = (dt) => dt.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
  const title = (t(ev.title, lang) || 'School Event').replace(/\n/g, ' ');
  const desc = (t(ev.description, lang) || '').replace(/<[^>]+>/g, '').replace(/\n/g, '\\n').slice(0, 400);
  const loc = (t(ev.location, lang) || '').replace(/\n/g, ' ');

  const ics = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//RoboTech Academy Siem Reap//School Calendar//EN',
    'BEGIN:VEVENT',
    `UID:${ev._id}@robotechacademysiemreap.com`,
    `DTSTAMP:${fmt(new Date())}`,
    `DTSTART:${fmt(start)}`,
    `DTEND:${fmt(end)}`,
    `SUMMARY:${title}`,
    loc ? `LOCATION:${loc}` : '',
    desc ? `DESCRIPTION:${desc}` : '',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');

  const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${ev.slug || 'school-event'}.ics`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export function SchoolCalendarClient({ events = [] }) {
  const { lang } = useLanguage();
  const isKm = lang === 'km';
  const now = new Date();
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1));
  const [selectedYmd, setSelectedYmd] = useState('');

  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const todayYmd = toYmd(now);

  const eventsByDay = useMemo(() => {
    const map = new Map();
    for (const ev of events) {
      if (!ev.eventDate) continue;
      const key = toYmd(new Date(ev.eventDate));
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(ev);
    }
    return map;
  }, [events]);

  const calendarCells = useMemo(() => {
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells = [];
    for (let i = 0; i < firstDay; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const dt = new Date(year, month, d);
      cells.push({ day: d, ymd: toYmd(dt) });
    }
    return cells;
  }, [year, month]);

  const monthPrefix = `${year}-${String(month + 1).padStart(2, '0')}`;
  const visibleEvents = useMemo(() => {
    if (selectedYmd) return eventsByDay.get(selectedYmd) || [];
    return events
      .filter((ev) => ev.eventDate && toYmd(new Date(ev.eventDate)).startsWith(monthPrefix))
      .sort((a, b) => new Date(a.eventDate) - new Date(b.eventDate));
  }, [events, eventsByDay, selectedYmd, monthPrefix]);

  const monthLabel = cursor.toLocaleDateString(isKm ? 'km-KH' : 'en-US', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Monthly Grid */}
      <div className="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm">
        <div className="flex items-center justify-between gap-3 mb-5">
          <h2 className="text-lg font-extrabold text-[#0a2558] flex items-center gap-2">
            <CalendarDays className="w-5 h-5 text-[#1d6ef5]" />
            {monthLabel}
          </h2>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => { setSelectedYmd(''); setCursor(new Date(year, month - 1, 1)); }}
              aria-label="Previous month"
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => { setSelectedYmd(''); setCursor(new Date(now.getFullYear(), now.getMonth(), 1)); }}
              className="px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-[#0a2558] cursor-pointer"
            >
              {isKm ? 'ខែនេះ' : 'Today'}
            </button>
            <button
              type="button"
              onClick={() => { setSelectedYmd(''); setCursor(new Date(year, month + 1, 1)); }}
              aria-label="Next month"
              className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold uppercase text-slate-400 mb-2">
          {(isKm ? WEEKDAYS_KM : WEEKDAYS_EN).map((w) => (
            <div key={w} className="py-1">{w}</div>
          ))}
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {calendarCells.map((cell, idx) => {
            if (!cell) return <div key={`empty-${idx}`} className="h-12 sm:h-14" />;
            const dayEvents = eventsByDay.get(cell.ymd) || [];
            const isToday = cell.ymd === todayYmd;
            const isSelected = cell.ymd === selectedYmd;
            return (
              <button
                key={cell.ymd}
                type="button"
                onClick={() => setSelectedYmd((prev) => (prev === cell.ymd ? '' : cell.ymd))}
                className={`h-12 sm:h-14 rounded-xl border flex flex-col items-center justify-center gap-1 transition cursor-pointer ${
                  isSelected
                    ? 'bg-[#0a2558] text-white border-[#0a2558] shadow-sm'
                    : dayEvents.length > 0
                      ? 'bg-blue-50/70 border-blue-200 text-[#0a2558] hover:bg-blue-100/70'
                      : isToday
                        ? 'bg-amber-50 border-amber-300 text-[#0a2558]'
                        : 'bg-white border-slate-100 text-slate-700 hover:bg-slate-50'
                }`}
              >
                <span className="text-xs sm:text-sm font-bold">{cell.day}</span>
                {dayEvents.length > 0 && (
                  <span className={`w-1.5 h-1.5 rounded-full ${isSelected ? 'bg-[#facc15]' : 'bg-[#1d6ef5]'}`} />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Events List for Selected Day or Month */}
      <div className="lg:col-span-5 bg-white rounded-3xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <h3 className="text-sm font-extrabold text-[#0a2558]">
            {selectedYmd
              ? `${isKm ? 'ព្រឹត្តិការណ៍ថ្ងៃ' : 'Events on'} ${selectedYmd}`
              : `${isKm ? 'ព្រឹត្តិការណ៍ក្នុងខែ' : 'Events in'} ${monthLabel}`}
          </h3>
          {selectedYmd && (
            <button
              type="button"
              onClick={() => setSelectedYmd('')}
              className="text-xs font-bold text-[#1d6ef5] hover:underline cursor-pointer"
            >
              {isKm ? 'មើលពេញខែ' : 'Show full month'}
            </button>
          )}
        </div>

        {visibleEvents.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-500">
            {isKm ? 'មិនមានព្រឹត្តិការណ៍ក្នុងកាលបរិច្ឆេទនេះទេ។' : 'No scheduled events for this period.'}
          </div>
        ) : (
          <div className="space-y-3">
            {visibleEvents.map((ev) => (
              <div key={ev._id} className="rounded-2xl border border-slate-200 p-4 space-y-2 hover:border-[#1d6ef5]/40 transition">
                <div className="text-[11px] font-mono font-bold text-[#1d6ef5]">
                  {ev.eventDate ? toYmd(new Date(ev.eventDate)) : ''}
                </div>
                <Link href={`/events/${ev.slug}`} className="block text-sm font-extrabold text-[#0a2558] hover:text-[#1d6ef5]">
                  {t(ev.title, lang)}
                </Link>
                {t(ev.location, lang) && (
                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <MapPin className="w-3.5 h-3.5 shrink-0" />
                    <span>{t(ev.location, lang)}</span>
                  </div>
                )}
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Link
                    href={`/events/${ev.slug}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#0a2558] hover:bg-[#154296] text-white text-[11px] font-bold"
                  >
                    {isKm ? 'មើលលម្អិត' : 'Details'} <ArrowRight className="w-3 h-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => downloadIcsEvent(ev, lang)}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700 text-[11px] font-bold cursor-pointer"
                  >
                    <Download className="w-3 h-3" /> {isKm ? 'បន្ថែមប្រតិទិន (.ics)' : 'Add to Calendar'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
