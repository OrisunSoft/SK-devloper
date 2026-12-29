import React, { useState, useEffect } from 'react';
import { Plus, Search, Trash2, Edit2, Power, Clock, Users, Shield, Briefcase, UserCheck, KeyRound, Eye, EyeOff, MessageCircle, RefreshCw } from 'lucide-react';
import Layout from '../components/Layout';
import { StatusBadge, Modal, KpiCard } from '../components/UI';
import { useApp } from '../context/AppContext';

export function buildWhatsAppShareUrl(phone, { name, role, email, password, loginUrl }) {
  const digits = String(phone || '').replace(/\D/g, '');
  const normalized = digits.length === 10 ? `91${digits}` : digits;
  const text = `Hello ${name},\n\nYour SK Facility Management (${String(role || '').toUpperCase()}) login credentials:\nEmail: ${email}\nPassword: ${password}\nLogin URL: ${loginUrl}\n\nPlease keep these credentials confidential.`;
  return `https://wa.me/${normalized}?text=${encodeURIComponent(text)}`;
}

function parseTimeToMinutes(timeStr) {
  if (!timeStr) return null;
  const m = String(timeStr).trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!m) return null;
  let hh = parseInt(m[1], 10);
  const mm = parseInt(m[2], 10);
  const ampm = m[3]?.toUpperCase();
  if (ampm === 'PM' && hh < 12) hh += 12;
  if (ampm === 'AM' && hh === 12) hh = 0;
  return hh * 60 + mm;
}

function calcTotalHours(checkIn, checkOut, fallbackHours) {
  const start = parseTimeToMinutes(checkIn);
  const end = parseTimeToMinutes(checkOut);
  if (start !== null && end !== null && end >= start) {
    return `${((end - start) / 60).toFixed(1)}h`;
  }
  if (fallbackHours && Number(fallbackHours) > 0) return `${Number(fallbackHours).toFixed(1)}h`;
  return checkIn ? 'Active' : '0.0h';
}

export default function UsersPage() {
  const { user, data, apiCall, toast } = useApp();
  const isSuperAdmin = user?.role === 'superadmin';
  const [tab, setTab] = useState('Admins');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All Users');
  const [attDate, setAttDate] = useState(new Date().toISOString().split('T')[0]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [pwUsers, setPwUsers] = useState([]);
  const [revealedIds, setRevealedIds] = useState({});
  const [pwModalUser, setPwModalUser] = useState(null);
  const [pwInput, setPwInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');

  const loadPasswords = async () => {
    if (!isSuperAdmin) return;
    try {
      const token = localStorage.getItem('sk_token');
      const res = await fetch('/api/users/passwords', {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) setPwUsers(await res.json());
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (isSuperAdmin && tab === 'Manage Passwords') {
      loadPasswords();
    }
  }, [tab, isSuperAdmin]);

  const [form, setForm] = useState({
    name: '', email: '', password: '', department: 'Operations', assignedSites: [], joinDate: new Date().toISOString().split('T')[0], phone: '', status: 'Active',
  });

  const isEmpTab = tab === 'All Employees';
  const isPwTab = tab === 'Manage Passwords';
  const roleKey = tab === 'Admins' ? 'admin' : tab === 'Managers' ? 'manager' : 'supervisor';

  const openPwModal = async (u) => {
    let target = pwUsers.find((x) => x.id === u.id) || u;
    if (!pwUsers.length && isSuperAdmin) {
      try {
        const token = localStorage.getItem('sk_token');
        const res = await fetch('/api/users/passwords', {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok) {
          const list = await res.json();
          setPwUsers(list);
          target = list.find((x) => x.id === u.id) || target;
        }
      } catch {
        // ignore
      }
    }
    setPwModalUser(target);
    setPwInput(target.password || '');
    setPhoneInput(target.phone || '');
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    if (!pwModalUser) return;
    if (!pwInput || pwInput.length < 6) {
      toast('Password must be at least 6 characters', 'error');
      return;
    }
    const updated = await apiCall(`/api/users/${pwModalUser.id}/password`, 'PUT', {
      password: pwInput,
      phone: phoneInput,
      updatedBy: user?.name || 'Super Admin',
    });
    setPwUsers((prev) => prev.map((x) => (x.id === updated.id ? { ...x, ...updated } : x)));
    setPwModalUser((prev) => (prev ? { ...prev, ...updated } : null));
    toast(`Password updated for ${pwModalUser.name}!`);
  };

  const handleShareWhatsApp = (u) => {
    const phone = u.phone || phoneInput;
    if (!phone || String(phone).replace(/\D/g, '').length < 10) {
      toast('Please enter a valid 10-digit registered mobile number first', 'error');
      openPwModal(u);
      return;
    }
    const url = buildWhatsAppShareUrl(phone, {
      name: u.name,
      role: u.role,
      email: u.email,
      password: u.password || pwInput || '(Ask Super Admin)',
      loginUrl: `${window.location.origin}/login`,
    });
    window.open(url, '_blank', 'noopener,noreferrer');
  };

  const filteredUsers = data.users.filter((u) => {
    if (u.role !== roleKey) return false;
    if (statusFilter !== 'All Users' && u.status !== statusFilter) return false;
    if (search && !u.name.toLowerCase().includes(search.toLowerCase()) && !u.email.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const filteredEmployees = data.employees.filter((e) => {
    if (statusFilter === 'Active' && e.status !== 'Active') return false;
    if (statusFilter === 'Inactive' && e.status === 'Active') return false;
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !String(e.employeeId).toLowerCase().includes(search.toLowerCase()) && !e.siteName.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const empWithTimes = filteredEmployees.map((emp) => {
    const rec = data.attendance.find((a) => a.date === attDate && a.employeeId === emp.id);
    const totalHours = calcTotalHours(rec?.checkIn, rec?.checkOut, rec?.hours);
    return { emp, rec, totalHours };
  });

  const activeCheckedInCount = empWithTimes.filter((x) => x.emp.status === 'Active' && x.rec?.checkIn).length;
  const totalHoursSum = empWithTimes.reduce((sum, x) => {
    const n = parseFloat(x.totalHours);
    return sum + (Number.isNaN(n) ? 0 : n);
  }, 0);

  const handleSave = async (e) => {
    e.preventDefault();
    if (editing) {
      await apiCall(`/api/users/${editing.id}`, 'PUT', form);
      toast('User updated!');
    } else {
      await apiCall('/api/users', 'POST', { ...form, role: roleKey });
      toast(`${tab.slice(0, -1)} created!`);
    }
    setModalOpen(false);
    setEditing(null);
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  const adminCount = data.users.filter((u) => u.role === 'admin').length;
  const managerCount = data.users.filter((u) => u.role === 'manager').length;
  const supervisorCount = data.users.filter((u) => u.role === 'supervisor').length;
  const totalEmpCount = data.employees.length;
  const activeEmpCount = data.employees.filter((e) => e.status === 'Active').length;

  return (
    <Layout title="Users & Roles" subtitle="Manage Admins, Managers, Supervisors & View All Employee Check-In/Out Hours">
      {/* Top Role Count Summary Cards with proper SVGs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard
          title="Admins"
          value={adminCount}
          subtitle={`${data.users.filter((u) => u.role === 'admin' && u.status === 'Active').length} Active`}
          icon={Shield}
          color="blue"
          onClick={() => setTab('Admins')}
        />
        <KpiCard
          title="Managers"
          value={managerCount}
          subtitle={`${data.users.filter((u) => u.role === 'manager' && u.status === 'Active').length} Active`}
          icon={Briefcase}
          color="purple"
          onClick={() => setTab('Managers')}
        />
        <KpiCard
          title="Supervisors"
          value={supervisorCount}
          subtitle={`${data.users.filter((u) => u.role === 'supervisor' && u.status === 'Active').length} Active`}
          icon={UserCheck}
          color="amber"
          onClick={() => setTab('Supervisors')}
        />
        <KpiCard
          title="All Employees"
          value={totalEmpCount}
          subtitle={`${activeEmpCount} Active Staff`}
          icon={Users}
          color="green"
          onClick={() => setTab('All Employees')}
        />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {[
            { key: 'Admins', count: adminCount },
            { key: 'Managers', count: managerCount },
            { key: 'Supervisors', count: supervisorCount },
            { key: 'All Employees', count: totalEmpCount },
            ...(isSuperAdmin ? [{ key: 'Manage Passwords', count: data.users.filter((u) => u.role !== 'superadmin').length }] : []),
          ].map((t) => (
            <button key={t.key} onClick={() => setTab(t.key)} className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold ${tab === t.key ? 'bg-blue-600 text-white shadow-xs' : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800'}`}>
              <span>{t.key}</span>
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${tab === t.key ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}`}>
                {t.count}
              </span>
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {isEmpTab && (
            <input type="date" value={attDate} onChange={(e) => setAttDate(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          )}
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={isEmpTab ? 'Search employee or site...' : 'Search...'} className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          </div>
          <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option>All Users</option><option>Active</option><option>Inactive</option>
          </select>
          {!isEmpTab && (
            <button
              onClick={() => { setEditing(null); setForm({ name: '', email: '', password: '', department: 'Operations', assignedSites: [], joinDate: new Date().toISOString().split('T')[0], phone: '', status: 'Active' }); setModalOpen(true); }}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              <Plus className="w-4 h-4" /> Add New
            </button>
          )}
        </div>
      </div>

      {isPwTab && isSuperAdmin ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Manage User Passwords &amp; WhatsApp Share</h3>
              <p className="text-[11px] text-slate-500">Super Admin can update passwords for Admins, Managers, and Supervisors and share credentials directly on their registered WhatsApp number.</p>
            </div>
            <button type="button" onClick={loadPasswords} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800">
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
              <tr>
                <th className="px-3 py-2.5">User</th>
                <th className="px-3 py-2.5">Role</th>
                <th className="px-3 py-2.5">Email</th>
                <th className="px-3 py-2.5">Registered Phone</th>
                <th className="px-3 py-2.5">Password</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {pwUsers
                .filter((u) => u.role !== 'superadmin')
                .filter((u) => !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase()))
                .map((u) => {
                  const revealed = Boolean(revealedIds[u.id]);
                  return (
                    <tr key={u.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-3 py-2.5 font-bold">{u.name}</td>
                      <td className="px-3 py-2.5 capitalize font-semibold text-blue-600">{u.role}</td>
                      <td className="px-3 py-2.5">{u.email}</td>
                      <td className="px-3 py-2.5">{u.phone || <span className="text-slate-400">Not set</span>}</td>
                      <td className="px-3 py-2.5 font-mono">
                        <div className="inline-flex items-center gap-1.5">
                          <span>{revealed ? u.password : '••••••••'}</span>
                          <button
                            type="button"
                            onClick={() => setRevealedIds((p) => ({ ...p, [u.id]: !p[u.id] }))}
                            className="text-slate-400 hover:text-slate-700"
                            title={revealed ? 'Hide' : 'Show'}
                          >
                            {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        </div>
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPwModal(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                          >
                            <KeyRound className="w-3 h-3" /> Change
                          </button>
                          <button
                            type="button"
                            onClick={() => handleShareWhatsApp(u)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                          >
                            <MessageCircle className="w-3 h-3" /> WhatsApp
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      ) : isEmpTab ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <KpiCard title="Total Employees" value={filteredEmployees.length} icon={Users} color="blue" />
            <KpiCard title="Checked In Today" value={activeCheckedInCount} subtitle={`Date: ${attDate}`} icon={Clock} color="green" />
            <KpiCard title="Total Hours Logged" value={`${totalHoursSum.toFixed(1)}h`} subtitle="Calculated from Check-In / Out" icon={Clock} color="purple" />
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                <tr>
                  <th className="px-3 py-2.5">Employee</th>
                  <th className="px-3 py-2.5">Site / Dept</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Check In</th>
                  <th className="px-3 py-2.5">Check Out</th>
                  <th className="px-3 py-2.5">Total Hours</th>
                  <th className="px-3 py-2.5">Attendance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {empWithTimes.map(({ emp, rec, totalHours }) => (
                  <tr key={emp.id}>
                    <td className="px-3 py-2.5">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] overflow-hidden shrink-0">
                          {emp.photo ? <img src={emp.photo} alt={emp.name} className="w-full h-full object-cover" /> : emp.name.slice(0, 2)}
                        </div>
                        <div>
                          <p className="font-bold">{emp.name}</p>
                          <p className="text-[10px] text-slate-400">{emp.employeeId} • {emp.phone}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-3 py-2.5 font-semibold">{emp.siteName}<p className="font-normal text-slate-400">{emp.department}</p></td>
                    <td className="px-3 py-2.5"><StatusBadge status={emp.status} /></td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-emerald-600">{rec?.checkIn || '-'}</td>
                    <td className="px-3 py-2.5 font-mono font-semibold text-blue-600">{rec?.checkOut || '-'}</td>
                    <td className="px-3 py-2.5 font-bold">{totalHours}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={rec?.status || 'Pending'} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
              <tr><th className="px-3 py-2.5">Member</th><th className="px-3 py-2.5">Contact</th><th className="px-3 py-2.5">Role / Sites</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Actions</th></tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {filteredUsers.map((u) => (
                <tr key={u.id}>
                  <td className="px-3 py-2.5 font-bold">{u.name}<p className="font-normal text-slate-400">{u.department}</p></td>
                  <td className="px-3 py-2.5">{u.email}<p className="text-slate-400">{u.phone}</p></td>
                  <td className="px-3 py-2.5 capitalize">{u.role} {u.assignedSites?.length ? `(${u.assignedSites.join(', ')})` : ''}</td>
                  <td className="px-3 py-2.5"><StatusBadge status={u.status} /></td>
                  <td className="px-3 py-2.5 flex gap-2">
                    <button onClick={() => apiCall(`/api/users/${u.id}`, 'PUT', { status: u.status === 'Active' ? 'Inactive' : 'Active' })} title="Toggle Active" className="text-amber-600"><Power className="w-3.5 h-3.5" /></button>
                    {isSuperAdmin && (
                      <button onClick={() => openPwModal(u)} title="Manage Password & Share" className="text-emerald-600"><KeyRound className="w-3.5 h-3.5" /></button>
                    )}
                    <button onClick={() => { setEditing(u); setForm({ ...u, password: '' }); setModalOpen(true); }} className="text-blue-600"><Edit2 className="w-3.5 h-3.5" /></button>
                    <button onClick={() => apiCall(`/api/users/${u.id}`, 'DELETE')} className="text-red-500"><Trash2 className="w-3.5 h-3.5" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editing ? `Edit ${editing.name}` : `Add New ${tab.slice(0, -1)}`}>
        <form onSubmit={handleSave} className="grid grid-cols-2 gap-3">
          <input required placeholder="Full Name *" className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input required type="email" placeholder="Email *" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          {!editing && <input required type="password" placeholder="Password *" className={inputCls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />}
          <input placeholder="Department" className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
          <input placeholder="Phone" className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
          <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
            <option>Active</option><option>Inactive</option>
          </select>
          {(roleKey === 'manager' || roleKey === 'supervisor') && (
            <div className="col-span-2 flex flex-wrap gap-2">
              {data.sites.map((s) => (
                <label key={s.id} className="inline-flex items-center gap-1 text-xs bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg">
                  <input
                    type="checkbox"
                    checked={(form.assignedSites || []).includes(s.name)}
                    onChange={(e) => {
                      const next = e.target.checked
                        ? [...(form.assignedSites || []), s.name]
                        : (form.assignedSites || []).filter((x) => x !== s.name);
                      setForm({ ...form, assignedSites: next });
                    }}
                  />
                  <span>{s.name}</span>
                </label>
              ))}
            </div>
          )}
          <div className="col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Save</button>
          </div>
        </form>
      </Modal>

      {/* Manage Password & WhatsApp Share Modal */}
      <Modal
        open={Boolean(pwModalUser)}
        onClose={() => setPwModalUser(null)}
        title={`Manage Password — ${pwModalUser?.name}`}
        subtitle={`${pwModalUser?.role?.toUpperCase()} • ${pwModalUser?.email}`}
      >
        {pwModalUser && (
          <form onSubmit={handleSavePassword} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Registered WhatsApp / Phone Number</label>
              <input
                type="tel"
                placeholder="e.g. 9876543210"
                value={phoneInput}
                onChange={(e) => setPhoneInput(e.target.value)}
                className={inputCls}
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-600 dark:text-slate-300 mb-1">Password (min 6 characters)</label>
              <div className="flex gap-2">
                <input
                  type="text"
                  required
                  minLength={6}
                  value={pwInput}
                  onChange={(e) => setPwInput(e.target.value)}
                  className={inputCls}
                />
                <button
                  type="button"
                  onClick={() => setPwInput(`SK@${Math.floor(1000 + Math.random() * 9000)}`)}
                  className="px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 font-semibold whitespace-nowrap hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  Generate
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleShareWhatsApp({ ...pwModalUser, phone: phoneInput, password: pwInput })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
              >
                <MessageCircle className="w-4 h-4" /> Share on WhatsApp
              </button>
              <div className="flex gap-2">
                <button type="button" onClick={() => setPwModalUser(null)} className="px-4 py-2 rounded-xl border font-semibold">Close</button>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">Save Password</button>
              </div>
            </div>
          </form>
        )}
      </Modal>
    </Layout>
  );
}
