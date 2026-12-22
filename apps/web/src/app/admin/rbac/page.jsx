'use client';

import { useEffect, useMemo, useState } from 'react';
import {
  Plus,
  Trash2,
  SquarePen,
  ShieldCheck,
  KeyRound,
  Users,
  Search,
  Save,
  Lock,
  CheckSquare,
  Square,
  Activity,
} from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal, StatusBadge, LoadingSkeleton, PaginationBar, EmptyState, ErrorBanner } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { isValidEmail } from '@/lib/validators';

const EMPTY_USER = { fullName: '', email: '', password: '', role: '', isActive: true };

const GROUP_LABELS = {
  website: 'Website & CMS',
  school: 'School Management',
  rbac: 'Roles & Security',
  audit: 'Audit & Logs',
};

function isSuperAdminRole(role) {
  if (!role) return false;
  const normalized = String(role.slug || role.name || '').toLowerCase().replace(/[\s_-]+/g, '');
  return normalized === 'superadmin';
}

function formatPermLabel(perm = '') {
  const parts = String(perm).split('.');
  const tail = parts.length > 1 ? parts.slice(1) : parts;
  return tail
    .join(' ')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export default function RbacManagementPage() {
  const { toast } = useToast();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [allPerms, setAllPerms] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [newRoleName, setNewRoleName] = useState('');
  const [permSearch, setPermSearch] = useState('');
  const [userSearch, setUserSearch] = useState('');
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userErrors, setUserErrors] = useState(false);
  const [savingPerms, setSavingPerms] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [activeTab, setActiveTab] = useState('roles');
  const [auditLogs, setAuditLogs] = useState([]);
  const [auditMeta, setAuditMeta] = useState(null);
  const [auditPage, setAuditPage] = useState(1);
  const [loadingAudit, setLoadingAudit] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const load = async () => {
    setErrorMsg('');
    try {
      const [rRes, uRes, pRes] = await Promise.all([
        adminFetch('/admin/rbac/roles?limit=50'),
        adminFetch('/admin/rbac/users?limit=50'),
        adminFetch('/admin/rbac/permissions'),
      ]);
      const loadedRoles = rRes.data || [];
      setRoles(loadedRoles);
      setUsers(uRes.data || []);
      setAllPerms(pRes.data || []);
      setSelectedRole((prev) => {
        if (prev) {
          const refreshed = loadedRoles.find((r) => r._id === prev._id);
          if (refreshed) return refreshed;
        }
        return loadedRoles[0] || null;
      });
      if (!userForm.role && loadedRoles.length) {
        setUserForm((prev) => ({ ...prev, role: loadedRoles[0]._id }));
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to load roles and staff accounts');
    }
  };

  useEffect(() => {
    load();
  }, []);

  const groupedPerms = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    const groups = {};
    allPerms.forEach((p) => {
      if (q && !p.toLowerCase().includes(q) && !formatPermLabel(p).toLowerCase().includes(q)) {
        return;
      }
      const key = p.split('.')[0] || 'general';
      if (!groups[key]) groups[key] = [];
      groups[key].push(p);
    });
    return Object.entries(groups);
  }, [allPerms, permSearch]);

  const filteredUsers = useMemo(() => {
    const q = userSearch.trim().toLowerCase();
    if (!q) return users;
    return users.filter((u) =>
      [u.fullName, u.email, u.role?.name]
        .filter(Boolean)
        .some((v) => v.toLowerCase().includes(q))
    );
  }, [users, userSearch]);

  const isSelectedSuperAdmin = isSuperAdminRole(selectedRole);

  const togglePerm = (perm) => {
    if (!selectedRole || isSelectedSuperAdmin) return;
    const has = selectedRole.permissions.includes(perm);
    const next = has
      ? selectedRole.permissions.filter((p) => p !== perm)
      : [...(selectedRole.permissions || []), perm];
    setSelectedRole({ ...selectedRole, permissions: next });
  };

  const toggleGroupPerms = (perms) => {
    if (!selectedRole || isSelectedSuperAdmin) return;
    const current = new Set(selectedRole.permissions || []);
    const allChecked = perms.every((p) => current.has(p));
    if (allChecked) {
      perms.forEach((p) => current.delete(p));
    } else {
      perms.forEach((p) => current.add(p));
    }
    setSelectedRole({ ...selectedRole, permissions: Array.from(current) });
  };

  const saveRolePerms = async () => {
    if (!selectedRole || isSelectedSuperAdmin) return;
    setSavingPerms(true);
    try {
      await adminFetch(`/admin/rbac/roles/${selectedRole._id}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: selectedRole.permissions }),
      });
      toast.success(`Permissions updated for ${selectedRole.name}`);
      load();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingPerms(false);
    }
  };

  const createRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) {
      toast.error('Please enter a role name');
      return;
    }
    try {
      const res = await adminFetch('/admin/rbac/roles', {
        method: 'POST',
        body: JSON.stringify({ name: newRoleName.trim(), permissions: ['website.view'] }),
      });
      toast.success('Custom role created');
      setNewRoleName('');
      if (res.data) setSelectedRole(res.data);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const saveUser = async (e) => {
    e.preventDefault();
    setUserErrors(true);
    if (!userForm.fullName.trim() || !isValidEmail(userForm.email) || (!editingUserId && !userForm.password.trim())) {
      toast.error(
        userForm.email.trim() && !isValidEmail(userForm.email)
          ? 'Please enter a valid staff email address'
          : 'Please fill in all required staff account fields'
      );
      return;
    }
    try {
      const payload = { ...userForm };
      if (editingUserId && !payload.password) delete payload.password;
      if (editingUserId) {
        await adminFetch(`/admin/rbac/users/${editingUserId}`, { method: 'PUT', body: JSON.stringify(payload) });
        toast.success('Staff account updated');
      } else {
        await adminFetch('/admin/rbac/users', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('Staff account created');
      }
      setEditingUserId(null);
      setUserErrors(false);
      setUserForm({ ...EMPTY_USER, role: roles[0]?._id || '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const loadAuditLogs = async (targetPage = auditPage) => {
    setLoadingAudit(true);
    try {
      const res = await adminFetch(`/admin/audit-logs?limit=20&page=${targetPage}`);
      setAuditLogs(res.data || []);
      setAuditMeta(res.meta || null);
    } catch (err) {
      toast.error(err.message || 'Failed to load audit logs');
    } finally {
      setLoadingAudit(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'audit') loadAuditLogs(auditPage);
  }, [activeTab, auditPage]);

  const activeUsersCount = users.filter((u) => u.isActive !== false).length;

  return (
    <AdminShell title="Roles, Permissions & Users" subtitle="Create custom roles, configure grouped permissions, and manage staff accounts">
      <ErrorBanner message={errorMsg} onRetry={load} />
      <div className="mb-5 flex gap-2 border-b border-slate-200 pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('roles')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'roles' ? 'bg-[#0a2558] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <ShieldCheck className="w-4 h-4" /> Roles &amp; Users
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('audit')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
            activeTab === 'audit' ? 'bg-[#0a2558] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
          }`}
        >
          <Activity className="w-4 h-4" /> Security &amp; CMS Audit Logs
        </button>
      </div>

      {activeTab === 'audit' ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold text-slate-900">Admin &amp; Security Audit Trail</h2>
            <button
              type="button"
              onClick={() => loadAuditLogs(auditPage)}
              className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50 cursor-pointer"
            >
              Refresh
            </button>
          </div>
          {loadingAudit ? (
            <LoadingSkeleton rows={6} />
          ) : auditLogs.length === 0 ? (
            <EmptyState title="No audit logs yet" message="Admin actions will be recorded here." />
          ) : (
            <div className="divide-y divide-slate-100">
              {auditLogs.map((log) => (
                <div key={log._id} className="virtual-row py-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-800">{log.userEmail || 'System'}</span>
                    <span className="px-2 py-0.5 rounded-md bg-blue-50 text-[#1d6ef5] font-mono font-bold text-[11px]">
                      {log.action}
                    </span>
                    <span className="text-slate-600">{log.resource}</span>
                    {log.resourceId && <span className="text-slate-400 font-mono text-[11px]">#{String(log.resourceId).slice(-6)}</span>}
                  </div>
                  <div className="text-slate-400">{new Date(log.createdAt).toLocaleString()}</div>
                </div>
              ))}
            </div>
          )}
          <PaginationBar meta={auditMeta} onPageChange={setAuditPage} />
        </div>
      ) : (
      <>
      {/* KPI SUMMARY STRIP */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Total Roles</div>
            <div className="text-xl font-extrabold text-slate-900">{roles.length}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#1d6ef5] flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Permission Keys</div>
            <div className="text-xl font-extrabold text-slate-900">{allPerms.length}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex items-center gap-3.5 shadow-sm">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Staff Accounts</div>
            <div className="text-xl font-extrabold text-slate-900">
              {users.length}{' '}
              <span className="text-xs font-semibold text-emerald-600">({activeUsersCount} active)</span>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: ROLES & STAFF FORM */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Roles</h2>
              <span className="text-[11px] text-slate-400">Select to edit</span>
            </div>

            <form onSubmit={createRole} className="flex gap-2">
              <input
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="New custom role..."
                className="flex-1 rounded-xl border border-slate-300 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-xs font-bold transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>

            <div className="space-y-2 pt-1">
              {roles.map((r) => {
                const isSelected = selectedRole?._id === r._id;
                return (
                  <div
                    key={r._id}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border text-sm transition ${
                      isSelected
                        ? 'bg-gradient-to-r from-[#0a2558] to-[#154296] text-white border-[#0a2558] shadow-sm'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedRole(r)}
                      className="text-left flex-1 cursor-pointer min-w-0"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-xs sm:text-sm truncate">{r.name}</span>
                        {r.isSystem && (
                          <span
                            className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isSelected ? 'bg-white/15 text-[#facc15]' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            <Lock className="w-2.5 h-2.5" /> System
                          </span>
                        )}
                      </div>
                      <div className={`text-[11px] mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                        {isSuperAdminRole(r) ? allPerms.length : (r.permissions?.length || 0)} permissions enabled
                      </div>
                    </button>
                    {!r.isSystem && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget({ type: 'role', item: r })}
                        className={`p-1.5 rounded-lg transition cursor-pointer ${
                          isSelected ? 'hover:bg-white/15 text-rose-200' : 'hover:bg-rose-50 text-rose-500'
                        }`}
                        title="Delete custom role"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <form noValidate onSubmit={saveUser} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3.5 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">
                {editingUserId ? 'Edit Staff Account' : 'Create Staff Account'}
              </h2>
              {editingUserId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingUserId(null);
                    setUserErrors(false);
                    setUserForm({ ...EMPTY_USER, role: roles[0]?._id || '' });
                  }}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Full Name <span className="text-rose-500">*</span>
              </label>
              <input
                required
                placeholder="e.g. Sokha Chan"
                value={userForm.fullName}
                onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  userErrors && !userForm.fullName.trim()
                    ? 'border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                }`}
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <input
                required
                type="email"
                placeholder="staff@school.edu.kh"
                value={userForm.email}
                onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  userErrors && !isValidEmail(userForm.email)
                    ? 'border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                }`}
              />
              {userErrors && !isValidEmail(userForm.email) && (
                <p className="text-[11px] text-rose-600 mt-1">Valid email address is required</p>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                Password {!editingUserId && <span className="text-rose-500">*</span>}
              </label>
              <input
                type="password"
                required={!editingUserId}
                placeholder={editingUserId ? 'New Password (optional)' : 'Minimum 6 characters'}
                value={userForm.password}
                onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                className={`w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${
                  userErrors && !editingUserId && !userForm.password.trim()
                    ? 'border-rose-500 focus:ring-rose-200'
                    : 'border-slate-300 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]'
                }`}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Assigned Role</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  {roles.map((r) => (
                    <option key={r._id} value={r._id}>{r.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">Account Status</label>
                <select
                  value={userForm.isActive ? 'active' : 'inactive'}
                  onChange={(e) => setUserForm({ ...userForm, isActive: e.target.value === 'active' })}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs bg-white"
                >
                  <option value="active">Active</option>
                  <option value="inactive">Disabled</option>
                </select>
              </div>
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0a2558] hover:bg-[#154296] text-white text-sm font-semibold transition cursor-pointer shadow-sm"
            >
              {editingUserId ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
              {editingUserId ? 'Save Staff Account' : 'Create Staff Account'}
            </button>
          </form>
        </div>

        {/* RIGHT COLUMN: PERMISSIONS MATRIX & STAFF LIST */}
        <div className="lg:col-span-8 space-y-6">
          {selectedRole && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-100">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-extrabold text-slate-900">{selectedRole.name} Permissions</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-blue-50 text-[#1d6ef5] text-[11px] font-bold">
                      {isSelectedSuperAdmin ? allPerms.length : (selectedRole.permissions?.length || 0)} / {allPerms.length}
                    </span>
                  </div>
                  {selectedRole.description && (
                    <p className="text-xs text-slate-500 mt-0.5">{selectedRole.description}</p>
                  )}
                </div>

                {isSelectedSuperAdmin ? (
                  <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-bold">
                    <Lock className="w-3.5 h-3.5" /> Full Access (Locked)
                  </span>
                ) : (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleGroupPerms(allPerms)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer"
                    >
                      {allPerms.every((p) => selectedRole.permissions?.includes(p)) ? (
                        <>
                          <Square className="w-3.5 h-3.5" /> Clear All
                        </>
                      ) : (
                        <>
                          <CheckSquare className="w-3.5 h-3.5 text-[#1d6ef5]" /> Select All
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={savingPerms}
                      onClick={saveRolePerms}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] hover:opacity-95 text-white text-xs font-bold shadow-sm transition cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" /> {savingPerms ? 'Saving...' : 'Save Permissions'}
                    </button>
                  </div>
                )}
              </div>

              {isSelectedSuperAdmin && (
                <div className="rounded-xl bg-amber-50/70 border border-amber-200 px-4 py-2.5 text-xs text-amber-900 flex items-center gap-2">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>SuperAdmin</strong> automatically has full access to all permissions and cannot be edited.
                  </span>
                </div>
              )}

              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={permSearch}
                  onChange={(e) => setPermSearch(e.target.value)}
                  placeholder="Filter permissions by module or key..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
                />
              </div>

              <div className="space-y-4">
                {groupedPerms.map(([groupKey, perms]) => {
                  const enabledCount = isSelectedSuperAdmin
                    ? perms.length
                    : perms.filter((p) => selectedRole.permissions?.includes(p)).length;
                  const allGroupChecked = enabledCount === perms.length;
                  return (
                    <div key={groupKey} className="rounded-xl border border-slate-200/90 bg-slate-50/50 p-4 space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-extrabold uppercase tracking-wider text-[#0a2558]">
                            {GROUP_LABELS[groupKey] || groupKey}
                          </span>
                          <span className="text-[11px] font-semibold text-slate-500">
                            ({enabledCount}/{perms.length})
                          </span>
                        </div>
                        {!isSelectedSuperAdmin && (
                          <button
                            type="button"
                            onClick={() => toggleGroupPerms(perms)}
                            className="text-[11px] font-bold text-[#1d6ef5] hover:underline cursor-pointer"
                          >
                            {allGroupChecked ? 'Unselect Group' : 'Select All in Group'}
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {perms.map((p) => {
                          const checked = isSelectedSuperAdmin || selectedRole.permissions?.includes(p);
                          return (
                            <label
                              key={p}
                              className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-xs transition ${
                                isSelectedSuperAdmin ? 'cursor-not-allowed opacity-90' : 'cursor-pointer'
                              } ${
                                checked
                                  ? 'bg-white border-[#1d6ef5]/40 shadow-sm ring-1 ring-[#1d6ef5]/15'
                                  : 'bg-white/70 border-slate-200/80 hover:border-slate-300'
                              }`}
                            >
                              <input
                                type="checkbox"
                                disabled={isSelectedSuperAdmin}
                                checked={Boolean(checked)}
                                onChange={() => togglePerm(p)}
                                className="mt-0.5 accent-[#1d6ef5] rounded disabled:cursor-not-allowed"
                              />
                              <div className="min-w-0">
                                <div className="font-semibold text-slate-800">{formatPermLabel(p)}</div>
                                <div className="text-[10px] font-mono text-slate-400 truncate">{p}</div>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* STAFF ACCOUNTS LIST */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Admin &amp; Staff Accounts ({filteredUsers.length})</h3>
                <p className="text-xs text-slate-400">Manage dashboard access and assigned roles</p>
              </div>
              <div className="relative w-full sm:w-64">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={userSearch}
                  onChange={(e) => setUserSearch(e.target.value)}
                  placeholder="Search staff name or email..."
                  className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#1d6ef5]/25 focus:border-[#1d6ef5]"
                />
              </div>
            </div>

            <div className="divide-y divide-slate-100">
              {filteredUsers.map((u) => {
                const initials = (u.fullName || u.email || 'U')
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0]?.toUpperCase())
                  .join('');
                return (
                  <div key={u._id} className="virtual-row py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#0a2558] to-[#1d6ef5] text-white font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 truncate">{u.fullName}</div>
                        <div className="text-slate-500 truncate">{u.email}</div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="px-2.5 py-1 rounded-full bg-blue-50 text-[#1d6ef5] font-bold">
                        {u.role?.name || 'No Role'}
                      </span>
                      <StatusBadge status={u.isActive !== false ? 'active' : 'inactive'} />
                      <button
                        type="button"
                        title="Edit staff account"
                        onClick={() => {
                          setEditingUserId(u._id);
                          setUserErrors(false);
                          setUserForm({
                            fullName: u.fullName || '',
                            email: u.email || '',
                            password: '',
                            role: u.role?._id || '',
                            isActive: u.isActive !== false,
                          });
                        }}
                        className="p-1.5 rounded-lg hover:bg-blue-50 text-slate-500 hover:text-[#1d6ef5] transition cursor-pointer"
                      >
                        <SquarePen className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        title="Delete staff account"
                        onClick={() => setDeleteTarget({ type: 'user', item: u })}
                        className="p-1.5 rounded-lg hover:bg-rose-50 text-rose-500 transition cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
      </>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Delete ${deleteTarget?.type === 'role' ? 'Role' : 'User'}`}
        message={`Are you sure you want to delete "${deleteTarget?.item?.name || deleteTarget?.item?.fullName}"?`}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={async () => {
          try {
            const endpoint = deleteTarget.type === 'role'
              ? `/admin/rbac/roles/${deleteTarget.item._id}`
              : `/admin/rbac/users/${deleteTarget.item._id}`;
            await adminFetch(endpoint, { method: 'DELETE' });
            toast.success('Deleted successfully');
            setDeleteTarget(null);
            load();
          } catch (err) {
            toast.error(err.message);
          }
        }}
      />
    </AdminShell>
  );
}
