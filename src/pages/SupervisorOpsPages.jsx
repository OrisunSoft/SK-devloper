import React, { useState } from 'react';
import { Plus, Camera, Download, Printer, AlertTriangle, Sparkles, CheckCircle2, Wrench } from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR } from '../context/AppContext';

export function MachineStatusPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const machines = data.machines.filter((m) => m.siteName === mySite);

  const toggleStatus = async (m) => {
    const next = m.status === 'Operational' ? 'Maintenance' : 'Operational';
    await apiCall(`/api/machines/${m.id}`, 'PUT', { status: next });
    toast(`${m.name} marked ${next}`);
  };

  return (
    <Layout title="Machine Status" subtitle={`Site: ${mySite} • Equipment Health`}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {machines.map((m) => (
          <div key={m.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-2">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="text-sm font-bold">{m.name}</h3>
                <p className="text-xs text-slate-500">{m.model} • {m.serialNumber}</p>
              </div>
              <StatusBadge status={m.status} />
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">Assigned: {m.assignedTo || 'Unassigned'}</p>
            <button onClick={() => toggleStatus(m)} className="w-full py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
              Toggle Status ({m.status === 'Operational' ? 'Mark Maintenance' : 'Mark Operational'})
            </button>
          </div>
        ))}
      </div>
    </Layout>
  );
}

export function GroomingPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const siteEmps = data.employees.filter((e) => e.siteName === mySite && e.status === 'Active');
  const today = new Date().toISOString().split('T')[0];

  const markGrooming = async (empName, status) => {
    await apiCall('/api/grooming', 'POST', {
      date: today,
      siteName: mySite,
      employeeName: empName,
      uniform: status === 'Compliant' ? 'Clean' : 'Needs Attention',
      idCard: 'Yes',
      shoes: 'Yes',
      status,
    });
    toast(`Grooming recorded for ${empName}`);
  };

  return (
    <Layout title="Grooming Status" subtitle={`Site: ${mySite} • Daily Uniform & ID Check`}>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-2.5">
          <h3 className="text-sm font-bold">Quick Staff Check</h3>
          {siteEmps.map((emp) => (
            <div key={emp.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex items-center justify-between text-xs">
              <div><p className="font-bold">{emp.name}</p><p className="text-slate-500">{emp.department}</p></div>
              <div className="flex gap-1.5">
                <button onClick={() => markGrooming(emp.name, 'Compliant')} className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-semibold">Compliant</button>
                <button onClick={() => markGrooming(emp.name, 'Non-Compliant')} className="px-2.5 py-1 rounded-lg bg-amber-500 text-white font-semibold">Flag</button>
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-2.5">
          <h3 className="text-sm font-bold">Recent Grooming Logs</h3>
          {data.groomingRecords.filter((g) => g.siteName === mySite).map((g) => (
            <div key={g.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
              <div><p className="font-bold">{g.employeeName}</p><p className="text-slate-500">{g.date} • Uniform: {g.uniform}</p></div>
              <StatusBadge status={g.status} />
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export function IncidentsPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const [form, setForm] = useState({ category: 'Accident', description: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    await apiCall('/api/incidents', 'POST', {
      date: new Date().toISOString().split('T')[0],
      siteName: mySite,
      category: form.category,
      description: form.description,
      reportedBy: user.name,
      status: 'Open',
    });
    setForm({ category: 'Accident', description: '' });
    toast('Incident reported!');
  };

  return (
    <Layout title="Incident Reports" subtitle={`Site: ${mySite}`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
          <h3 className="text-sm font-bold">Report New Incident</h3>
          <div>
            <label className="block text-xs font-semibold mb-1">Category *</label>
            <select className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
              <option>Accident</option>
              <option>Safety Hazard</option>
              <option>Property Damage</option>
              <option>Security Breach</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold mb-1">Description *</label>
            <textarea required rows={3} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">Report Incident</button>
        </form>

        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold">Today&apos;s &amp; Recent Incidents</h3>
          {data.incidents.filter((i) => i.siteName === mySite).map((i) => (
            <div key={i.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-start text-xs">
              <div>
                <p className="font-bold">{i.category} <span className="text-slate-400">({i.date})</span></p>
                <p className="text-slate-600 dark:text-slate-400 mt-1">{i.description}</p>
              </div>
              <StatusBadge status={i.status} />
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export function CleaningPhotosPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const [area, setArea] = useState('Main Lobby');
  const [caption, setCaption] = useState('');
  const [photoData, setPhotoData] = useState('');

  const handleFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setPhotoData(reader.result);
    reader.readAsDataURL(file);
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    await apiCall('/api/cleaning-photos', 'POST', {
      date: new Date().toISOString().split('T')[0],
      siteName: mySite,
      area,
      caption: caption || 'Area cleaned and verified',
      photoData,
      uploadedBy: user.name,
    });
    setCaption('');
    setPhotoData('');
    toast('Cleaning photo logged!');
  };

  return (
    <Layout title="Cleaning Photos" subtitle={`Site: ${mySite} • Daily Proof`}>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <form onSubmit={handleUpload} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-3">
          <h3 className="text-sm font-bold">Upload Cleaning Proof</h3>
          <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" placeholder="Area (e.g. Washroom Wing A)" value={area} onChange={(e) => setArea(e.target.value)} />
          <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" placeholder="Caption" value={caption} onChange={(e) => setCaption(e.target.value)} />
          <label className="block p-3 border-2 border-dashed border-gray-300 dark:border-slate-700 rounded-xl text-center text-xs text-slate-500 cursor-pointer">
            {photoData ? <img src={photoData} alt="Preview" className="h-24 mx-auto rounded-lg object-cover" /> : 'Click to select cleaning photo'}
            <input type="file" accept="image/*" className="hidden" onChange={handleFile} />
          </label>
          <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5">
            <Camera className="w-4 h-4" /> Submit Cleaning Photo
          </button>
        </form>
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-2.5">
          <h3 className="text-sm font-bold">Today&apos;s Photos</h3>
          {data.cleaningPhotos.filter((c) => c.siteName === mySite).map((c) => (
            <div key={c.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center gap-3 text-xs">
              <div className="flex items-center gap-3">
                {c.photoData && <img src={c.photoData} alt={c.area} className="w-12 h-12 rounded-lg object-cover" />}
                <div><p className="font-bold">{c.area}</p><p className="text-slate-500">{c.caption} • {c.date}</p></div>
              </div>
              <StatusBadge status="Completed" />
            </div>
          ))}
        </div>
      </div>
    </Layout>
  );
}

export function ShiftDeploymentPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const [dayTab, setDayTab] = useState('Today');
  const savedForDay = data.shiftDeployments?.[`${mySite}_${dayTab}`];
  const [counts, setCounts] = useState(savedForDay || { Morning: 8, General: 6, Night: 4 });

  const switchDay = (d) => {
    setDayTab(d);
    setCounts(data.shiftDeployments?.[`${mySite}_${d}`] || { Morning: 8, General: 6, Night: 4 });
  };

  const handleSave = async () => {
    await apiCall('/api/shift-deployments', 'POST', { key: `${mySite}_${dayTab}`, data: counts });
    toast(`Saved ${dayTab} shift deployment!`);
  };

  return (
    <Layout title="Shift-wise Deployment" subtitle={`Site: ${mySite}`}>
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 max-w-xl space-y-4">
        <div className="flex gap-2">
          {['Today', 'Tomorrow'].map((d) => (
            <button key={d} onClick={() => switchDay(d)} className={`px-4 py-1.5 rounded-xl text-xs font-semibold ${dayTab === d ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
              {d}
            </button>
          ))}
        </div>
        {Object.keys(counts).map((shift) => (
          <div key={shift} className="flex items-center justify-between">
            <span className="text-sm font-semibold">{shift} Shift</span>
            <input
              type="number"
              className="w-24 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-center"
              value={counts[shift]}
              onChange={(e) => setCounts({ ...counts, [shift]: Number(e.target.value) })}
            />
          </div>
        ))}
        <button onClick={handleSave} className="w-full py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">
          Save Shift Deployment
        </button>
      </div>
    </Layout>
  );
}

export function SalarySlipPage() {
  const { user } = useApp();
  const [month, setMonth] = useState('2026-12');

  return (
    <Layout title="Salary Slip" subtitle="Download My Monthly Salary Slip">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          <button onClick={() => window.print()} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
            <Printer className="w-4 h-4" /> Download My Salary Slip
          </button>
        </div>

        <div className="border border-gray-200 dark:border-slate-700 rounded-xl p-5 space-y-4">
          <div className="text-center border-b border-gray-200 dark:border-slate-700 pb-3">
            <h2 className="text-base font-extrabold">S.K. ENTERPRISES (FACILITY MANAGEMENT)</h2>
            <p className="text-xs text-slate-500">Salary Slip for {month}</p>
          </div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <p><strong>Employee:</strong> {user.name}</p>
            <p><strong>Role:</strong> Supervisor</p>
            <p><strong>Site:</strong> {user.assignedSites?.[0] || 'PERNE'}</p>
            <p><strong>Department:</strong> {user.department}</p>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-2 border-t border-gray-200 dark:border-slate-700 text-xs">
            <div className="space-y-1">
              <p className="font-bold text-emerald-600">Earnings</p>
              <div className="flex justify-between"><span>Basic + DA</span><span>{formatINR(18000)}</span></div>
              <div className="flex justify-between"><span>HRA &amp; Allowances</span><span>{formatINR(4500)}</span></div>
              <div className="flex justify-between font-bold pt-1 border-t"><span>Gross Total</span><span>{formatINR(22500)}</span></div>
            </div>
            <div className="space-y-1">
              <p className="font-bold text-red-600">Deductions</p>
              <div className="flex justify-between"><span>PF</span><span>{formatINR(1800)}</span></div>
              <div className="flex justify-between"><span>Profession Tax</span><span>{formatINR(200)}</span></div>
              <div className="flex justify-between font-bold pt-1 border-t"><span>Net Payable</span><span>{formatINR(20500)}</span></div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}

export function WorkQueryPage() {
  const { user, data, apiCall, toast } = useApp();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    title: '', description: '', serviceId: 'SRV-MACH-001', category: 'Equipment', serviceType: 'Machine Maintenance', priority: 'Medium',
  });

  const mySite = user.assignedSites?.[0] || 'PERNE';
  const queries = data.workQueries.filter((q) => q.siteName === mySite);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await apiCall('/api/work-queries', 'POST', {
      ...form,
      siteName: mySite,
      status: 'Pending',
      reportedBy: user.name,
      createdAt: new Date().toISOString().split('T')[0],
    });
    setOpen(false);
    setForm({ title: '', description: '', serviceId: 'SRV-MACH-001', category: 'Equipment', serviceType: 'Machine Maintenance', priority: 'Medium' });
    toast('Work Query submitted!');
  };

  return (
    <Layout title="Work Query" subtitle={`Site: ${mySite} • Raise & Track Site Queries`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total Queries" value={queries.length} color="blue" />
        <KpiCard title="Pending" value={queries.filter((q) => q.status === 'Pending').length} color="amber" />
        <KpiCard title="In Progress" value={queries.filter((q) => q.status === 'In Progress').length} color="purple" />
        <KpiCard title="Resolved" value={queries.filter((q) => q.status === 'Resolved').length} color="green" />
      </div>

      <div className="flex justify-end mb-4">
        <button onClick={() => setOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
          <Plus className="w-4 h-4" /> New Query
        </button>
      </div>

      <div className="space-y-3">
        {queries.map((q) => (
          <div key={q.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap justify-between gap-3">
            <div>
              <p className="text-sm font-bold">{q.title} <span className="text-xs text-slate-400">({q.serviceId})</span></p>
              <p className="text-xs text-slate-500 mt-1">{q.description}</p>
              <p className="text-[11px] text-slate-400 mt-1">{q.category} • {q.serviceType} • Priority: {q.priority}</p>
            </div>
            <StatusBadge status={q.status} />
          </div>
        ))}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Create New Work Query" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Query Title *</label>
            <input required placeholder="Enter query title" className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          </div>
          <div>
            <label className="block font-semibold mb-1">Detailed Description *</label>
            <textarea required rows={3} placeholder="Describe the issue in detail..." className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Service ID/Name * (e.g. CLEAN001, WASTE001, SEC001, MAINT001)</label>
              <input required className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.serviceId} onChange={(e) => setForm({ ...form, serviceId: e.target.value })} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Category *</label>
              <select className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Equipment</option><option>Consumables</option><option>Housekeeping</option><option>Security</option><option>Safety</option><option>Other</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Service Type</label>
              <input className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.serviceType} onChange={(e) => setForm({ ...form, serviceType: e.target.value })} />
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority Level *</label>
              <select className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option>Low</option><option>Medium</option><option>High</option><option>Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Photos (max 5)</label>
            <input type="file" multiple accept="image/*" className="w-full text-xs" />
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setOpen(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Submit Query</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}

export function SupervisorTasksPage({ mode = 'my' }) {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const tasks = data.tasks.filter((t) =>
    mode === 'assigned' ? t.siteName === mySite && t.assignedBy === 'Super Admin' : t.siteName === mySite
  );

  const updateStatus = async (task, status) => {
    await apiCall(`/api/tasks/${task.id}`, 'PUT', { status, progress: status === 'Completed' ? 100 : 50 });
    toast(`Task marked ${status}`);
  };

  return (
    <Layout title={mode === 'assigned' ? 'Assigned Tasks (Super Admin)' : 'My Tasks'} subtitle={`Site: ${mySite}`}>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total" value={tasks.length} color="blue" />
        <KpiCard title="Done" value={tasks.filter((t) => t.status === 'Completed').length} color="green" />
        <KpiCard title="In Progress" value={tasks.filter((t) => t.status === 'In Progress').length} color="amber" />
        <KpiCard title="Pending" value={tasks.filter((t) => t.status === 'Pending').length} color="red" />
      </div>
      <div className="space-y-3">
        {tasks.map((t) => (
          <div key={t.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-sm font-bold">{t.title}</p>
              <p className="text-xs text-slate-500">{t.description}</p>
              <p className="text-[11px] text-slate-400 mt-1">Due: {t.endDate} • Priority: {t.priority} • By: {t.assignedBy}</p>
            </div>
            <div className="flex items-center gap-2">
              <StatusBadge status={t.status} />
              {t.status !== 'Completed' && (
                <button onClick={() => updateStatus(t, 'Completed')} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold">
                  Mark Done
                </button>
              )}
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}
