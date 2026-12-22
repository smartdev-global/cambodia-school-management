'use client';

import { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { adminFetch, getApiBase } from '@/lib/api';

const AdminLayoutContext = createContext({
  sidebarCollapsed: false,
  toggleSidebarCollapsed: () => {},
  branches: [],
  newInquiriesCount: 0,
  recentInquiries: [],
  newCareersCount: 0,
  pendingLeavesCount: 0,
  pendingShiftTransfersCount: 0,
  schoolSettings: null,
});

export function AdminLayoutProvider({ children }) {
  const { user, hasPermission } = useAuth();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('admin_sidebar_collapsed') === '1';
    }
    return false;
  });
  const [branches, setBranches] = useState([]);
  const [newInquiriesCount, setNewInquiriesCount] = useState(0);
  const [recentInquiries, setRecentInquiries] = useState([]);
  const [newCareersCount, setNewCareersCount] = useState(0);
  const [pendingLeavesCount, setPendingLeavesCount] = useState(0);
  const [pendingShiftTransfersCount, setPendingShiftTransfersCount] = useState(0);
  const [schoolSettings, setSchoolSettings] = useState(null);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsed((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        localStorage.setItem('admin_sidebar_collapsed', next ? '1' : '0');
      }
      return next;
    });
  }, []);

  useEffect(() => {
    fetch(`${getApiBase()}/public/settings`)
      .then((r) => (r.ok ? r.json() : null))
      .then((res) => {
        if (res?.data) setSchoolSettings(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) {
      setBranches([]);
      return;
    }
    if (
      hasPermission('school.branches.manage') ||
      hasPermission('school.academics.manage') ||
      hasPermission('school.students.manage') ||
      hasPermission('school.attendance.manage')
    ) {
      adminFetch('/admin/school/branches?isActive=true&limit=50')
        .then((res) => setBranches(res.data || []))
        .catch(() => {});
    }
  }, [user, hasPermission]);

  useEffect(() => {
    if (!user) {
      setNewInquiriesCount(0);
      setRecentInquiries([]);
      setNewCareersCount(0);
      setPendingLeavesCount(0);
      setPendingShiftTransfersCount(0);
      return;
    }
    const fetchNotifs = () => {
      if (hasPermission('website.inquiries.manage')) {
        adminFetch('/admin/website/inquiries?status=new&limit=8')
          .then((res) => {
            const list = res.data || [];
            const total = res.meta?.total ?? list.length;
            setNewInquiriesCount(total);
            setRecentInquiries(list);
          })
          .catch(() => {});
      }
      if (hasPermission('school.careers.manage')) {
        adminFetch('/admin/school/careers/overview')
          .then((res) => {
            setNewCareersCount(res.data?.newApplications || 0);
          })
          .catch(() => {});
      }
      if (hasPermission('school.attendance.manage')) {
        adminFetch('/admin/school/leaves?status=pending')
          .then((res) => {
            setPendingLeavesCount(res.data?.summary?.pending ?? (res.data?.items || []).length);
          })
          .catch(() => {});
      }
      if (hasPermission('school.students.manage')) {
        adminFetch('/admin/school/shift-transfers?status=pending&limit=1')
          .then((res) => {
            setPendingShiftTransfersCount(res.meta?.total ?? (res.data || []).length);
          })
          .catch(() => {});
      }
    };
    fetchNotifs();
    const timer = setInterval(fetchNotifs, 30000);
    return () => clearInterval(timer);
  }, [user, hasPermission]);

  const value = useMemo(
    () => ({
      sidebarCollapsed,
      toggleSidebarCollapsed,
      branches,
      newInquiriesCount,
      recentInquiries,
      newCareersCount,
      pendingLeavesCount,
      pendingShiftTransfersCount,
      schoolSettings,
    }),
    [
      sidebarCollapsed,
      toggleSidebarCollapsed,
      branches,
      newInquiriesCount,
      recentInquiries,
      newCareersCount,
      pendingLeavesCount,
      pendingShiftTransfersCount,
      schoolSettings,
    ]
  );

  return <AdminLayoutContext.Provider value={value}>{children}</AdminLayoutContext.Provider>;
}

export function useAdminLayout() {
  return useContext(AdminLayoutContext);
}
