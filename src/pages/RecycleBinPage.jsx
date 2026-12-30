import React, { useState } from 'react';
import { Trash2, RotateCcw, RefreshCw, AlertTriangle } from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard } from '../components/UI';
import { useApp } from '../context/AppContext';

export default function RecycleBinPage() {
  const { data, apiCall, toast, refreshData } = useApp();
  const [filterType, setFilterType] = useState('All');

  const items = (data.recycleBin || []).filter((r) => filterType === 'All' || r.entityType === filterType);
  const types = ['All', ...Array.from(new Set((data.recycleBin || []).map((r) => r.entityType)))];

  const daysLeft = (expiresAt) => {
    if (!expiresAt) return 7;
    return Math.max(0, Math.ceil((expiresAt - Date.now()) / (1000 * 60 * 60 * 24)));
  };

  return (
    <Layout title="Recycle Bin" subtitle="Recover deleted Employees, Sites, Users & Invoices within 7 days">
      <div className="space-y-4">
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
          <KpiCard title="Recoverable Items" value={(data.recycleBin || []).length} icon={Trash2} color="amber" />
          <KpiCard title="Retention Window" value="7 Days" icon={RotateCcw} color="blue" />
          <KpiCard title="Auto-Purge" value="After 7 Days" icon={AlertTriangle} color="rose" />
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            {types.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setFilterType(t)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${filterType === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => { refreshData(); toast('Refreshed Recycle Bin'); }} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-semibold">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh
          </button>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">Type</th>
                <th className="px-3 py-2.5">Item</th>
                <th className="px-3 py-2.5">Deleted By</th>
                <th className="px-3 py-2.5">Deleted At</th>
                <th className="px-3 py-2.5">Expires In</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {items.length === 0 ? (
                <tr><td colSpan={6} className="p-8 text-center text-slate-400">Recycle Bin is empty.</td></tr>
              ) : items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-3 py-2.5 font-semibold text-blue-600">{r.entityType}</td>
                  <td className="px-3 py-2.5 font-bold">{r.label}</td>
                  <td className="px-3 py-2.5">{r.deletedBy}</td>
                  <td className="px-3 py-2.5 text-slate-500">{String(r.deletedAt || '').slice(0, 16).replace('T', ' ')}</td>
                  <td className="px-3 py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-700 font-bold text-[10px]">
                      {daysLeft(r.expiresAt)} day(s) left
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={async () => {
                          await apiCall(`/api/recycle-bin/${r.id}/restore`, 'POST');
                          toast(`Restored ${r.label}!`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                      >
                        <RotateCcw className="w-3 h-3" /> Restore
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          await apiCall(`/api/recycle-bin/${r.id}`, 'DELETE');
                          toast('Permanently deleted', 'info');
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-600 font-semibold hover:bg-rose-100"
                      >
                        <Trash2 className="w-3 h-3" /> Purge
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </Layout>
  );
}
