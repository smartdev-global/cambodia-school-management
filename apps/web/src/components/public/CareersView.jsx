'use client';

import { useState, useMemo } from 'react';
import Link from 'next/link';
import {
  Briefcase,
  Cpu,
  MapPin,
  Clock,
  Search,
  ArrowRight,
  Calendar,
  Sparkles,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { useLanguage } from '@/context/LanguageContext';
import { t, getApiBase, resolveMediaUrl } from '@/lib/api';
import { formatDate } from '@/lib/format';
import { useMenuBanner, PageBreadcrumb } from './PublicShell';

const DEPT_LABELS = {
  all: { en: 'All Positions', km: 'មុខតំណែងទាំងអស់' },
  stem_robotics: { en: 'STEM & Robotics', km: 'STEM និងរ៉ូបូត' },
  coding_ai: { en: 'Coding & AI', km: 'សរសេរកម្មវិធី និង AI' },
  ict: { en: 'ICT & Web Dev', km: 'ICT និងអភិវឌ្ឍន៍គេហទំព័រ' },
  science_math: { en: 'Science & Math', km: 'វិទ្យាសាស្ត្រ និងគណិតវិទ្យា' },
  languages: { en: 'Languages', km: 'ភាសា' },
  administration: { en: 'Administration', km: 'រដ្ឋបាល' },
  other: { en: 'Other', km: 'ផ្សេងៗ' },
};

const TYPE_LABELS = {
  full_time: { en: 'Full-time', km: 'ពេញម៉ោង' },
  part_time: { en: 'Part-time', km: 'ក្រៅម៉ោង' },
  contract: { en: 'Contract', km: 'កិច្ចសន្យា' },
  internship: { en: 'Internship', km: 'កម្មសិក្សា' },
};

const STATUS_LABELS = {
  submitted: { en: 'Submitted', km: 'បានដាក់ពាក្យ', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  screening: { en: 'Under Screening', km: 'កំពុងពិនិត្យ', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  interview_scheduled: { en: 'Interview Scheduled', km: 'ណាត់សម្ភាសន៍', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  demo_teaching: { en: 'Demo Teaching', km: 'បង្រៀនសាកល្បង', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  offered: { en: 'Offer Extended', km: 'ផ្តល់ការងារ', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  hired: { en: 'Hired', km: 'បានជ្រើសរើស', cls: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  rejected: { en: 'Not Selected', km: 'មិនត្រូវបានជ្រើសរើស', cls: 'bg-rose-50 text-rose-700 border-rose-200' },
};

export function CareersView({ jobs = [], seo = null }) {
  const { lang } = useLanguage();
  const [department, setDepartment] = useState('all');
  const [employmentType, setEmploymentType] = useState('all');
  const [query, setQuery] = useState('');

  const [trackCode, setTrackCode] = useState('');
  const [trackContact, setTrackContact] = useState('');
  const [tracking, setTracking] = useState(false);
  const [trackResult, setTrackResult] = useState(null);
  const [trackError, setTrackError] = useState('');

  const resolvedBanner = useMenuBanner(seo?.ogImage || '');
  const bgUrl = resolvedBanner ? resolveMediaUrl(resolvedBanner) : '';

  const filteredJobs = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((job) => {
      if (department !== 'all' && job.department !== department) return false;
      if (employmentType !== 'all' && job.employmentType !== employmentType) return false;
      if (!q) return true;
      const hay = [
        job.title?.en,
        job.title?.km,
        job.summary?.en,
        job.summary?.km,
        ...(job.techStack || []),
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [jobs, department, employmentType, query]);

  const handleTrackStatus = async (e) => {
    e.preventDefault();
    setTrackError('');
    setTrackResult(null);
    if (!trackCode.trim() || !trackContact.trim()) {
      setTrackError(
        lang === 'km'
          ? 'សូមបញ្ចូលលេខកូដពាក្យសុំ និងអ៊ីមែល ឬលេខទូរស័ព្ទ'
          : 'Please enter your application code and email or phone.'
      );
      return;
    }
    setTracking(true);
    try {
      const params = new URLSearchParams({
        code: trackCode.trim().toUpperCase(),
        contact: trackContact.trim(),
      });
      const res = await fetch(`${getApiBase()}/public/careers/applications/status?${params.toString()}`);
      const data = await res.json();
      if (!res.ok || !data?.data) {
        setTrackError(data?.message || 'Application not found');
      } else {
        setTrackResult(data.data);
      }
    } catch {
      setTrackError('Unable to check status right now. Please try again.');
    } finally {
      setTracking(false);
    }
  };

  return (
    <div>
      <section
        style={
          bgUrl
            ? {
                backgroundImage: `linear-gradient(120deg, rgba(10, 37, 88, 0.88) 0%, rgba(21, 66, 150, 0.78) 100%), url("${bgUrl}")`,
                backgroundSize: 'cover',
                backgroundPosition: 'center',
              }
            : {
                background: 'linear-gradient(110deg, var(--brand-primary, #0a2558) 0%, var(--brand-secondary, #1d6ef5) 100%)',
              }
        }
        className="text-white py-14"
      >
        <div className="max-w-7xl mx-auto px-4">
          <PageBreadcrumb
            currentTitle={t(
              seo?.metaTitle,
              lang,
              lang === 'km' ? 'ឱកាសការងារ និងជ្រើសរើសគ្រូបច្ចេកវិទ្យា' : 'Careers & Tech Faculty Openings'
            )}
          />
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 border border-white/20 text-xs font-semibold text-[#facc15] mb-3">
            <Cpu className="w-3.5 h-3.5" />
            <span>{lang === 'km' ? 'ជ្រើសរើសគ្រូបង្រៀនបច្ចេកវិទ្យា' : 'Tech Teacher & STEM Recruitment'}</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
            {t(seo?.metaTitle, lang, lang === 'km' ? 'ឱកាសការងារ និងជ្រើសរើសគ្រូបច្ចេកវិទ្យា' : 'Careers & Tech Faculty Openings')}
          </h1>
          <p className="text-blue-100 text-sm sm:text-base mt-2 max-w-2xl">
            {t(
              seo?.metaDescription,
              lang,
              lang === 'km'
                ? 'ចូលរួមជាមួយក្រុមគ្រូបង្រៀន STEM, រ៉ូបូត, AI និងការសរសេរកម្មវិធី ដើម្បីបណ្តុះបណ្តាលយុវជនកម្ពុជា។'
                : 'Join our Robotics, Coding, AI, and STEM faculty to inspire the next generation of Cambodian innovators.'
            )}
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 py-10 space-y-10">
        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            <div className="md:col-span-8 relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  lang === 'km'
                    ? 'ស្វែងរកតាមមុខតំណែង ឬជំនាញ (ឧ. Python, Robotics, AI)...'
                    : 'Search by role or tech stack (e.g. Python, Robotics, Arduino, AI)...'
                }
                className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
            </div>
            <div className="md:col-span-4">
              <select
                value={employmentType}
                onChange={(e) => setEmploymentType(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              >
                <option value="all">{lang === 'km' ? 'ប្រភេទការងារទាំងអស់' : 'All Employment Types'}</option>
                {Object.entries(TYPE_LABELS).map(([val, lbl]) => (
                  <option key={val} value={val}>
                    {t(lbl, lang)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {Object.entries(DEPT_LABELS).map(([key, lbl]) => {
              const active = department === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setDepartment(key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition cursor-pointer ${
                    active
                      ? 'bg-[#0a2558] text-white shadow-sm'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {t(lbl, lang)}
                </button>
              );
            })}
          </div>
        </div>

        {/* Job Cards */}
        {filteredJobs.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center space-y-2">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto" />
            <h2 className="text-base font-bold text-slate-800">
              {lang === 'km' ? 'មិនមានមុខតំណែងដែលត្រូវនឹងការស្វែងរកទេ' : 'No matching positions found'}
            </h2>
            <p className="text-sm text-slate-500">
              {lang === 'km'
                ? 'សូមសាកល្បងផ្លាស់ប្តូរតម្រង ឬពិនិត្យម្តងទៀតពេលក្រោយ។'
                : 'Try adjusting your filters or check back soon for new openings.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredJobs.map((job) => (
              <Link
                key={job._id}
                href={`/careers/${job.slug}`}
                className="group bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm hover:shadow-lg hover:border-[#1d6ef5]/40 transition flex flex-col justify-between"
              >
                <div>
                  {job.coverImage && (
                    <div className="h-44 w-full overflow-hidden bg-slate-100">
                      <img
                        src={resolveMediaUrl(job.coverImage)}
                        alt={t(job.title, lang)}
                        className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                      />
                    </div>
                  )}
                  <div className="p-6 pb-0 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-blue-50 text-[#1d6ef5]">
                      {t(DEPT_LABELS[job.department] || DEPT_LABELS.other, lang)}
                    </span>
                    {job.isFeatured && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700">
                        <Sparkles className="w-3 h-3" /> {lang === 'km' ? 'សំខាន់' : 'Featured'}
                      </span>
                    )}
                  </div>

                  <h2 className="text-lg font-extrabold text-[#0a2558] group-hover:text-[#1d6ef5] transition line-clamp-2">
                    {t(job.title, lang)}
                  </h2>

                  {t(job.summary, lang) && (
                    <p className="text-xs sm:text-sm text-slate-600 line-clamp-3 leading-relaxed">
                      {t(job.summary, lang)}
                    </p>
                  )}

                  {Array.isArray(job.techStack) && job.techStack.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {job.techStack.slice(0, 5).map((tag) => (
                        <span
                          key={tag}
                          className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
                </div>

                <div className="p-6 pt-4 mt-5 border-t border-slate-100 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-[#1d6ef5]" />
                      {t(TYPE_LABELS[job.employmentType] || TYPE_LABELS.full_time, lang)}
                    </span>
                    {t(job.location, lang) && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#1d6ef5]" />
                        {t(job.location, lang)}
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Users className="w-3.5 h-3.5 text-[#1d6ef5]" />
                      {job.openings || 1} {lang === 'km' ? 'នាក់' : job.openings > 1 ? 'openings' : 'opening'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs font-bold text-emerald-700">
                      {job.salaryRange || (lang === 'km' ? 'ប្រាក់បៀវត្សរ៍ប្រកួតប្រជែង' : 'Competitive Salary')}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#1d6ef5] group-hover:translate-x-0.5 transition">
                      {lang === 'km' ? 'មើលលម្អិត' : 'Apply Now'} <ArrowRight className="w-3.5 h-3.5" />
                    </span>
                  </div>

                  {job.deadline && (
                    <div className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {lang === 'km' ? 'ផុតកំណត់៖ ' : 'Deadline: '}
                      {formatDate(job.deadline, lang)}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Application Status Tracker */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-sm">
          <div className="max-w-3xl">
            <h2 className="text-lg font-extrabold text-[#0a2558]">
              {lang === 'km' ? 'តាមដានស្ថានភាពពាក្យសុំការងារ' : 'Track Your Application Status'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-1">
              {lang === 'km'
                ? 'បញ្ចូលលេខកូដពាក្យសុំ (ឧ. JOB-2026-A1B2) និងអ៊ីមែល ឬលេខទូរស័ព្ទរបស់អ្នក។'
                : 'Enter your application code (e.g. JOB-2026-A1B2) and the email or phone number you applied with.'}
            </p>

            <form onSubmit={handleTrackStatus} className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
              <input
                type="text"
                value={trackCode}
                onChange={(e) => setTrackCode(e.target.value)}
                placeholder="JOB-2026-XXXX"
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
              />
              <input
                type="text"
                value={trackContact}
                onChange={(e) => setTrackContact(e.target.value)}
                placeholder={lang === 'km' ? 'អ៊ីមែល ឬលេខទូរស័ព្ទ' : 'Email or Phone'}
                className="px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25"
              />
              <button
                type="submit"
                disabled={tracking}
                className="px-5 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-bold transition disabled:opacity-60 cursor-pointer"
              >
                {tracking
                  ? lang === 'km'
                    ? 'កំពុងស្វែងរក...'
                    : 'Checking...'
                  : lang === 'km'
                    ? 'ពិនិត្យស្ថានភាព'
                    : 'Check Status'}
              </button>
            </form>

            {trackError && <p className="text-xs text-rose-600 font-semibold mt-3">{trackError}</p>}

            {trackResult && (() => {
              const pipelineSteps = [
                { key: 'submitted', en: 'Submitted', km: 'ដាក់ពាក្យ' },
                { key: 'screening', en: 'Screening', km: 'ពិនិត្យ' },
                { key: 'interview_scheduled', en: 'Interview', km: 'សម្ភាសន៍' },
                { key: 'demo_teaching', en: 'Demo Class', km: 'បង្រៀនសាក' },
                { key: 'offered', en: 'Offer', km: 'ផ្តល់ការងារ' },
                { key: 'hired', en: 'Hired', km: 'ជ្រើសរើស' },
              ];
              const isRejected = trackResult.status === 'rejected';
              const activeIdx = pipelineSteps.findIndex((s) => s.key === trackResult.status);
              const badge = STATUS_LABELS[trackResult.status] || STATUS_LABELS.submitted;

              return (
                <div className="mt-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-50 to-white p-5 sm:p-6 shadow-sm space-y-5">
                  <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-slate-200/80">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-md bg-[#0a2558]/5 border border-[#0a2558]/15 font-mono text-xs font-extrabold text-[#1d6ef5]">
                          {trackResult.applicationCode}
                        </span>
                        {trackResult.createdAt && (
                          <span className="text-[11px] text-slate-400">
                            {lang === 'km' ? 'បានដាក់ពាក្យ៖ ' : 'Applied: '}
                            {formatDate(trackResult.createdAt, lang)}
                          </span>
                        )}
                      </div>
                      <h3 className="text-base sm:text-lg font-extrabold text-[#0a2558]">
                        {trackResult.fullName}
                      </h3>
                      <p className="text-xs sm:text-sm font-medium text-slate-600 flex items-center gap-1.5">
                        <Briefcase className="w-3.5 h-3.5 text-[#1d6ef5] shrink-0" />
                        <span>{trackResult.jobTitle}</span>
                      </p>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border shadow-xs ${badge.cls}`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t(badge, lang)}
                    </span>
                  </div>

                  {/* Pipeline Progress Bar */}
                  {!isRejected ? (
                    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                      {pipelineSteps.map((s, idx) => {
                        const completed = activeIdx > idx;
                        const current = activeIdx === idx;
                        return (
                          <div key={s.key} className="flex flex-col items-center text-center gap-1.5">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border-2 transition ${
                                current
                                  ? 'bg-[#1d6ef5] border-[#1d6ef5] text-white shadow-md ring-4 ring-[#1d6ef5]/15'
                                  : completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'bg-white border-slate-200 text-slate-400'
                              }`}
                            >
                              {completed ? '✓' : idx + 1}
                            </div>
                            <span
                              className={`text-[11px] font-bold leading-tight ${
                                current ? 'text-[#0a2558]' : completed ? 'text-emerald-700' : 'text-slate-400'
                              }`}
                            >
                              {lang === 'km' ? s.km : s.en}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs text-rose-700 font-medium">
                      {lang === 'km'
                        ? 'សូមអរគុណសម្រាប់ការដាក់ពាក្យ។ សូមតាមដានឱកាសការងារថ្មីៗនាពេលខាងមុខ។'
                        : 'Thank you for applying. While you were not selected for this role, please watch for future openings.'}
                    </div>
                  )}

                  {/* Scheduled Interview Callout */}
                  {trackResult.interviewDate && (
                    <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Calendar className="w-4 h-4" />
                      </div>
                      <div>
                        <div className="text-[11px] font-bold uppercase tracking-wider text-amber-700">
                          {lang === 'km' ? 'កាលបរិច្ឆេទសម្ភាសន៍ / បង្រៀនសាកល្បង' : 'Scheduled Interview / Demo Date'}
                        </div>
                        <div className="text-sm font-extrabold text-amber-900">
                          {formatDate(trackResult.interviewDate, lang)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>
    </div>
  );
}
