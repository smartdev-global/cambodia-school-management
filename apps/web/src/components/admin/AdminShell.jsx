'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { AdminPageTransition } from './AdminMotion';
import dynamic from 'next/dynamic';

const ImageUploadField = dynamic(
  () => import('./ImageUploadField').then((m) => m.ImageUploadField),
  { ssr: false }
);
import {
  LayoutDashboard,
  Menu as MenuIcon,
  FileText,
  FolderTree,
  Newspaper,
  LayoutTemplate,
  Image as ImageIcon,
  CalendarDays,
  Images,
  FolderOpen,
  FileSpreadsheet,
  Inbox,
  SearchCheck,
  Settings,
  Users,
  GraduationCap,
  ShieldCheck,
  LogOut,
  ExternalLink,
  Globe,
  X,
  ChevronDown,
  Layers,
  PenTool,
  Sliders,
  School,
  UserCog,
  KeyRound,
  ClipboardList,
  Search,
  PanelLeftClose,
  PanelLeftOpen,
  Megaphone,
  Palette,
  Briefcase,
  BookOpen,
  ClipboardCheck,
  Award,
  Building2,
  Tag,
  Check,
  FileBadge,
  FileCheck2,
  Wallet,
  CalendarClock,
  IdCard,
  Receipt,
  Award as GradeIcon,
  Banknote,
  ArrowRightLeft,
  Bell,
  ScanFace,
  CalendarOff,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useToast } from '@/context/ToastContext';
import { useAdminTheme } from '@/context/AdminThemeContext';
import { useAdminLayout } from '@/context/AdminLayoutContext';
import { LanguageSwitcher } from '@/components/LanguageSwitcher';
import { adminFetch, resolveMediaUrl } from '@/lib/api';
import { isValidEmail } from '@/lib/validators';

const SIDEBAR_MENUS = [
  {
    id: 'overview',
    label: 'Dashboard',
    labelKm: 'ទិដ្ឋភាពទូទៅ',
    href: '/admin/website',
    icon: LayoutDashboard,
    perm: 'website.view',
  },
  {
    id: 'academics',
    label: 'Students & Academics',
    labelKm: 'សិស្ស និងការសិក្សា',
    icon: GraduationCap,
    children: [
      { label: 'Admissions & Inquiries', labelKm: 'ពាក្យស្នើសុំ និងសំណើ', href: '/admin/website/inquiries', icon: Inbox, perm: 'website.inquiries.manage', badgeKey: 'newInquiries' },
      { label: 'Students', labelKm: 'សិស្សានុសិស្ស', href: '/admin/school/students', icon: Users, perm: 'school.students.manage' },
      { label: 'Student Cards', labelKm: 'កាតសិស្ស', href: '/admin/school/student-cards', icon: IdCard, perm: 'school.students.manage' },
      { label: 'Shift Transfers', labelKm: 'ផ្ទេរវេនសិក្សា', href: '/admin/school/shift-transfers', icon: ArrowRightLeft, perm: 'school.students.manage', badgeKey: 'pendingShiftTransfers' },
      { label: 'Grades & Report Cards', labelKm: 'ពិន្ទុ និងប័ណ្ណរបាយការណ៍', href: '/admin/school/grades', icon: ClipboardList, perm: 'school.grades.manage' },
      { label: 'Class Timetable', labelKm: 'កាលវិភាគសិក្សា', href: '/admin/school/timetable', icon: CalendarClock, perm: 'school.timetable.manage' },
      { label: 'Academics Setup', labelKm: 'ការកំណត់សិក្សា', href: '/admin/school/academics', icon: BookOpen, perm: 'school.academics.manage' },
    ],
  },
  {
    id: 'attendance',
    label: 'Attendance & Notices',
    labelKm: 'វត្តមាន និងជូនដំណឹង',
    icon: ClipboardCheck,
    children: [
      { label: 'Student Attendance', labelKm: 'វត្តមានសិស្ស', href: '/admin/school/attendance', icon: ClipboardCheck, perm: 'school.attendance.manage' },
      { label: 'AI Face Attendance', labelKm: 'វត្តមានស្កេនមុខ AI', href: '/admin/school/face-attendance', icon: ScanFace, perm: 'school.attendance.manage' },
      { label: 'Leave Requests', labelKm: 'សំណើសុំច្បាប់ឈប់', href: '/admin/school/leaves', icon: CalendarOff, perm: 'school.attendance.manage', badgeKey: 'pendingLeaves' },
      { label: 'Announcements', labelKm: 'សេចក្តីជូនដំណឹង', href: '/admin/school/announcements', icon: Megaphone, perm: 'school.attendance.manage' },
    ],
  },
  {
    id: 'certificates',
    label: 'Certificates',
    labelKm: 'វិញ្ញាបនបត្រ',
    icon: Award,
    children: [
      { label: 'Certificates', labelKm: 'ចេញវិញ្ញាបនបត្រ', href: '/admin/school/certificates', icon: Award, perm: 'school.certificates.manage' },
      { label: 'Certificate Templates', labelKm: 'គំរូវិញ្ញាបនបត្រ', href: '/admin/school/certificate-templates', icon: FileBadge, perm: 'school.certificates.manage' },
    ],
  },
  {
    id: 'hr',
    label: 'HR & Teachers',
    labelKm: 'គ្រូបង្រៀន និងបុគ្គលិក',
    icon: Briefcase,
    children: [
      { label: 'Teachers & Staff', labelKm: 'គ្រូបង្រៀន និងបុគ្គលិក', href: '/admin/school/teachers', icon: Users, perm: 'school.teachers.manage' },
      { label: 'Teacher Attendance', labelKm: 'វត្តមានគ្រូបង្រៀន', href: '/admin/school/teacher-attendance', icon: ClipboardCheck, perm: 'school.attendance.manage' },
      { label: 'Payroll & Payslips', labelKm: 'បើកប្រាក់បៀវត្ស', href: '/admin/school/payroll', icon: Banknote, perm: 'school.payroll.manage' },
      { label: 'Work Confirmation', labelKm: 'លិខិតបញ្ជាក់ការងារ', href: '/admin/school/work-confirmations', icon: FileCheck2, perm: 'school.work_confirmations.manage' },
      { label: 'Careers & Hiring', labelKm: 'ជ្រើសរើសបុគ្គលិក', href: '/admin/school/careers', icon: Briefcase, perm: 'school.careers.manage', badgeKey: 'newCareerApplications' },
    ],
  },
  {
    id: 'operations',
    label: 'Finance & Branches',
    labelKm: 'ហិរញ្ញវត្ថុ និងសាខា',
    icon: Wallet,
    children: [
      { label: 'Tuition Invoices', labelKm: 'វិក្កយបត្រសិក្សា', href: '/admin/school/invoices', icon: Receipt, perm: 'school.invoices.manage' },
      { label: 'Income & Expense', labelKm: 'ចំណូល និងចំណាយ', href: '/admin/school/finance', icon: Wallet, perm: 'school.finance.manage' },
      { label: 'Promotions & Discounts', labelKm: 'ប្រូម៉ូសិន និងបញ្ចុះតម្លៃ', href: '/admin/school/promotions', icon: Tag, perm: 'school.promotions.manage' },
      { label: 'School Branches', labelKm: 'សាខាសាលា', href: '/admin/school/branches', icon: Building2, perm: 'school.branches.manage' },
    ],
  },
  {
    id: 'website',
    label: 'Website Builder',
    labelKm: 'រចនាគេហទំព័រ',
    icon: Layers,
    children: [
      { label: 'Homepage Builder', labelKm: 'រចនាទំព័រដើម', href: '/admin/website/homepage', icon: LayoutTemplate, perm: 'website.view' },
      { label: 'Pages', labelKm: 'ទំព័រ', href: '/admin/website/pages', icon: FileText, perm: 'website.page.view' },
      { label: 'Navigation Menus', labelKm: 'ម៉ឺនុយគេហទំព័រ', href: '/admin/website/menus', icon: MenuIcon, perm: 'website.menu.view' },
      { label: 'Banners', labelKm: 'បដាផ្សាយ', href: '/admin/website/banners', icon: ImageIcon, perm: 'website.view' },
      { label: 'Ads Pop-ups', labelKm: 'ផ្ទាំងផ្សាយ Pop-up', href: '/admin/website/popups', icon: Megaphone, perm: 'website.view' },
    ],
  },
  {
    id: 'content',
    label: 'Content & Media',
    labelKm: 'មាតិកា និងឯកសារ',
    icon: PenTool,
    children: [
      { label: 'Articles & News', labelKm: 'អត្ថបទ និងព័ត៌មាន', href: '/admin/website/contents', icon: Newspaper, perm: 'website.view' },
      { label: 'Categories', labelKm: 'ប្រភេទមាតិកា', href: '/admin/website/categories', icon: FolderTree, perm: 'website.view' },
      { label: 'Events', labelKm: 'ព្រឹត្តិការណ៍', href: '/admin/website/events', icon: CalendarDays, perm: 'website.view' },
      { label: 'Galleries', labelKm: 'កម្រងរូបភាព និងវីដេអូ', href: '/admin/website/galleries', icon: Images, perm: 'website.view' },
      { label: 'Media Library', labelKm: 'បណ្ណាល័យឯកសារ', href: '/admin/website/media', icon: FolderOpen, perm: 'website.view' },
      { label: 'Documents', labelKm: 'ឯកសារទាញយក', href: '/admin/website/documents', icon: FileSpreadsheet, perm: 'website.view' },
    ],
  },
  {
    id: 'system',
    label: 'System & Settings',
    labelKm: 'ប្រព័ន្ធ និងការកំណត់',
    icon: Sliders,
    children: [
      { label: 'Website Settings', labelKm: 'ការកំណត់គេហទំព័រ', href: '/admin/website/settings', icon: Settings, perm: 'website.settings.manage' },
      { label: 'SEO Management', labelKm: 'ការកំណត់ SEO', href: '/admin/website/seo', icon: SearchCheck, perm: 'website.seo.manage' },
      { label: 'Dynamic Forms', labelKm: 'ទម្រង់បែបបទ', href: '/admin/website/forms', icon: ClipboardList, perm: 'website.inquiries.manage' },
      { label: 'Admin Themes', labelKm: 'ផ្ទាំងពណ៌ Admin', href: '/admin/themes', icon: Palette, perm: 'website.settings.manage' },
      { label: 'Roles & Permissions', labelKm: 'តួនាទី និងសិទ្ធិ', href: '/admin/rbac', icon: ShieldCheck, perm: 'rbac.manage' },
      { label: 'Audit Logs', labelKm: 'កំណត់ត្រាសុវត្ថិភាព', href: '/admin/audit-logs', icon: KeyRound, perm: 'rbac.manage' },
    ],
  },
];

function findActiveParentId(pathname) {
  const activeParent = SIDEBAR_MENUS.find((m) =>
    m.children?.some((c) => pathname === c.href || pathname?.startsWith(`${c.href}/`))
  );
  return activeParent ? activeParent.id : null;
}

export function AdminShell({ title, subtitle, actions, requiredPermission, children }) {
  const { user, loading, logout, refreshUser, hasPermission } = useAuth();
  const { lang, toggleLang } = useLanguage();
  const { toast } = useToast();
  const { activeTheme } = useAdminTheme();
  const {
    sidebarCollapsed,
    toggleSidebarCollapsed,
    branches,
    newInquiriesCount,
    recentInquiries,
    newCareersCount,
    pendingLeavesCount,
    pendingShiftTransfersCount,
    schoolSettings,
  } = useAdminLayout();
  const badgeCounts = {
    newInquiries: newInquiriesCount,
    newCareerApplications: newCareersCount,
    pendingLeaves: pendingLeavesCount,
    pendingShiftTransfers: pendingShiftTransfersCount,
  };
  const pathname = usePathname();
  const router = useRouter();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState(() => findActiveParentId(pathname));
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: '', email: '', avatarUrl: '' });
  const [profileErr, setProfileErr] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErr, setPasswordErr] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [quickQuery, setQuickQuery] = useState('');
  const [quickOpen, setQuickOpen] = useState(false);
  const [branchMenuOpen, setBranchMenuOpen] = useState(false);
  const [selectedBranchId, setSelectedBranchId] = useState(() => {
    if (typeof window !== 'undefined') return localStorage.getItem('admin_branch_id') || '';
    return '';
  });

  const handleBranchSwitch = (branchId) => {
    setSelectedBranchId(branchId);
    if (typeof window !== 'undefined') {
      if (branchId) localStorage.setItem('admin_branch_id', branchId);
      else localStorage.removeItem('admin_branch_id');
      window.dispatchEvent(new CustomEvent('admin-branch-change', { detail: branchId }));
    }
  };

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setQuickOpen(true);
        document.getElementById('admin-quick-search')?.focus();
      } else if (e.key === 'Escape') {
        setQuickOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const routePerm = (() => {
    if (requiredPermission) return requiredPermission;
    for (const m of SIDEBAR_MENUS) {
      if (m.href === pathname) return m.perm;
      const child = m.children?.find((c) => c.href === pathname);
      if (child) return child.perm;
    }
    return null;
  })();

  useEffect(() => {
    if (!loading && !user) {
      router.replace('/admin/login');
    }
  }, [loading, user, router]);

  // Auto-expand only the parent menu that contains the current route
  useEffect(() => {
    setOpenMenuId(findActiveParentId(pathname));
  }, [pathname]);

  const toggleMenu = (id) => {
    setOpenMenuId((prev) => (prev === id ? null : id));
  };

  if (loading || !user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#140d36] via-[#1e1348] to-[#311e8a] flex flex-col items-center justify-center p-6">
        <motion.div
          initial={{ scale: 0.9, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center gap-3 text-center"
        >
          <img
            src="/images/school-logo.jpg"
            alt="RoboTech Academy Siem Reap"
            className="w-16 h-16 rounded-2xl object-cover border-2 border-[#e6f26e] shadow-2xl"
          />
          <div className="text-sm font-bold text-white tracking-wide">
            RoboTech Academy Siem Reap
          </div>
          <div className="w-32 h-1 rounded-full bg-white/15 overflow-hidden">
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: '100%' }}
              transition={{ repeat: Infinity, duration: 1.1, ease: 'easeInOut' }}
              className="h-full w-full rounded-full bg-gradient-to-r from-[#6d4aff] via-[#17b5c8] to-[#e6f26e]"
            />
          </div>
          <div className="text-[11px] font-medium text-slate-300 tracking-wide">
            Loading Admin RoboTech Academy...
          </div>
        </motion.div>
      </div>
    );
  }

  const adminThemeStyle = {
    '--admin-primary': activeTheme?.primaryColor || '#2563EB',
    '--admin-accent': activeTheme?.accentColor || '#3B82F6',
    '--admin-radius': activeTheme?.cornerRadius || '8px',
    '--admin-border-opacity': String((activeTheme?.borderOpacity ?? 100) / 100),
    '--admin-font':
      activeTheme?.fontFamily === 'Inter'
        ? '"Inter", sans-serif'
        : activeTheme?.fontFamily === 'System UI'
          ? 'system-ui, sans-serif'
          : activeTheme?.fontFamily === 'Noto Sans Khmer'
            ? '"Noto Sans Khmer", sans-serif'
            : '"Plus Jakarta Sans", sans-serif',
  };

  return (
    <div
      style={adminThemeStyle}
      className={`admin-theme-root ${activeTheme?.mode === 'dark' ? 'admin-theme-dark' : ''} min-h-screen bg-slate-50 flex`}
    >
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 z-40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        style={{
          background:
            activeTheme?.mode === 'dark'
              ? 'linear-gradient(180deg, #090e1a 0%, #050811 100%)'
              : 'linear-gradient(180deg, color-mix(in srgb, var(--admin-primary, #2563eb) 36%, #06183b) 0%, #06183b 100%)',
        }}
        className={`fixed lg:sticky lg:top-0 lg:h-screen lg:shrink-0 inset-y-0 left-0 z-50 ${
          sidebarCollapsed ? 'lg:w-20 w-68' : 'w-68'
        } text-slate-200 flex flex-col transition-all duration-200 border-r border-white/10 shadow-xl ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Brand Header */}
        <div className={`h-16 px-4 flex items-center ${sidebarCollapsed ? 'lg:justify-center' : 'justify-between'} border-b border-white/10 shrink-0 relative`}>
          <Link href="/admin/website" className="flex items-center gap-3 min-w-0">
            <img
              src={resolveMediaUrl(schoolSettings?.logoUrl) || '/images/school-logo.jpg'}
              alt={schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap'}
              className="w-9 h-9 rounded-xl object-cover border-2 border-[#facc15]/75 shadow-sm shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-white leading-tight tracking-tight truncate">
                  {schoolSettings?.schoolName?.en || 'RoboTech Academy'}
                </div>
                <div className="text-[11px] text-[#facc15] font-medium truncate">School Management</div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            className={`hidden lg:inline-flex items-center justify-center transition cursor-pointer ${
              sidebarCollapsed
                ? 'absolute -right-3 top-5 w-6 h-6 rounded-full bg-white text-[#0a2558] border border-slate-200 shadow-md hover:bg-[#facc15]'
                : 'p-1.5 rounded-lg text-slate-300 hover:bg-white/10 hover:text-white'
            }`}
            title={sidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
          >
            {sidebarCollapsed ? <PanelLeftOpen className="w-3.5 h-3.5" /> : <PanelLeftClose className="w-4 h-4" />}
          </button>
          <button onClick={() => setSidebarOpen(false)} className="lg:hidden text-slate-300">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Collapsible Main & Sub Navigation */}
        <nav className={`flex-1 ${sidebarCollapsed ? 'overflow-y-auto lg:overflow-visible' : 'overflow-y-auto'} px-3 py-4 space-y-1.5`}>
          {SIDEBAR_MENUS.map((menu) => {
            const MainIcon = menu.icon;
            const menuLabel = lang === 'km' ? (menu.labelKm || menu.label) : menu.label;

            // Direct single link
            if (menu.href) {
              if (menu.perm && !hasPermission(menu.perm)) return null;
              const active = pathname === menu.href;
              return (
                <div key={menu.id} className="relative group/nav">
                  <Link
                    href={menu.href}
                    onClick={() => setSidebarOpen(false)}
                    style={active ? { backgroundColor: 'var(--admin-primary, #2563eb)' } : undefined}
                    className={`flex items-center ${sidebarCollapsed ? 'lg:justify-center' : ''} gap-3 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all ${
                      active
                        ? 'text-white shadow-md'
                        : 'text-slate-200/90 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <MainIcon className="w-4 h-4 shrink-0" />
                    {!sidebarCollapsed && <span className={`truncate ${lang === 'km' ? 'font-khmer' : ''}`}>{menuLabel}</span>}
                  </Link>
                  {sidebarCollapsed && (
                    <div className="hidden lg:group-hover/nav:block absolute left-full top-1/2 -translate-y-1/2 ml-3 px-3 py-1.5 rounded-xl bg-[#0a2558] text-white text-xs font-semibold whitespace-nowrap border border-white/15 shadow-xl z-50 pointer-events-none">
                      {menuLabel}
                    </div>
                  )}
                </div>
              );
            }

            // Dropdown parent menu with sub-items
            const visibleChildren = (menu.children || []).filter(
              (c) => !c.perm || hasPermission(c.perm)
            );
            if (visibleChildren.length === 0) return null;

            const isChildActive = visibleChildren.some(
              (c) => pathname === c.href || pathname?.startsWith(`${c.href}/`)
            );
            const isOpen = openMenuId === menu.id;
            const groupBadgeTotal = visibleChildren.reduce(
              (sum, sub) => sum + (sub.badgeKey ? Number(badgeCounts[sub.badgeKey] || 0) : 0),
              0
            );

            return (
              <div key={menu.id} className="relative group/nav space-y-1">
                <button
                  type="button"
                  onClick={() => {
                    if (sidebarCollapsed) toggleSidebarCollapsed();
                    toggleMenu(menu.id);
                  }}
                  className={`w-full flex items-center ${sidebarCollapsed ? 'lg:justify-center' : 'justify-between'} gap-2 px-3.5 py-2.5 rounded-xl text-[13px] font-semibold transition-all cursor-pointer ${
                    isChildActive
                      ? 'bg-white/12 text-white shadow-xs'
                      : 'text-slate-300 hover:bg-white/8 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <MainIcon className={`w-4 h-4 shrink-0 ${isChildActive ? 'text-[#facc15]' : ''}`} />
                    {!sidebarCollapsed && <span className={`truncate ${lang === 'km' ? 'font-khmer' : ''}`}>{menuLabel}</span>}
                  </span>
                  {!sidebarCollapsed && (
                    <span className="flex items-center gap-1.5 shrink-0">
                      {!isOpen && groupBadgeTotal > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-extrabold leading-none">
                          {groupBadgeTotal}
                        </span>
                      )}
                      <ChevronDown
                        className={`w-4 h-4 shrink-0 text-slate-400 transition-transform duration-200 ${
                          isOpen ? 'rotate-180 text-[#facc15]' : ''
                        }`}
                      />
                    </span>
                  )}
                </button>

                {sidebarCollapsed && (
                  <div className="hidden lg:group-hover/nav:block absolute left-full top-0 pl-2 z-50">
                    <div className="w-56 bg-[#0a2558] border border-white/15 rounded-2xl shadow-2xl p-2 space-y-0.5">
                      <div className={`px-3 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-[#facc15] border-b border-white/10 mb-1 ${lang === 'km' ? 'font-khmer' : ''}`}>
                        {menuLabel}
                      </div>
                      {visibleChildren.map((sub) => {
                        const SubIcon = sub.icon;
                        const active = pathname === sub.href;
                        const subLabel = lang === 'km' ? (sub.labelKm || sub.label) : sub.label;
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium transition ${
                              active
                                ? 'bg-[#1d6ef5] text-white font-semibold'
                                : 'text-slate-200 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <SubIcon className="w-3.5 h-3.5 shrink-0" />
                              <span className={`truncate ${lang === 'km' ? 'font-khmer' : ''}`}>{subLabel}</span>
                            </span>
                            {sub.badgeKey && badgeCounts[sub.badgeKey] > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-extrabold shrink-0">
                                {badgeCounts[sub.badgeKey]}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                )}

                <AnimatePresence initial={false}>
                  {isOpen && !sidebarCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden ml-4 pl-3 border-l border-slate-800 space-y-0.5 py-0.5"
                    >
                      {visibleChildren.map((sub) => {
                        const SubIcon = sub.icon;
                        const active = pathname === sub.href;
                        const subLabel = lang === 'km' ? (sub.labelKm || sub.label) : sub.label;
                        return (
                          <Link
                            key={sub.href}
                            href={sub.href}
                            onClick={() => setSidebarOpen(false)}
                            style={active ? { backgroundColor: 'var(--admin-primary, #2563eb)' } : undefined}
                            className={`group flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] font-medium transition-all ${
                              active
                                ? 'text-white font-semibold shadow-md'
                                : 'text-slate-300/80 hover:bg-white/10 hover:text-white'
                            }`}
                          >
                            <span className="flex items-center gap-2.5 min-w-0">
                              <SubIcon className="w-3.5 h-3.5 shrink-0 group-hover:scale-110 transition-transform" />
                              <span className={`truncate ${lang === 'km' ? 'font-khmer' : ''}`}>{subLabel}</span>
                            </span>
                            {sub.badgeKey && badgeCounts[sub.badgeKey] > 0 && (
                              <span className="px-1.5 py-0.5 rounded-full bg-[#facc15] text-[#0a2558] text-[10px] font-extrabold shrink-0">
                                {badgeCounts[sub.badgeKey]}
                              </span>
                            )}
                          </Link>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </nav>

        {/* Bottom Tagline + Sign Out */}
        {/* <div className="p-4 border-t border-white/10 bg-black/15 shrink-0 space-y-3">
          {!sidebarCollapsed && (
            <div className="text-center">
              <div className="text-xs font-bold text-[#facc15]">Better Education</div>
              <div className="text-[11px] text-slate-300/80">A Brighter Future</div>
            </div>
          )}
          <button
            onClick={() => {
              logout();
              router.push('/admin/login');
            }}
            title="Sign Out"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-xs font-semibold text-white transition cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5 shrink-0" />
            {!sidebarCollapsed && <span>{lang === 'km' ? 'ចាកចេញ' : 'Sign Out'}</span>}
          </button>
        </div> */}
      </aside>

      <div className="admin-main-surface flex-1 flex flex-col min-w-0 bg-[#f4f7fc]">
        <header className="h-16 bg-white border-b border-slate-200/90 shadow-[0_1px_4px_rgba(10,37,88,0.05)] px-4 lg:px-7 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0 flex-1 max-w-md">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 shrink-0"
            >
              <MenuIcon className="w-5 h-5" />
            </button>
            <div className="relative hidden sm:block w-full max-w-sm">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="admin-quick-search"
                type="text"
                value={quickQuery}
                onFocus={() => setQuickOpen(true)}
                onBlur={() => setTimeout(() => setQuickOpen(false), 160)}
                onChange={(e) => {
                  setQuickQuery(e.target.value);
                  setQuickOpen(true);
                }}
                placeholder="Quick jump..."
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    const q = quickQuery.trim().toLowerCase();
                    const first = SIDEBAR_MENUS.flatMap((g) => (g.children ? g.children : [g])).find((item) => {
                      if (item.perm && !hasPermission(item.perm)) return false;
                      if (!q) return true;
                      return item.label.toLowerCase().includes(q) || (item.labelKm || '').toLowerCase().includes(q);
                    });
                    if (first) {
                      e.preventDefault();
                      setQuickOpen(false);
                      setQuickQuery('');
                      router.push(first.href);
                    }
                  }
                }}
                className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-14 text-xs text-slate-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/30 focus:border-[#1d6ef5] transition"
              />
              <kbd className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-bold text-slate-400">
                Ctrl+K
              </kbd>
              {quickOpen && (() => {
                const q = quickQuery.trim().toLowerCase();
                const matches = SIDEBAR_MENUS.flatMap((g) =>
                  g.children
                    ? g.children.map((c) => ({ ...c, groupLabel: lang === 'km' ? (g.labelKm || g.label) : g.label }))
                    : [{ ...g, groupLabel: '' }]
                ).filter((item) => {
                  if (item.perm && !hasPermission(item.perm)) return false;
                  if (!q) return true;
                  return (
                    item.label.toLowerCase().includes(q) ||
                    (item.labelKm || '').toLowerCase().includes(q) ||
                    (item.groupLabel || '').toLowerCase().includes(q)
                  );
                });
                return (
                  <div className="absolute left-0 right-0 mt-1.5 bg-white rounded-xl border border-slate-200 shadow-xl py-1.5 max-h-72 overflow-y-auto z-50">
                    {matches.length === 0 ? (
                      <div className="px-3 py-4 text-center text-xs text-slate-400">No matching menu found</div>
                    ) : (
                      matches.map((item) => {
                        const ItemIcon = item.icon;
                        const itemLabel = lang === 'km' ? (item.labelKm || item.label) : item.label;
                        return (
                          <button
                            key={item.href}
                            type="button"
                            onMouseDown={() => {
                              setQuickOpen(false);
                              setQuickQuery('');
                              router.push(item.href);
                            }}
                            className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 hover:bg-blue-50 hover:text-[#1d6ef5] flex items-center justify-between gap-2 cursor-pointer"
                          >
                            <span className="flex items-center gap-2 min-w-0">
                              <ItemIcon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              <span className={`truncate ${lang === 'km' ? 'font-khmer' : ''}`}>{itemLabel}</span>
                            </span>
                            {item.groupLabel && (
                              <span className="text-[10px] text-slate-400 font-medium truncate shrink-0">
                                {item.groupLabel}
                              </span>
                            )}
                          </button>
                        );
                      })
                    )}
                  </div>
                );
              })()}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {branches.length > 0 && (() => {
              const activeBranch = branches.find((b) => b._id === selectedBranchId) || null;
              return (
                <div className="relative hidden md:block">
                  <button
                    type="button"
                    onClick={() => setBranchMenuOpen((v) => !v)}
                    className={`h-9 inline-flex items-center gap-2 rounded-xl border px-2.5 text-xs font-semibold transition cursor-pointer ${
                      branchMenuOpen
                        ? 'border-[#1d6ef5] bg-blue-50/60 text-[#0a2558] ring-2 ring-blue-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                    }`}
                  >
                    <span className="w-5 h-5 rounded-md bg-[#0a2558]/8 text-[#0a2558] flex items-center justify-center shrink-0">
                      <Building2 className="w-3.5 h-3.5" />
                    </span>
                    <span className="max-w-[140px] truncate">
                      {activeBranch ? (activeBranch.name?.en || activeBranch.code) : (lang === 'km' ? 'សាខាទាំងអស់' : 'All Branches')}
                    </span>
                    {activeBranch?.isMain && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-extrabold uppercase">
                        Main
                      </span>
                    )}
                    <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${branchMenuOpen ? 'rotate-180' : ''}`} />
                  </button>

                  {branchMenuOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setBranchMenuOpen(false)} />
                      <div className="absolute right-0 mt-2 w-64 rounded-2xl bg-white border border-slate-200 shadow-xl py-1.5 z-40">
                        <div className="px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                          {lang === 'km' ? 'ជ្រើសរើសសាខា' : 'Switch Campus / Branch'}
                        </div>
                        <button
                          type="button"
                          onClick={() => { handleBranchSwitch(''); setBranchMenuOpen(false); }}
                          className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs hover:bg-slate-50 transition cursor-pointer ${
                            !selectedBranchId ? 'bg-blue-50/70 text-[#0a2558] font-bold' : 'text-slate-700'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            <span className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center">
                              <Building2 className="w-3.5 h-3.5" />
                            </span>
                            <div>
                              <div>{lang === 'km' ? 'សាខាទាំងអស់' : 'All Branches'}</div>
                              <div className="text-[10px] font-normal text-slate-400">{branches.length} active campus(es)</div>
                            </div>
                          </div>
                          {!selectedBranchId && <Check className="w-4 h-4 text-[#1d6ef5]" />}
                        </button>
                        <div className="my-1 border-t border-slate-100" />
                        {branches.map((b) => {
                          const isSelected = b._id === selectedBranchId;
                          return (
                            <button
                              key={b._id}
                              type="button"
                              onClick={() => { handleBranchSwitch(b._id); setBranchMenuOpen(false); }}
                              className={`w-full px-3 py-2 flex items-center justify-between gap-2 text-left text-xs hover:bg-slate-50 transition cursor-pointer ${
                                isSelected ? 'bg-blue-50/70 text-[#0a2558] font-bold' : 'text-slate-700'
                              }`}
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-[10px] font-extrabold ${
                                  isSelected ? 'bg-[#0a2558] text-white' : 'bg-blue-50 text-[#0a2558]'
                                }`}>
                                  {(b.code || 'B').slice(0, 2)}
                                </span>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="truncate">{b.name?.en || b.code}</span>
                                    {b.isMain && (
                                      <span className="px-1 py-0.5 rounded bg-amber-100 text-amber-800 text-[9px] font-bold uppercase shrink-0">Main</span>
                                    )}
                                  </div>
                                  <div className="text-[10px] font-normal text-slate-400 truncate font-khmer">{b.name?.km || b.code}</div>
                                </div>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-[#1d6ef5] shrink-0" />}
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                </div>
              );
            })()}
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex h-9 items-center gap-1.5 px-3 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 transition"
            >
              Public Website <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </Link>
            <LanguageSwitcher variant="light" className="h-9" />
            {hasPermission('website.inquiries.manage') && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  title="New Student Registrations from Website"
                  className="relative h-9 w-9 rounded-xl bg-blue-50/80 hover:bg-blue-100 text-[#1d6ef5] inline-flex items-center justify-center transition cursor-pointer"
                >
                  <Bell className="w-[18px] h-[18px]" />
                  {newInquiriesCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                      {newInquiriesCount > 99 ? '99+' : newInquiriesCount}
                    </span>
                  )}
                </button>

                <AnimatePresence>
                  {notifOpen && (
                    <>
                      <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                      <motion.div
                        initial={{ opacity: 0, y: 8, scale: 0.96 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 8, scale: 0.96 }}
                        transition={{ duration: 0.16 }}
                        className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-50"
                      >
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
                          <span className="text-xs font-extrabold text-[#0a2558]">
                            Website Registrations
                          </span>
                          {newInquiriesCount > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-bold">
                              {newInquiriesCount} new
                            </span>
                          )}
                        </div>
                        <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                          {recentInquiries.length === 0 ? (
                            <div className="px-4 py-6 text-center text-xs text-slate-500">
                              No new student registrations right now.
                            </div>
                          ) : (
                            recentInquiries.map((inq) => (
                              <Link
                                key={inq._id}
                                href="/admin/website/inquiries"
                                onClick={() => setNotifOpen(false)}
                                className="block px-4 py-3 hover:bg-blue-50/50 transition"
                              >
                                <div className="flex items-start justify-between gap-2">
                                  <div className="min-w-0">
                                    <div className="text-xs font-bold text-slate-900 truncate">
                                      {inq.studentName || inq.fullName || inq.name || 'New Registration'}
                                    </div>
                                    <div className="text-[11px] text-slate-500 truncate mt-0.5">
                                      {inq.phone || inq.email || '—'}
                                      {inq.gradeApplying ? ` • ${inq.gradeApplying}` : ''}
                                    </div>
                                  </div>
                                  <span className="shrink-0 px-1.5 py-0.5 rounded bg-blue-50 text-[#1d6ef5] text-[9.5px] font-bold uppercase">
                                    {inq.type === 'enrollment' || inq.isEnrollment ? 'Student' : 'Inquiry'}
                                  </span>
                                </div>
                              </Link>
                            ))
                          )}
                        </div>
                        <Link
                          href="/admin/website/inquiries"
                          onClick={() => setNotifOpen(false)}
                          className="block px-4 py-2.5 text-center text-xs font-bold text-[#1d6ef5] bg-slate-50 border-t border-slate-100 hover:bg-blue-50 transition"
                        >
                          View All Registrations →
                        </Link>
                      </motion.div>
                    </>
                  )}
                </AnimatePresence>
              </div>
            )}
            <div className="relative hidden md:block">
              <button
                type="button"
                onClick={() => setProfileOpen((v) => !v)}
                className="flex items-center gap-2 rounded-xl px-2 py-1 hover:bg-slate-100 transition"
              >
                {user.avatarUrl ? (
                  <img
                    src={resolveMediaUrl(user.avatarUrl)}
                    alt={user.fullName}
                    className="w-8 h-8 rounded-full object-cover border border-slate-200 shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-[#facc15] flex items-center justify-center text-xs font-extrabold shrink-0">
                    {user.fullName?.charAt(0) || 'A'}
                  </div>
                )}
                <div className="leading-tight text-left">
                  <div className="text-xs font-bold text-slate-800 max-w-[110px] truncate">{user.fullName}</div>
                  <div className="text-[10px] text-slate-500">{user.role?.name}</div>
                </div>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform ${profileOpen ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {profileOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.18 }}
                    className="absolute right-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-slate-200 p-1.5 z-50"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setProfileForm({
                          fullName: user.fullName || '',
                          email: user.email || '',
                          avatarUrl: user.avatarUrl || '',
                        });
                        setProfileErr(false);
                        setProfileModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <UserCog className="w-3.5 h-3.5 text-[#1d6ef5]" /> Edit Profile
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                        setPasswordErr(false);
                        setPasswordModalOpen(true);
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <KeyRound className="w-3.5 h-3.5 text-[#1d6ef5]" /> Change Password
                    </button>
                    {hasPermission('website.settings.manage') && (
                      <Link
                        href="/admin/website/settings"
                        onClick={() => setProfileOpen(false)}
                        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Settings className="w-3.5 h-3.5 text-[#1d6ef5]" /> Website Settings
                      </Link>
                    )}
                    <div className="my-1 border-t border-slate-100" />
                    <button
                      type="button"
                      onClick={() => {
                        setProfileOpen(false);
                        logout();
                        router.push('/admin/login');
                      }}
                      className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50"
                    >
                      <LogOut className="w-3.5 h-3.5" /> Sign Out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-5 lg:p-6 w-full max-w-[1680px] mx-auto">
          <AdminPageTransition routeKey={pathname}>
            {routePerm && !hasPermission(routePerm) ? (
              <div className="bg-white rounded-2xl border border-rose-200 p-8 text-center max-w-lg mx-auto mt-10 shadow-sm">
                <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <h2 className="text-base font-bold text-slate-900">Access Denied</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Your role ({user.role?.name}) does not have permission (<code className="text-xs bg-slate-100 px-1.5 py-0.5 rounded">{routePerm}</code>) to view this module.
                </p>
                <Link
                  href="/admin/website"
                  className="inline-flex items-center gap-1.5 mt-5 px-4 py-2 rounded-xl bg-[#0a2558] text-white text-xs font-semibold hover:bg-[#154296]"
                >
                  Back to Overview
                </Link>
              </div>
            ) : (
              <div className="space-y-5">
                {(title || actions) && (
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200/80">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-400 mb-1">
                        <span>Admin</span>
                        <span>/</span>
                        <span
                          style={{ color: 'var(--admin-primary, #2563eb)' }}
                          className="font-bold truncate"
                        >
                          {title}
                        </span>
                      </div>
                      <h1 className="text-lg sm:text-xl font-extrabold text-[#0a2558] tracking-tight">
                        {title}
                      </h1>
                      {subtitle && (
                        <p className="text-xs text-slate-500 mt-0.5">{subtitle}</p>
                      )}
                    </div>
                    {actions && (
                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {actions}
                      </div>
                    )}
                  </div>
                )}
                {children}
              </div>
            )}
          </AdminPageTransition>
        </main>
      </div>

      {/* EDIT PROFILE MODAL */}
      <AnimatePresence>
        {profileModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={() => setProfileModalOpen(false)}
          >
            <motion.form
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                setProfileErr(true);
                if (!profileForm.fullName.trim() || !isValidEmail(profileForm.email)) {
                  toast.error('Please enter a valid name and email address');
                  return;
                }
                setSavingProfile(true);
                try {
                  await adminFetch('/auth/profile', {
                    method: 'PUT',
                    body: JSON.stringify(profileForm),
                  });
                  await refreshUser();
                  toast.success('Profile updated');
                  setProfileModalOpen(false);
                } catch (err) {
                  toast.error(err.message);
                } finally {
                  setSavingProfile(false);
                }
              }}
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0a2558]">Edit Profile</h3>
                <button type="button" onClick={() => setProfileModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <ImageUploadField
                label="Profile Photo (Optional)"
                folder="avatars"
                uploadEndpoint="/auth/avatar"
                value={profileForm.avatarUrl}
                onChange={(url) => setProfileForm({ ...profileForm, avatarUrl: url })}
              />
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={profileForm.fullName}
                  onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    profileErr && !profileForm.fullName.trim() ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Email Address <span className="text-rose-500">*</span>
                </label>
                <input
                  type="email"
                  required
                  value={profileForm.email}
                  onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    profileErr && !isValidEmail(profileForm.email) ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
                {profileErr && !isValidEmail(profileForm.email) && (
                  <p className="text-[11px] text-rose-600 mt-1">Please enter a valid email address</p>
                )}
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setProfileModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" disabled={savingProfile} className="px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-60 transition">
                  {savingProfile ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* CHANGE PASSWORD MODAL */}
      <AnimatePresence>
        {passwordModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4"
            onClick={() => setPasswordModalOpen(false)}
          >
            <motion.form
              noValidate
              onSubmit={async (e) => {
                e.preventDefault();
                setPasswordErr(true);
                if (
                  passwordForm.currentPassword.length < 6 ||
                  passwordForm.newPassword.length < 6 ||
                  passwordForm.newPassword !== passwordForm.confirmPassword
                ) {
                  toast.error(
                    passwordForm.newPassword !== passwordForm.confirmPassword
                      ? 'New passwords do not match'
                      : 'Please fill in all password fields (min 6 chars)'
                  );
                  return;
                }
                setSavingPassword(true);
                try {
                  await adminFetch('/auth/password', {
                    method: 'PUT',
                    body: JSON.stringify({
                      currentPassword: passwordForm.currentPassword,
                      newPassword: passwordForm.newPassword,
                    }),
                  });
                  toast.success('Password changed successfully');
                  setPasswordModalOpen(false);
                } catch (err) {
                  toast.error(err.message);
                } finally {
                  setSavingPassword(false);
                }
              }}
              initial={{ opacity: 0, scale: 0.94, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 10 }}
              transition={{ duration: 0.2 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-sm font-bold text-[#0a2558]">Change Password</h3>
                <button type="button" onClick={() => setPasswordModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Current Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    passwordErr && passwordForm.currentPassword.length < 6 ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  New Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.newPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    passwordErr && passwordForm.newPassword.length < 6 ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Confirm New Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type="password"
                  required
                  value={passwordForm.confirmPassword}
                  onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                  className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                    passwordErr && (passwordForm.confirmPassword.length < 6 || passwordForm.confirmPassword !== passwordForm.newPassword)
                      ? 'border-rose-500 focus:ring-rose-200'
                      : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setPasswordModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50">
                  Cancel
                </button>
                <button type="submit" disabled={savingPassword} className="px-4 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold disabled:opacity-60 transition">
                  {savingPassword ? 'Updating...' : 'Update Password'}
                </button>
              </div>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
