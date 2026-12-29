import React, { useState } from 'react';
import { Save } from 'lucide-react';
import Layout from '../components/Layout';
import { StatusBadge } from '../components/UI';
import { useApp, ROLE_LABELS } from '../context/AppContext';

export default function ProfilePage() {
  const { user, setUser, apiCall, toast } = useApp();
  const [tab, setTab] = useState('Profile');
  const [form, setForm] = useState({
    name: user.name || '',
    email: user.email || '',
    phone: user.phone || '',
    department: user.department || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    const updated = await apiCall(`/api/profile/${user.id}`, 'PUT', form);
    setUser(updated);
    localStorage.setItem('sk_user', JSON.stringify(updated));
    toast('Profile updated!');
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  return (
    <Layout title="My Profile" subtitle={`${ROLE_LABELS[user.role] || user.role} Account Settings`}>
      <div className="max-w-2xl bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-gray-200 dark:border-slate-800">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-white font-bold text-2xl flex items-center justify-center">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-lg font-bold">{user.name}</h2>
            <p className="text-xs text-slate-500">{user.email}</p>
            <div className="mt-1"><StatusBadge status={user.status || 'Active'} /></div>
          </div>
        </div>

        <div className="flex gap-2">
          {['Profile', 'Account Details'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${tab === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
              {t}
            </button>
          ))}
        </div>

        {tab === 'Profile' ? (
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="block text-xs font-semibold mb-1">Full Name</label><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
              <div><label className="block text-xs font-semibold mb-1">Email Address</label><input disabled className={`${inputCls} opacity-60`} value={form.email} /></div>
              <div><label className="block text-xs font-semibold mb-1">Phone Number</label><input className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="block text-xs font-semibold mb-1">Department</label><input className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} /></div>
            </div>
            <button type="submit" className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Save className="w-4 h-4" /> Save Changes
            </button>
          </form>
        ) : (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p><strong>Role:</strong> {ROLE_LABELS[user.role]}</p>
            <p><strong>Member Since:</strong> {user.joinDate || '2023-01-01'}</p>
            <p className="col-span-2"><strong>Assigned Sites:</strong> {user.assignedSites?.length ? user.assignedSites.join(', ') : 'All Sites'}</p>
          </div>
        )}
      </div>
    </Layout>
  );
}
