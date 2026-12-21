'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { motion } from 'framer-motion';

const OverviewAreaChart = dynamic(
  () => import('@/components/admin/OverviewCharts').then((m) => m.OverviewAreaChart),
  { ssr: false, loading: () => <div className="h-full w-full rounded-xl bg-slate-100 animate-pulse" /> }
);
const OverviewDonutChart = dynamic(
  () => import('@/components/admin/OverviewCharts').then((m) => m.OverviewDonutChart),
  { ssr: false, loading: () => <div className="w-full h-full rounded-full bg-slate-100 animate-pulse" /> }
);
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  ReferenceLine,
} from 'recharts';

function formatUsd(value) {
  const num = Number(value) || 0;
  const abs = Math.abs(num);
  const formatted = abs.toLocaleString(undefined, {
    minimumFractionDigits: Number.isInteger(abs) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return num < 0 ? `-$${formatted}` : `$${formatted}`;
}

function formatAxisUsd(val) {
  const n = Number(val) || 0;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}k`;
  return `$${n}`;
}

function CashflowTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const inc = payload.find((p) => p.dataKey === 'income')?.value ?? 0;
  const exp = payload.find((p) => p.dataKey === 'expense')?.value ?? 0;
  const net = payload.find((p) => p.dataKey === 'net')?.value ?? (inc - exp);
  return (
    <div className="bg-white/95 backdrop-blur-sm rounded-xl border border-slate-200 shadow-lg px-3.5 py-2.5 text-xs space-y-1">
      <div className="font-mono font-bold text-[#0a2558] pb-1 border-b border-slate-100">{label}</div>
      <div className="flex items-center justify-between gap-4 text-emerald-700 font-semibold">
        <span>Income</span><span>{formatUsd(inc)}</span>
      </div>
      <div className="flex items-center justify-between gap-4 text-rose-700 font-semibold">
        <span>Expense</span><span>{formatUsd(exp)}</span>
      </div>
      <div className={`flex items-center justify-between gap-4 font-extrabold pt-1 border-t border-slate-100 ${net >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>
        <span>Net</span><span>{formatUsd(net)}</span>
      </div>
    </div>
  );
}
import {
  FileText,
  Newspaper,
  Inbox,
  Users,
  GraduationCap,
  CalendarDays,
  Plus,
  ArrowRight,
  ExternalLink,
  Sparkles,
  Zap,
  TrendingUp,
  TrendingDown,
  Wallet,
  Activity,
  Palette,
  ShieldCheck,
  Calculator,
  Briefcase,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { AdminCard, AdminCounter } from '@/components/admin/AdminMotion';
import { adminFetch } from '@/lib/api';
import { formatTime } from '@/lib/format';
import { useAuth } from '@/context/AuthContext';
import { useAdminTheme } from '@/context/AdminThemeContext';
import { useAdminLayout } from '@/context/AdminLayoutContext';
import { ErrorBanner } from '@/components/admin/AdminUi';

function formatAuditAction(action = '', resource = '') {
  const clean = String(action)
    .toLowerCase()
    .split('_')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
  return clean || resource || 'Activity';
}

function MiniSparkline({ color = '#1d6ef5', points = '0,22 18,16 34,20 52,10 70,14 88,4' }) {
  return (
    <svg viewBox="0 0 92 28" className="w-14 h-6 shrink-0 overflow-visible">
      <polyline
        fill="none"
        stroke={color}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        points={points}
      />
    </svg>
  );
}

export default function WebsiteOverviewPage() {
  const { hasPermission } = useAuth();
  const { activeTheme } = useAdminTheme();
  const { schoolSettings } = useAdminLayout();
  const schoolName = schoolSettings?.schoolName?.en || 'RoboTech Academy';
  const [data, setData] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [finance, setFinance] = useState(null);
  const [invoiceSummary, setInvoiceSummary] = useState(null);
  const [draftPayrollCount, setDraftPayrollCount] = useState(0);
  const [opsToday, setOpsToday] = useState(null);
  const [branchId, setBranchId] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });
  const [loading, setLoading] = useState(true);

  const loadOverview = () => {
    const qs = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
    setLoading(true);
    setErrorMsg('');
    adminFetch(`/admin/website/overview${qs}`)
      .then((res) => setData(res.data))
      .catch((err) => setErrorMsg(err?.message || 'Failed to load dashboard overview'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadOverview();
  }, [branchId]);

  useEffect(() => {
    const onBranch = (e) => setBranchId(e.detail || '');
    window.addEventListener('admin-branch-change', onBranch);
    return () => window.removeEventListener('admin-branch-change', onBranch);
  }, []);

  useEffect(() => {
    const month = new Date().toISOString().slice(0, 7);
    const qs = new URLSearchParams({ month });
    if (branchId) qs.set('branchId', branchId);
    if (hasPermission('school.finance.manage')) {
      adminFetch(`/admin/school/finance/summary?${qs.toString()}`)
        .then((res) => setFinance(res.data || null))
        .catch(() => {});
    }
    if (hasPermission('school.invoices.manage')) {
      adminFetch(`/admin/school/invoices/summary?${qs.toString()}`)
        .then((res) => setInvoiceSummary(res.data || null))
        .catch(() => {});
    }
    if (hasPermission('school.payroll.manage')) {
      adminFetch(`/admin/school/payroll?${qs.toString()}`)
        .then((res) => {
          const list = res.data || [];
          setDraftPayrollCount(list.filter((p) => p.status !== 'paid').length);
        })
        .catch(() => {});
    }
    if (hasPermission('school.attendance.manage')) {
      const bq = branchId ? `?branchId=${encodeURIComponent(branchId)}` : '';
      Promise.all([
        adminFetch(`/admin/school/face-attendance/analytics${bq}`).catch(() => null),
        adminFetch(`/admin/school/face-attendance/teachers/analytics${bq}`).catch(() => null),
        adminFetch(`/admin/school/leaves${bq}`).catch(() => null),
      ]).then(([stuRes, tcRes, lvRes]) => {
        setOpsToday({
          stuPresent: stuRes?.data?.kpis?.presentToday ?? 0,
          stuLate: stuRes?.data?.kpis?.lateToday ?? 0,
          stuAbsent: stuRes?.data?.kpis?.absentToday ?? 0,
          tcPresent: tcRes?.data?.kpis?.presentToday ?? 0,
          tcLate: tcRes?.data?.kpis?.lateToday ?? 0,
          tcTotal: tcRes?.data?.kpis?.totalTeachers ?? 0,
          pendingLeaves: lvRes?.data?.summary?.pending ?? 0,
          onLeaveToday: lvRes?.data?.summary?.onLeaveToday ?? 0,
        });
      });
    }
  }, [branchId, hasPermission]);

  const stats = data?.stats || {};
  const upcomingEvents = data?.upcomingEvents || [];
  const recentLogs = data?.recentLogs || [];

  const kpiCards = [
    {
      label: 'Total Students',
      value: stats.studentsTotal ?? 0,
      badge: 'Private',
      icon: GraduationCap,
      href: '/admin/school/students',
      iconBg: 'bg-[#1d6ef5] text-white',
      sparkColor: '#1d6ef5',
      points: '0,22 18,17 34,19 52,11 70,13 88,5',
      perm: 'school.students.manage',
    },
    {
      label: 'Public Teachers',
      value: stats.teachersApproved ?? 0,
      badge: `${stats.teachersTotal ?? 0} total`,
      icon: Users,
      href: '/admin/school/teachers',
      iconBg: 'bg-indigo-600 text-white',
      sparkColor: '#6366f1',
      points: '0,20 18,22 34,14 52,16 70,9 88,6',
      perm: 'school.teachers.manage',
    },
    {
      label: 'Published Pages',
      value: stats.pagesPublished ?? 0,
      badge: `${stats.contentsPublished ?? 0} articles`,
      icon: FileText,
      href: '/admin/website/pages',
      iconBg: 'bg-emerald-500 text-white',
      sparkColor: '#10b981',
      points: '0,24 18,18 34,20 52,12 70,8 88,4',
      perm: 'website.page.view',
    },
    {
      label: 'New Inquiries',
      value: stats.newInquiries ?? 0,
      badge: `${stats.inquiriesTotal ?? 0} total`,
      icon: Inbox,
      href: '/admin/website/inquiries',
      iconBg: 'bg-amber-500 text-white',
      sparkColor: '#f59e0b',
      points: '0,18 18,21 34,13 52,17 70,10 88,7',
      perm: 'website.inquiries.manage',
    },
    {
      label: 'Open Tech Jobs',
      value: stats.openJobs ?? 0,
      badge: `${stats.newCareerApplications ?? 0} new apps`,
      icon: Briefcase,
      href: '/admin/school/careers',
      iconBg: 'bg-purple-600 text-white',
      sparkColor: '#9333ea',
      points: '0,22 18,18 34,16 52,12 70,10 88,5',
      perm: 'school.careers.manage',
    },
  ].filter((c) => !c.perm || hasPermission(c.perm));

  const quickActions = [
    {
      label: 'New Page',
      href: '/admin/website/pages',
      icon: FileText,
      tileBg: 'bg-blue-50 text-[#1d6ef5] border-blue-100',
      perm: 'website.page.create',
    },
    {
      label: 'New Article',
      href: '/admin/website/contents',
      icon: Newspaper,
      tileBg: 'bg-emerald-50 text-emerald-600 border-emerald-100',
      perm: 'website.content.create',
    },
    {
      label: 'Add Event',
      href: '/admin/website/events',
      icon: CalendarDays,
      tileBg: 'bg-indigo-50 text-indigo-600 border-indigo-100',
      perm: 'website.content.create',
    },
    {
      label: 'Post Tech Job',
      href: '/admin/school/careers',
      icon: Briefcase,
      tileBg: 'bg-purple-50 text-purple-600 border-purple-100',
      perm: 'school.careers.manage',
    },
    {
      label: 'Enroll Student',
      href: '/admin/school/students',
      icon: Plus,
      tileBg: 'bg-amber-50 text-amber-600 border-amber-100',
      perm: 'school.students.manage',
    },
    {
      label: 'Tuition Invoices',
      href: '/admin/school/invoices',
      icon: Wallet,
      tileBg: 'bg-emerald-50 text-emerald-700 border-emerald-100',
      perm: 'school.invoices.manage',
    },
    {
      label: 'Student Cards',
      href: '/admin/school/student-cards',
      icon: GraduationCap,
      tileBg: 'bg-blue-50 text-[#0a2558] border-blue-100',
      perm: 'school.students.manage',
    },
    {
      label: 'Grades & Reports',
      href: '/admin/school/grades',
      icon: Calculator,
      tileBg: 'bg-indigo-50 text-indigo-700 border-indigo-100',
      perm: 'school.grades.manage',
    },
    {
      label: 'Payroll',
      href: '/admin/school/payroll',
      icon: ShieldCheck,
      tileBg: 'bg-rose-50 text-rose-700 border-rose-100',
      perm: 'school.payroll.manage',
    },
  ].filter((q) => !q.perm || hasPermission(q.perm));

  const areaData = [
    { name: 'Pages', count: stats.pagesPublished || 0 },
    { name: 'Articles', count: stats.contentsPublished || 0 },
    { name: 'Menus', count: stats.menusTotal || 0 },
    { name: 'Events', count: stats.eventsTotal || 0 },
    { name: 'Media', count: stats.mediaTotal || 0 },
    { name: 'Inquiries', count: stats.inquiriesTotal || 0 },
  ];

  const breakdown = [
    { name: 'Pages', val: stats.pagesPublished || 0, color: '#1d6ef5', dot: 'bg-[#1d6ef5]' },
    { name: 'Articles', val: stats.contentsPublished || 0, color: '#10b981', dot: 'bg-emerald-500' },
    { name: 'Events', val: stats.eventsTotal || 0, color: '#facc15', dot: 'bg-[#facc15]' },
    { name: 'Media', val: stats.mediaTotal || 0, color: '#0a2558', dot: 'bg-[#0a2558]' },
  ];

  return (
    <AdminShell
      title="Dashboard"
      subtitle={`${schoolName} — School Management & Dynamic Website CMS`}
    >
      {errorMsg && <ErrorBanner message={errorMsg} onRetry={loadOverview} />}
      {loading ? (
        <div className="space-y-5">
          <div className="h-44 rounded-3xl bg-white border border-slate-200 animate-pulse" />
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-28 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <div key={idx} className="h-56 rounded-2xl bg-white border border-slate-200 animate-pulse" />
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {/* HERO WELCOME BANNER */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
            className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-7 lg:p-9 shadow-lg"
          >
            <div className="pointer-events-none absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10 blur-2xl" />
            <div className="pointer-events-none absolute right-24 bottom-0 w-44 h-44 rounded-full bg-[#facc15]/20 blur-2xl" />
            <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="max-w-2xl">
                <span className="dash-hero-item inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-bold text-[#facc15] mb-3">
                  <Sparkles className="w-3.5 h-3.5" /> Integrated School &amp; CMS Console
                </span>
                <h1 className="dash-hero-item text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight leading-tight">
                  Welcome to <span className="text-[#facc15]">{schoolName}</span> Management System
                </h1>
                <p className="dash-hero-item text-sm text-blue-100/90 mt-2 max-w-xl">
                  Manage your dynamic bilingual school website, academic events, admissions inquiries, and private student records in one unified workspace.
                </p>
                <div className="dash-hero-item mt-5 flex flex-wrap gap-3">
                  <Link
                    href="/admin/website/contents"
                    className="group inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#facc15] hover:bg-yellow-300 hover:-translate-y-0.5 text-[#0a2558] text-xs font-extrabold shadow-md transition-all"
                  >
                    Get Started <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                  </Link>
                  <Link
                    href="/"
                    target="_blank"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/25 text-xs font-bold transition"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View Public Site
                  </Link>
                </div>
              </div>
              <div className="dash-hero-item hidden lg:grid grid-cols-2 gap-2.5 w-full max-w-[330px] shrink-0">
                <Link
                  href="/admin/website/contents"
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 transition group"
                >
                  <div className="text-[11px] font-medium text-blue-100/90">Pending Review</div>
                  <div className="text-2xl font-extrabold text-[#facc15] mt-0.5">
                    <AdminCounter value={stats.contentsPending ?? 0} />
                  </div>
                  <div className="text-[10px] font-semibold text-white/80 group-hover:text-white mt-1">
                    Review queue →
                  </div>
                </Link>
                <Link
                  href="/admin/website/inquiries"
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 transition group"
                >
                  <div className="text-[11px] font-medium text-blue-100/90">New Inquiries</div>
                  <div className="text-2xl font-extrabold text-white mt-0.5">
                    <AdminCounter value={stats.newInquiries ?? 0} />
                  </div>
                  <div className="text-[10px] font-semibold text-white/80 group-hover:text-white mt-1">
                    Open inbox →
                  </div>
                </Link>
                <Link
                  href="/admin/website/pages"
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 transition group"
                >
                  <div className="text-[11px] font-medium text-blue-100/90">Draft Pages</div>
                  <div className="text-2xl font-extrabold text-white mt-0.5">
                    <AdminCounter value={(stats.pagesDraft ?? 0) + (stats.contentsDraft ?? 0)} />
                  </div>
                  <div className="text-[10px] font-semibold text-white/80 group-hover:text-white mt-1">
                    Manage drafts →
                  </div>
                </Link>
                <Link
                  href="/admin/website/events"
                  className="bg-white/10 hover:bg-white/15 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 transition group"
                >
                  <div className="text-[11px] font-medium text-blue-100/90">Upcoming Events</div>
                  <div className="text-2xl font-extrabold text-[#facc15] mt-0.5">
                    <AdminCounter value={upcomingEvents.length} />
                  </div>
                  <div className="text-[10px] font-semibold text-white/80 group-hover:text-white mt-1">
                    Event schedule →
                  </div>
                </Link>
              </div>
            </div>
          </motion.div>

          {/* TODAY'S LIVE OPERATIONS STRIP */}
          {opsToday && (
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Link
                href="/admin/school/face-attendance"
                className="rounded-2xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 p-4 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold text-emerald-700">Students Present Today</div>
                  <div className="text-2xl font-extrabold text-emerald-800 mt-0.5">{opsToday.stuPresent}</div>
                  <div className="text-[10px] font-medium text-emerald-700/80 mt-0.5">
                    {opsToday.stuLate} late • {opsToday.stuAbsent} absent
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-emerald-600 shrink-0" />
              </Link>
              <Link
                href="/admin/school/face-attendance?role=teacher"
                className="rounded-2xl border border-blue-200 bg-blue-50/70 hover:bg-blue-50 p-4 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold text-blue-700">Teachers Present Today</div>
                  <div className="text-2xl font-extrabold text-blue-900 mt-0.5">
                    {opsToday.tcPresent}
                    <span className="text-xs font-semibold text-blue-600/80"> / {opsToday.tcTotal}</span>
                  </div>
                  <div className="text-[10px] font-medium text-blue-700/80 mt-0.5">
                    {opsToday.tcLate} late arrival(s)
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
              </Link>
              <Link
                href="/admin/school/leaves"
                className="rounded-2xl border border-amber-200 bg-amber-50/70 hover:bg-amber-50 p-4 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold text-amber-800">Pending Leave Requests</div>
                  <div className="text-2xl font-extrabold text-amber-900 mt-0.5">{opsToday.pendingLeaves}</div>
                  <div className="text-[10px] font-medium text-amber-800/80 mt-0.5">
                    {opsToday.onLeaveToday} on leave today
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-amber-700 shrink-0" />
              </Link>
              <Link
                href="/admin/school/announcements"
                className="rounded-2xl border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-50 p-4 transition flex items-center justify-between gap-2"
              >
                <div>
                  <div className="text-[11px] font-semibold text-indigo-700">Broadcast Center</div>
                  <div className="text-sm font-extrabold text-indigo-900 mt-1">Send Notice →</div>
                  <div className="text-[10px] font-medium text-indigo-700/80 mt-0.5">
                    Parents, overdue & staff
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-indigo-600 shrink-0" />
              </Link>
            </div>
          )}

          {/* KPI CARDS WITH ANIMATED COUNTERS & HOVER LIFT (Balanced 4 or 5-col grid) */}
          <div className={`grid grid-cols-1 sm:grid-cols-2 gap-4 ${kpiCards.length === 5 ? 'xl:grid-cols-5' : 'lg:grid-cols-4'}`}>
            {kpiCards.map((card, i) => {
              const Icon = card.icon;
              return (
                <AdminCard key={card.label} delay={i * 75}>
                  <Link
                    href={card.href}
                    className="bg-white rounded-2xl border border-slate-200/80 p-5 hover:shadow-lg hover:border-[#1d6ef5]/50 transition-all flex items-center justify-between gap-3 h-full"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-sm ${card.iconBg}`}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[11px] font-semibold text-slate-500 leading-tight">{card.label}</div>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-2xl font-extrabold text-[#0a2558] leading-none">
                            <AdminCounter value={card.value} />
                          </span>
                          <span className="px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[10px] font-bold whitespace-nowrap">
                            {card.badge}
                          </span>
                        </div>
                      </div>
                    </div>
                    <MiniSparkline color={card.sparkColor} points={card.points} />
                  </Link>
                </AdminCard>
              );
            })}
          </div>

          {/* FINANCIAL OVERVIEW ROW (INCOME & EXPENSE) */}
          {hasPermission('school.finance.manage') && finance && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <AdminCard delay={100} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-[#1d6ef5]" />
                    <h2 className="text-sm font-extrabold text-[#0a2558]">Financial Summary</h2>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">{finance.month}</span>
                </div>
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-emerald-600 text-white flex items-center justify-center">
                        <TrendingUp className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-emerald-800">Total Income</span>
                    </div>
                    <span className="text-base font-extrabold text-emerald-700">{formatUsd(finance.totalIncome || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-rose-50/80 border border-rose-200/70 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center">
                        <TrendingDown className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-rose-800">Total Expense</span>
                    </div>
                    <span className="text-base font-extrabold text-rose-700">{formatUsd(finance.totalExpense || 0)}</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-blue-50/80 border border-blue-200/70 px-3.5 py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg bg-[#0a2558] text-white flex items-center justify-center">
                        <Wallet className="w-4 h-4" />
                      </span>
                      <span className="text-xs font-bold text-[#0a2558]">Net Balance</span>
                    </div>
                    <span className={`text-base font-extrabold ${(finance.netBalance || 0) >= 0 ? 'text-[#0a2558]' : 'text-rose-700'}`}>
                      {formatUsd(finance.netBalance || 0)}
                    </span>
                  </div>
                  {(finance.pendingCount || 0) > 0 && (
                    <div className="flex items-center justify-between rounded-lg bg-amber-50 border border-amber-200/70 px-3 py-1.5 text-[11px] font-semibold text-amber-800">
                      <span>{finance.pendingCount} Pending (excluded from totals)</span>
                      <span>{formatUsd((finance.pendingIncome || 0) + (finance.pendingExpense || 0))}</span>
                    </div>
                  )}
                </div>
                <Link
                  href="/admin/school/finance"
                  className="inline-flex items-center justify-center gap-1.5 w-full py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition"
                >
                  View Full Report <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </AdminCard>

              <AdminCard delay={150} hoverLift={false} className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-[#1d6ef5]" />
                    <h2 className="text-sm font-extrabold text-[#0a2558]">Income vs Expense &amp; Net Trend</h2>
                  </div>
                  <span className="text-[11px] font-semibold text-slate-400">Completed • Last 6 Months</span>
                </div>
                <div className="h-52 w-full">
                  {(finance.trend || []).length > 0 ? (
                    <ResponsiveContainer width="100%" height="100%">
                      <ComposedChart data={finance.trend} margin={{ top: 6, right: 10, left: 0, bottom: 0 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#475569' }} />
                        <YAxis tick={{ fontSize: 11, fill: '#475569' }} tickFormatter={formatAxisUsd} width={52} />
                        <ReferenceLine y={0} stroke="#94a3b8" strokeDasharray="2 2" />
                        <Tooltip content={<CashflowTooltip />} />
                        <Legend wrapperStyle={{ fontSize: 11 }} />
                        <Bar dataKey="income" name="Income (USD)" fill="#10b981" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        <Bar dataKey="expense" name="Expense (USD)" fill="#f43f5e" radius={[6, 6, 0, 0]} maxBarSize={36} />
                        <Line
                          type="monotone"
                          dataKey="net"
                          name="Net Balance (USD)"
                          stroke="#0a2558"
                          strokeWidth={2.5}
                          dot={{ r: 3, fill: '#0a2558' }}
                          activeDot={{ r: 5 }}
                        />
                      </ComposedChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-full flex items-center justify-center text-xs text-slate-400">
                      No transaction history yet.
                    </div>
                  )}
                </div>
              </AdminCard>
            </div>
          )}

          {/* BILLING & PAYROLL ALERTS STRIP */}
          {(hasPermission('school.invoices.manage') || hasPermission('school.payroll.manage')) && (invoiceSummary || draftPayrollCount > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {hasPermission('school.invoices.manage') && (
                <>
                  <Link
                    href="/admin/school/invoices"
                    className="bg-white rounded-2xl border border-amber-200/80 hover:border-amber-400 p-4 flex items-center justify-between transition shadow-xs"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-amber-700 uppercase">Outstanding Tuition</div>
                      <div className="text-xl font-black text-slate-900 mt-0.5">{formatUsd(invoiceSummary?.totalOutstanding || 0)}</div>
                    </div>
                    <span className="text-xs font-bold text-amber-700">View Invoices →</span>
                  </Link>
                  <Link
                    href="/admin/school/invoices"
                    className="bg-white rounded-2xl border border-rose-200/80 hover:border-rose-400 p-4 flex items-center justify-between transition shadow-xs"
                  >
                    <div>
                      <div className="text-[11px] font-bold text-rose-700 uppercase">Overdue Invoices</div>
                      <div className="text-xl font-black text-rose-700 mt-0.5">{invoiceSummary?.overdueCount || 0}</div>
                    </div>
                    <span className="text-xs font-bold text-rose-700">Follow Up →</span>
                  </Link>
                </>
              )}
              {hasPermission('school.payroll.manage') && (
                <Link
                  href="/admin/school/payroll"
                  className="bg-white rounded-2xl border border-blue-200/80 hover:border-[#1d6ef5] p-4 flex items-center justify-between transition shadow-xs"
                >
                  <div>
                    <div className="text-[11px] font-bold text-[#0a2558] uppercase">Unpaid Payroll Slips</div>
                    <div className="text-xl font-black text-[#0a2558] mt-0.5">{draftPayrollCount}</div>
                  </div>
                  <span className="text-xs font-bold text-[#1d6ef5]">Open Payroll →</span>
                </Link>
              )}
            </div>
          )}

          {/* MIDDLE ROW: RECHARTS AREA CHART + RECENT ACTIVITIES + UPCOMING EVENTS */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <AdminCard delay={120} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-col justify-between">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-[#1d6ef5]" />
                  <h2 className="text-sm font-extrabold text-[#0a2558]">CMS &amp; Academic Overview</h2>
                </div>
                <span className="text-[11px] font-semibold text-slate-400">Live Metrics</span>
              </div>
              <div className="h-44 w-full">
                <OverviewAreaChart data={areaData} />
              </div>
            </AdminCard>

            <AdminCard delay={180} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <Zap className="w-4 h-4 text-[#facc15]" />
                  <h2 className="text-sm font-extrabold text-[#0a2558]">Recent Activities</h2>
                </div>
                {hasPermission('rbac.manage') && (
                  <Link href="/admin/rbac" className="text-xs font-bold text-[#1d6ef5] hover:underline">
                    View All →
                  </Link>
                )}
              </div>
              {recentLogs.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No recent activity logged yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentLogs.slice(0, 4).map((log, idx) => (
                    <motion.div
                      key={log._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.06 }}
                      className="flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center shrink-0">
                          <Activity className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-800 truncate">
                            {formatAuditAction(log.action, log.resource)}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{log.userEmail || 'System'}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400 shrink-0">
                        {formatTime(log.createdAt)}
                      </span>
                    </motion.div>
                  ))}
                </div>
              )}
            </AdminCard>

            <AdminCard delay={240} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CalendarDays className="w-4 h-4 text-[#1d6ef5]" />
                  <h2 className="text-sm font-extrabold text-[#0a2558]">Upcoming Events</h2>
                </div>
                <Link href="/admin/website/events" className="text-xs font-bold text-[#1d6ef5] hover:underline">
                  View All →
                </Link>
              </div>
              {upcomingEvents.length === 0 ? (
                <p className="text-xs text-slate-500 py-8 text-center">No upcoming events scheduled.</p>
              ) : (
                <div className="space-y-3">
                  {upcomingEvents.map((ev, idx) => (
                    <motion.div
                      key={ev._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.25, delay: idx * 0.07 }}
                    >
                      <Link
                        href="/admin/website/events"
                        className="flex items-center justify-between gap-3 p-2.5 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-slate-50/70 transition"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#0a2558] flex flex-col items-center justify-center shrink-0">
                            <span className="text-[10px] font-bold uppercase text-[#1d6ef5]">
                              {new Date(ev.startDate).toLocaleString('en', { month: 'short' })}
                            </span>
                            <span className="text-sm font-extrabold leading-none">
                              {new Date(ev.startDate).getDate()}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 truncate">{ev.title?.en}</div>
                            <div className="text-[11px] text-slate-500 truncate">{ev.location?.en || 'Campus'}</div>
                          </div>
                        </div>
                        <span className="px-2 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[10px] font-bold shrink-0">
                          Upcoming
                        </span>
                      </Link>
                    </motion.div>
                  ))}
                </div>
              )}
            </AdminCard>
          </div>

          {/* BOTTOM ROW: QUICK ACTIONS + BRIGHTER FUTURE BANNER + RECHARTS DONUT */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <AdminCard delay={280} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-4">
                <Zap className="w-4 h-4 text-[#1d6ef5]" />
                <h2 className="text-sm font-extrabold text-[#0a2558]">Quick Actions</h2>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5">
                {quickActions.map((qa) => {
                  const Icon = qa.icon;
                  return (
                    <motion.div key={qa.label} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                      <Link
                        href={qa.href}
                        className={`flex flex-col items-center justify-center gap-1.5 p-3.5 rounded-2xl border text-center transition ${qa.tileBg}`}
                      >
                        <Icon className="w-5 h-5" />
                        <span className="text-[11px] font-bold">{qa.label}</span>
                      </Link>
                    </motion.div>
                  );
                })}
              </div>
            </AdminCard>

            <AdminCard delay={320} className="lg:col-span-4 rounded-2xl bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-6 flex flex-col justify-between shadow-md">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-[#facc15]">
                  {schoolName} CMS
                </div>
                <h3 className="text-xl font-extrabold mt-1 leading-snug">
                  Building a Brighter Future Together
                </h3>
                <p className="text-xs text-blue-100/90 mt-1.5">
                  Quality Education • Strong Values • Global Opportunities
                </p>
              </div>
              <div className="mt-5">
                <Link
                  href="/admin/website/homepage"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#facc15] hover:bg-yellow-300 text-[#0a2558] text-xs font-extrabold transition"
                >
                  Homepage Builder <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </AdminCard>

            <AdminCard delay={360} hoverLift={false} className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-4 h-4 text-[#facc15]" />
                <h2 className="text-sm font-extrabold text-[#0a2558]">Content Statistics</h2>
              </div>
              <div className="flex items-center gap-4">
                <div className="w-28 h-28 shrink-0">
                  <OverviewDonutChart data={breakdown} />
                </div>
                <div className="flex-1 space-y-2 text-xs">
                  {breakdown.map((b) => (
                    <div key={b.name} className="flex items-center justify-between">
                      <span className="flex items-center gap-2 text-slate-600">
                        <span className={`w-2.5 h-2.5 rounded-full ${b.dot}`} />
                        {b.name}
                      </span>
                      <span className="font-extrabold text-[#0a2558]">
                        <AdminCounter value={b.val} />
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </AdminCard>
          </div>

          {/* System & Quick Portals Strip */}
          <AdminCard delay={400} hoverLift={false} className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                API &amp; MongoDB Online
              </span>
              <Link
                href="/admin/themes"
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition"
              >
                <span className="w-3 h-3 rounded-full border border-white shadow-xs" style={{ backgroundColor: activeTheme?.primaryColor || '#2563EB' }} />
                <Palette className="w-3.5 h-3.5 text-slate-500" />
                Theme: {activeTheme?.name || 'Default Blue'} ({activeTheme?.mode === 'dark' ? 'Dark' : 'Light'})
              </Link>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {hasPermission('rbac.manage') && (
                <Link
                  href="/admin/audit-logs"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#1d6ef5]" /> Security Audit Logs
                </Link>
              )}
              <Link
                href="/tuition-calculator"
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
              >
                <Calculator className="w-3.5 h-3.5 text-[#1d6ef5]" /> Tuition Calculator ↗
              </Link>
              <Link
                href="/apply"
                target="_blank"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-bold text-slate-700 transition"
              >
                <GraduationCap className="w-3.5 h-3.5 text-[#1d6ef5]" /> Enrollment Portal ↗
              </Link>
            </div>
          </AdminCard>
        </div>
      )}
    </AdminShell>
  );
}
