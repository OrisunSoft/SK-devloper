import React, { useState } from 'react';
import { Plus, RefreshCw, Printer, Upload } from 'lucide-react';
import Layout from '../components/Layout';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp } from '../context/AppContext';

export default function LeavePage() {
  const { user, data, apiCall, toast, refreshData } = useApp();
  const isSupervisor = user.role === 'supervisor';
  const isManager = user.role === 'manager';
  const mySite = user.assignedSites?.[0] || 'PERNE';

  const [tab, setTab] = useState(isManager ? 'Team Leaves' : isSupervisor ? 'All Leaves' : 'My Leaves');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [applyModal, setApplyModal] = useState(false);
  const [applyFor, setApplyFor] = useState('For Myself');
  const [proofLeave, setProofLeave] = useState(null);

  const [form, setForm] = useState({
    leaveType: 'Annual',
    contactNumber: user.phone || '',
    fromDate: new Date().toISOString().split('T')[0],
    toDate: new Date().toISOString().split('T')[0],
    reason: '',
    employeeId: '',
    proofUrl: '',
    proofName: '',
  });

  const siteEmps = data.employees.filter((e) => e.siteName === mySite && e.status === 'Active');

  const scopedLeaves = data.leaves.filter((l) => {
    if (statusFilter !== 'All Status' && l.status !== statusFilter) return false;
    if (user.role === 'admin') return l.applicantName === user.name;
    if (isManager) {
      if (tab === 'My Leaves') return l.applicantName === user.name;
      if (tab === 'Supervisor Leaves') return l.applicantRole === 'supervisor';
      return (user.assignedSites || []).includes(l.siteName);
    }
    if (isSupervisor) {
      if (l.siteName !== mySite) return false;
      if (tab === 'Employee Leaves') return l.applicantRole === 'employee';
      if (tab === 'Supervisor Leaves') return l.applicantRole === 'supervisor';
      return true;
    }
    return true;
  });

  const handleSubmitLeave = async (e) => {
    e.preventDefault();
    const isForEmp = isSupervisor && applyFor === 'For Employee';
    const emp = isForEmp ? siteEmps.find((x) => x.id === form.employeeId) : null;
    const d1 = new Date(form.fromDate);
    const d2 = new Date(form.toDate);
    if (d2 < d1) {
      toast('To Date cannot be earlier than From Date', 'error');
      return;
    }
    const days = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)) + 1);

    await apiCall('/api/leaves', 'POST', {
      applicantName: emp ? emp.name : user.name,
      applicantRole: emp ? 'employee' : user.role,
      siteName: emp ? emp.siteName : mySite,
      leaveType: form.leaveType,
      fromDate: form.fromDate,
      toDate: form.toDate,
      days,
      reason: form.reason,
      contactNumber: form.contactNumber,
      status: 'Pending',
      appliedBy: user.name,
      appliedDate: new Date().toISOString().split('T')[0],
      proofUrl: form.proofUrl || '',
      proofName: form.proofName || '',
    });
    setApplyModal(false);
    setForm({ ...form, reason: '', proofUrl: '', proofName: '' });
    toast('Leave request submitted!');
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  return (
    <Layout title={user.role === 'admin' ? 'My Leave Management' : 'Leave Management'} subtitle="Apply, Track & Approve Leaves">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total Applied" value={scopedLeaves.length} color="blue" />
        <KpiCard title="Pending" value={scopedLeaves.filter((l) => l.status === 'Pending').length} color="amber" />
        <KpiCard title="Approved" value={scopedLeaves.filter((l) => l.status === 'Approved').length} color="green" />
        <KpiCard title="Total Days" value={scopedLeaves.reduce((s, l) => s + Number(l.days || 1), 0)} color="purple" />
      </div>

      <div className="flex flex-wrap justify-between items-center gap-3 mb-4">
        <div className="flex flex-wrap gap-2">
          {isManager && ['Team Leaves', 'Supervisor Leaves', 'My Leaves'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${tab === t ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 border'}`}>{t}</button>
          ))}
          {isSupervisor && ['All Leaves', 'Employee Leaves', 'Supervisor Leaves'].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${tab === t ? 'bg-blue-600 text-white' : 'bg-white dark:bg-slate-900 border'}`}>{t}</button>
          ))}
          <select className="px-3 py-1.5 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option>All Status</option><option>Pending</option><option>Approved</option><option>Rejected</option><option>Cancelled</option>
          </select>
        </div>

        <div className="flex gap-2">
          <button onClick={() => { refreshData(); toast('Refreshed'); }} className="p-2 rounded-xl border"><RefreshCw className="w-4 h-4" /></button>
          <button onClick={() => setApplyModal(true)} className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
            <Plus className="w-4 h-4" /> Apply for Leave
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
            <tr><th className="px-3 py-2.5">Applicant</th><th className="px-3 py-2.5">Leave Type</th><th className="px-3 py-2.5">From - To</th><th className="px-3 py-2.5">Days</th><th className="px-3 py-2.5">Reason</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
            {scopedLeaves.map((l) => (
              <tr key={l.id}>
                <td className="px-3 py-2.5 font-bold">{l.applicantName} <span className="text-slate-400">({l.siteName})</span></td>
                <td className="px-3 py-2.5">{l.leaveType}</td>
                <td className="px-3 py-2.5">{l.fromDate} → {l.toDate}</td>
                <td className="px-3 py-2.5 font-semibold">{l.days}</td>
                <td className="px-3 py-2.5">{l.reason}</td>
                <td className="px-3 py-2.5"><StatusBadge status={l.status} /></td>
                <td className="px-3 py-2.5 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setProofLeave(l)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100"
                    title="View & Download SK Letterhead Leave Proof PDF"
                  >
                    <Printer className="w-3 h-3" /> PDF Proof
                  </button>
                  {isManager && l.status === 'Pending' && (
                    <>
                      <button onClick={() => apiCall(`/api/leaves/${l.id}`, 'PUT', { status: 'Approved' })} className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold">Approve</button>
                      <button onClick={() => apiCall(`/api/leaves/${l.id}`, 'PUT', { status: 'Rejected' })} className="px-2 py-1 rounded bg-red-600 text-white font-semibold">Reject</button>
                    </>
                  )}
                  {l.applicantName === user.name && l.status === 'Pending' && (
                    <button onClick={() => apiCall(`/api/leaves/${l.id}`, 'PUT', { status: 'Cancelled' })} className="px-2 py-1 rounded bg-slate-200 dark:bg-slate-700 font-semibold">Cancel</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={applyModal} onClose={() => setApplyModal(false)} title="Apply for Leave">
        <form onSubmit={handleSubmitLeave} className="space-y-3">
          {isSupervisor && (
            <div className="flex gap-2">
              {['For Myself', 'For Employee'].map((mode) => (
                <button type="button" key={mode} onClick={() => setApplyFor(mode)} className={`flex-1 py-2 rounded-xl text-xs font-semibold ${applyFor === mode ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {mode}
                </button>
              ))}
            </div>
          )}
          {isSupervisor && applyFor === 'For Employee' && (
            <select required className={inputCls} value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })}>
              <option value="">Select Employee ({mySite}) *</option>
              {siteEmps.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.employeeId})</option>)}
            </select>
          )}
          <select className={inputCls} value={form.leaveType} onChange={(e) => setForm({ ...form, leaveType: e.target.value })}>
            <option>Annual</option><option>Sick</option><option>Personal</option><option>Maternity</option><option>Paternity</option><option>Unpaid</option>
          </select>
          <input placeholder="Contact Number" className={inputCls} value={form.contactNumber} onChange={(e) => setForm({ ...form, contactNumber: e.target.value })} />
          <div className="grid grid-cols-2 gap-3">
            <input required type="date" className={inputCls} value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} />
            <input required type="date" className={inputCls} value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} />
          </div>
          <textarea required rows={3} placeholder="Reason *" className={inputCls} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} />
          <div>
            <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1">Supporting Proof Document (Optional Image/PDF)</label>
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800">
              <Upload className="w-3.5 h-3.5" /> {form.proofName || 'Upload Proof'}
              <input
                type="file"
                accept="image/*,.pdf"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = async () => {
                    try {
                      const up = await apiCall('/api/upload-file', 'POST', { dataUrl: String(reader.result || ''), folder: 'leaves', fileName: file.name });
                      setForm((prev) => ({ ...prev, proofUrl: up.url, proofName: file.name }));
                      toast('Proof uploaded!');
                    } catch {
                      setForm((prev) => ({ ...prev, proofUrl: String(reader.result || ''), proofName: file.name }));
                    }
                  };
                  reader.readAsDataURL(file);
                }}
              />
            </label>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setApplyModal(false)} className="px-4 py-2 rounded-xl border text-xs font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Submit Leave Request</button>
          </div>
        </form>
      </Modal>

      <PrintPreviewModal
        open={Boolean(proofLeave)}
        onClose={() => setProofLeave(null)}
        mode="leaveProof"
        leaveData={proofLeave}
      />
    </Layout>
  );
}
