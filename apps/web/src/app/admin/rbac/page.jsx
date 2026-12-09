'use client';

import { useEffect, useState } from 'react';
import { Plus, Trash2, SquarePen } from 'lucide-react';
import { AdminShell } from '@/components/admin/AdminShell';
import { ConfirmModal } from '@/components/admin/AdminUi';
import { adminFetch } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { isValidEmail } from '@/lib/validators';

const EMPTY_USER = { fullName: '', email: '', password: '', role: '', isActive: true };

export default function RbacManagementPage() {
  const { toast } = useToast();
  const [roles, setRoles] = useState([]);
  const [users, setUsers] = useState([]);
  const [allPerms, setAllPerms] = useState([]);
  const [selectedRole, setSelectedRole] = useState(null);
  const [newRoleName, setNewRoleName] = useState('');
  const [userForm, setUserForm] = useState(EMPTY_USER);
  const [editingUserId, setEditingUserId] = useState(null);
  const [userErrors, setUserErrors] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const load = async () => {
    const [rRes, uRes, pRes] = await Promise.all([
      adminFetch('/admin/rbac/roles?limit=50'),
      adminFetch('/admin/rbac/users?limit=50'),
      adminFetch('/admin/rbac/permissions'),
    ]);
    setRoles(rRes.data || []);
    setUsers(uRes.data || []);
    setAllPerms(pRes.data || []);
    if (!selectedRole && rRes.data?.length) setSelectedRole(rRes.data[0]);
    if (!userForm.role && rRes.data?.length) setUserForm((prev) => ({ ...prev, role: rRes.data[0]._id }));
  };

  useEffect(() => { load().catch(() => {}); }, []);

  const togglePerm = (perm) => {
    if (!selectedRole) return;
    const has = selectedRole.permissions.includes(perm);
    const next = has
      ? selectedRole.permissions.filter((p) => p !== perm)
      : [...selectedRole.permissions, perm];
    setSelectedRole({ ...selectedRole, permissions: next });
  };

  const saveRolePerms = async () => {
    try {
      await adminFetch(`/admin/rbac/roles/${selectedRole._id}`, {
        method: 'PUT',
        body: JSON.stringify({ permissions: selectedRole.permissions }),
      });
      toast.success(`Permissions updated for ${selectedRole.name}`);
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const createRole = async (e) => {
    e.preventDefault();
    if (!newRoleName.trim()) return;
    try {
      await adminFetch('/admin/rbac/roles', {
        method: 'POST',
        body: JSON.stringify({ name: newRoleName.trim(), permissions: ['website.view'] }),
      });
      toast.success('Custom role created');
      setNewRoleName('');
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
        toast.success('User updated');
      } else {
        await adminFetch('/admin/rbac/users', { method: 'POST', body: JSON.stringify(payload) });
        toast.success('User created');
      }
      setEditingUserId(null);
      setUserErrors(false);
      setUserForm({ ...EMPTY_USER, role: roles[0]?._id || '' });
      load();
    } catch (err) {
      toast.error(err.message);
    }
  };

  return (
    <AdminShell title="Roles, Permissions & Users" subtitle="Create custom roles, edit permissions matrix, and manage staff accounts">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-slate-200 p-5 space-y-2">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Roles</h2>
            <form onSubmit={createRole} className="flex gap-2 mb-3">
              <input
                value={newRoleName}
                onChange={(e) => setNewRoleName(e.target.value)}
                placeholder="New custom role..."
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button type="submit" className="px-3 py-1.5 rounded-lg bg-[#1e1348] hover:bg-[#2a1a6e] text-white text-xs font-semibold transition">
                Add
              </button>
            </form>
            {roles.map((r) => (
              <div
                key={r._id}
                className={`flex items-center justify-between px-3 py-2.5 rounded-lg border text-sm transition ${
                  selectedRole?._id === r._id
                    ? 'bg-[#1e1348] text-white border-[#1e1348]'
                    : 'border-slate-200 hover:bg-slate-50 text-slate-800'
                }`}
              >
                <button onClick={() => setSelectedRole(r)} className="text-left flex-1">
                  <div className="font-semibold">{r.name}</div>
                  <div className={`text-[11px] ${selectedRole?._id === r._id ? 'text-slate-300' : 'text-slate-500'}`}>
                    {r.permissions?.length || 0} permissions
                  </div>
                </button>
                {!r.isSystem && (
                  <button
                    onClick={() => setDeleteTarget({ type: 'role', item: r })}
                    className="p-1 rounded hover:bg-rose-500/20 text-rose-400"
                    title="Delete custom role"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          <form noValidate onSubmit={saveUser} className="bg-white rounded-xl border border-slate-200 p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">{editingUserId ? 'Edit Staff Account' : 'Create Staff Account'}</h2>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Full Name <span className="text-rose-500">*</span></label>
              <input required placeholder="Full Name" value={userForm.fullName} onChange={(e) => setUserForm({ ...userForm, fullName: e.target.value })} className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${userErrors && !userForm.fullName.trim() ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'}`} />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Address <span className="text-rose-500">*</span></label>
              <input required type="email" placeholder="Email Address" value={userForm.email} onChange={(e) => setUserForm({ ...userForm, email: e.target.value })} className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${userErrors && !isValidEmail(userForm.email) ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'}`} />
              {userErrors && !isValidEmail(userForm.email) && (
                <p className="text-[11px] text-rose-600 mt-1">Valid email address is required</p>
              )}
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Password {!editingUserId && <span className="text-rose-500">*</span>}</label>
              <input type="password" required={!editingUserId} placeholder={editingUserId ? 'New Password (optional)' : 'Password'} value={userForm.password} onChange={(e) => setUserForm({ ...userForm, password: e.target.value })} className={`w-full rounded-lg border px-3 py-2 text-sm focus:outline-none focus:ring-2 ${userErrors && !editingUserId && !userForm.password.trim() ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'}`} />
            </div>
            <select value={userForm.role} onChange={(e) => setUserForm({ ...userForm, role: e.target.value })} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
              {roles.map((r) => (
                <option key={r._id} value={r._id}>{r.name}</option>
              ))}
            </select>
            <div className="flex gap-2">
              <button type="submit" className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-[#1e1348] hover:bg-[#2a1a6e] text-white text-sm font-semibold transition">
                <Plus className="w-4 h-4" /> {editingUserId ? 'Save User' : 'Create User'}
              </button>
              {editingUserId && (
                <button type="button" onClick={() => { setEditingUserId(null); setUserForm({ ...EMPTY_USER, role: roles[0]?._id || '' }); }} className="px-3 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>

        <div className="lg:col-span-2 space-y-6">
          {selectedRole && (
            <div className="bg-white rounded-xl border border-slate-200 p-5">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{selectedRole.name} Permissions</h3>
                  <p className="text-xs text-slate-500">{selectedRole.description}</p>
                </div>
                <button onClick={saveRolePerms} className="px-4 py-2 rounded-lg bg-[#6d4aff] hover:bg-[#5a38e6] text-white text-xs font-semibold transition">
                  Save Permissions
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {allPerms.map((p) => (
                  <label key={p} className="flex items-center gap-2 p-2 rounded-lg border border-slate-100 hover:bg-slate-50 text-xs font-mono cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selectedRole.permissions?.includes(p)}
                      onChange={() => togglePerm(p)}
                    />
                    {p}
                  </label>
                ))}
              </div>
            </div>
          )}

          <div className="bg-white rounded-xl border border-slate-200 p-5">
            <h3 className="text-sm font-bold text-slate-900 mb-3">Admin & Staff Accounts</h3>
            <div className="divide-y divide-slate-100">
              {users.map((u) => (
                <div key={u._id} className="py-2.5 flex items-center justify-between text-xs">
                  <div>
                    <div className="font-semibold text-slate-900">{u.fullName}</div>
                    <div className="text-slate-500">{u.email}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-slate-100 font-semibold text-slate-700">
                      {u.role?.name}
                    </span>
                    <button
                      onClick={() => {
                        setEditingUserId(u._id);
                        setUserForm({
                          fullName: u.fullName || '',
                          email: u.email || '',
                          password: '',
                          role: u.role?._id || '',
                          isActive: u.isActive !== false,
                        });
                      }}
                      className="p-1.5 rounded hover:bg-slate-100 text-slate-600"
                    >
                      <SquarePen className="w-4 h-4 text-slate-500" />
                    </button>
                    <button onClick={() => setDeleteTarget({ type: 'user', item: u })} className="p-1.5 rounded hover:bg-rose-50 text-rose-600">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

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
