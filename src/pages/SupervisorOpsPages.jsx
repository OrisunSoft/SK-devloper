import React, { useState } from 'react';
import { Plus, Camera, Download, Printer, AlertTriangle, Sparkles, CheckCircle2, Wrench } from 'lucide-react';
import Layout from '../components/Layout';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { useApp, formatINR } from '../context/AppContext';

export function MachineStatusPage() {
  const { user, data, apiCall, toast } = useApp();
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const machines = (data.machines || []).filter(
    (m) => String(m.siteName || '').toLowerCase() === String(mySite).toLowerCase()
  );
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    name: '', model: '', manufacturer: '', serialNumber: '', department: 'Housekeeping',
    assignedTo: user.name || '', status: 'Operational', cost: '', quantity: 1, description: '',
  });

  const toggleStatus = async (m) => {
    const next = m.status === 'Operational' ? 'Maintenance' : 'Operational';
    await apiCall(`/api/machines/${m.id}`, 'PUT', { status: next });
    toast(`${m.name} marked ${next}`);
  };

  const handleAddMachine = async (e) => {
    e.preventDefault();
    await apiCall('/api/machines', 'POST', {
      ...form,
      siteName: mySite,
      cost: Number(form.cost || 0),
      quantity: Number(form.quantity || 1),
      purchaseDate: new Date().toISOString().split('T')[0],
    });
    setAddOpen(false);
    setForm({
      name: '', model: '', manufacturer: '', serialNumber: '', department: 'Housekeeping',
      assignedTo: user.name || '', status: 'Operational', cost: '', quantity: 1, description: '',
    });
    toast('Machine added!');
  };

  const operationalCount = machines.filter((m) => m.status === 'Operational').length;
  const maintenanceCount = machines.filter((m) => m.status !== 'Operational').length;

  return (
    <Layout title="Machine Status" subtitle={`Site: ${mySite} • Equipment Health`}>
      <div className="grid grid-cols-3 gap-3 mb-5">
        <KpiCard title="Total Machines" value={machines.length} color="blue" />
        <KpiCard title="Operational" value={operationalCount} color="green" />
        <KpiCard title="Maintenance" value={maintenanceCount} color="amber" />
      </div>

      <div className="flex justify-end mb-4">
        <button
          type="button"
          onClick={() => setAddOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm"
        >
          <Plus className="w-4 h-4" /> Add Machine
        </button>
      </div>

      {machines.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-8 text-center space-y-2">
          <Wrench className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">No machines assigned to {mySite} yet</p>
          <p className="text-xs text-slate-500">Click "Add Machine" above to register site equipment.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {machines.map((m) => (
            <div key={m.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-2.5">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="text-sm font-bold">{m.name}</h3>
                  <p className="text-xs text-slate-500">{[m.manufacturer, m.model, m.serialNumber].filter(Boolean).join(' • ') || 'Standard Unit'}</p>
                </div>
                <StatusBadge status={m.status} />
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-400 space-y-0.5">
                <p>Department: <span className="font-semibold text-slate-800 dark:text-slate-200">{m.department || 'Housekeeping'}</span></p>
                <p>Assigned: <span className="font-semibold text-slate-800 dark:text-slate-200">{m.assignedTo || 'Unassigned'}</span></p>
              </div>
              <button onClick={() => toggleStatus(m)} className="w-full py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                Toggle Status ({m.status === 'Operational' ? 'Mark Maintenance' : 'Mark Operational'})
              </button>
            </div>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add Machine — ${mySite}`}>
        <form onSubmit={handleAddMachine} className="space-y-3 text-xs">
          <input required placeholder="Machine Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          <div className="grid grid-cols-2 gap-2.5">
            <input placeholder="Model" value={form.model} onChange={(e) => setForm({ ...form, model: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input placeholder="Manufacturer" value={form.manufacturer} onChange={(e) => setForm({ ...form, manufacturer: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input placeholder="Serial Number" value={form.serialNumber} onChange={(e) => setForm({ ...form, serialNumber: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
            <input placeholder="Assigned To" value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">Save Machine</button>
        </form>
      </Modal>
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
  const { user, data } = useApp();
  const [month, setMonth] = useState('2026-12');
  const [slipPreview, setSlipPreview] = useState(null);
  const [staffSearch, setStaffSearch] = useState('');
  const [staffPage, setStaffPage] = useState(1);
  const mySite = user.assignedSites?.[0] || 'PERNE';
  const siteSlips = (data.sentSalarySlips || []).filter(
    (s) => String(s.siteName || '').toLowerCase() === String(mySite).toLowerCase()
  );
  const siteEmps = (data.employees || []).filter(
    (e) => String(e.siteName || '').toLowerCase() === String(mySite).toLowerCase() && e.status === 'Active'
  );

  // Merge active site employees and sent salary slips, always resolving real employee names
  const empLookup = new Map();
  for (const e of (data.employees || [])) {
    empLookup.set(String(e.id), e);
    if (e.employeeId) empLookup.set(String(e.employeeId), e);
  }
  const seenKeys = new Set();
  const allocatedRows = [];

  for (const emp of siteEmps) {
    const sent = siteSlips.find(
      (s) => String(s.employeeId) === String(emp.id) || String(s.empCode || s.employeeId) === String(emp.employeeId)
    );
    const struct = (data.salaryStructures || []).find(
      (st) => String(st.employeeId) === String(emp.id) || String(st.employeeId) === String(emp.employeeId)
    ) || {};
    const gross = Number(sent?.gross || struct.gross || emp.monthlySalary || 0);
    const ded = Number(sent?.deductions ?? (Number(struct.pf || 0) + Number(struct.esic || 0) + Number(struct.professionTax || 0) + Number(struct.mlwf || 0)));
    const netPay = Number(sent?.netPay ?? (gross - ded));
    const key = String(emp.employeeId || emp.id);
    seenKeys.add(key);
    allocatedRows.push({
      ...(sent || {}),
      id: emp.id,
      employeeId: emp.id,
      empCode: emp.employeeId,
      name: emp.name,
      employeeName: emp.name,
      siteName: emp.siteName,
      department: emp.department,
      role: emp.role,
      gross,
      netPay,
      slipStatus: sent ? 'Sent' : 'Ready',
    });
  }

  for (const s of siteSlips) {
    const emp = empLookup.get(String(s.employeeId)) || empLookup.get(String(s.empCode));
    const key = String(emp?.employeeId || s.empCode || s.employeeId || s.id);
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    const resolvedName = (emp?.name) || (s.employeeName && s.employeeName !== 'Employee' ? s.employeeName : `Employee #${s.empCode || s.employeeId}`);
    allocatedRows.push({
      ...s,
      id: s.id || key,
      employeeId: emp?.id || s.employeeId,
      empCode: emp?.employeeId || s.empCode || s.employeeId,
      name: resolvedName,
      employeeName: resolvedName,
      siteName: s.siteName || emp?.siteName || mySite,
      department: emp?.department || s.department || 'Housekeeping',
      role: emp?.role || s.role || 'Staff',
      gross: Number(s.gross || emp?.monthlySalary || 0),
      netPay: Number(s.netPay || s.gross || emp?.monthlySalary || 0),
      slipStatus: 'Sent',
    });
  }

  const q = staffSearch.trim().toLowerCase();
  const filteredRows = q
    ? allocatedRows.filter((r) =>
        String(r.name || '').toLowerCase().includes(q) ||
        String(r.empCode || '').toLowerCase().includes(q)
      )
    : allocatedRows;
  const pageSize = 20;
  const totalPages = Math.max(1, Math.ceil(filteredRows.length / pageSize));
  const safePage = Math.min(staffPage, totalPages);
  const pagedRows = filteredRows.slice((safePage - 1) * pageSize, safePage * pageSize);

  const openMySlipPdf = () => {
    setSlipPreview({
      employee: {
        name: user.name,
        employeeId: user.employeeId || '1',
        siteName: mySite,
        department: user.department || 'Operations',
        role: 'Supervisor',
        designation: 'HK SUPERVISOR',
        uanNumber: user.uanNumber || '',
        esicNumber: user.esicNumber || '',
        phone: user.phone || '—',
        email: user.email || '—',
        status: 'Active',
      },
      salaryData: {
        month,
        srNo: 1,
        paidDays: 31,
        gross: 11632,
        da: 3900,
        hra: 3883,
        otherAll: 2990,
        bonus: 1294,
        leaveEncash: 1122,
        ot: 0,
        arrears: 0,
        pf: 1800,
        esic: 116,
        professionTax: 200,
        mlwf: 0,
        advance: 0,
        uniformAndId: 0,
        fine: 0,
      },
    });
  };

  const openStaffSlipPdf = (item) => {
    const empRecord = (data.employees || []).find(
      (e) => e.id === item.employeeId || e.id === item.id || String(e.employeeId) === String(item.empCode || item.employeeId)
    ) || {};
    const struct = (data.salaryStructures || []).find(
      (st) => st.employeeId === (empRecord.id || item.employeeId || item.id) || String(st.employeeId) === String(empRecord.employeeId || item.empCode)
    ) || {};
    const mergedEmp = {
      ...empRecord,
      name: empRecord.name || item.employeeName || item.name,
      employeeId: empRecord.employeeId || item.empCode || item.employeeId,
      siteName: empRecord.siteName || item.siteName || mySite,
      department: empRecord.department || item.department || 'Housekeeping',
      role: empRecord.role || item.role || 'Staff',
      designation: empRecord.designation || item.designation || empRecord.role || item.role || 'Staff',
      bankName: empRecord.bankName || item.bankName,
      accountNumber: empRecord.accountNumber || item.accountNumber,
      ifscCode: empRecord.ifscCode || item.ifscCode,
      uanNumber: empRecord.uanNumber || item.uanNumber,
      esicNumber: empRecord.esicNumber || item.esicNumber,
      panNumber: empRecord.panNumber || item.panNumber,
      phone: empRecord.phone || item.phone,
      joiningDate: empRecord.joiningDate || item.joiningDate,
      status: empRecord.status || 'Active',
    };
    setSlipPreview({
      employee: mergedEmp,
      salaryData: {
        ...struct,
        ...item,
        month: item.month || month,
        gross: Number(item.gross || struct.gross || empRecord.monthlySalary || 0),
        hra: Number(item.hra ?? struct.hra ?? empRecord.hra ?? 0),
        cca: Number(item.cca ?? struct.cca ?? empRecord.conveyance ?? 0),
      },
    });
  };

  return (
    <Layout title="Salary Slip" subtitle="Download My Monthly Salary Slip & Allocated Staff Slips">
      <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-6 max-w-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm" />
          <button type="button" onClick={openMySlipPdf} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm">
            <Download className="w-4 h-4" /> Download My Salary Slip (PDF)
          </button>
        </div>

        <div className="border border-slate-900 dark:border-slate-700 rounded-lg p-4 bg-white text-slate-950 font-serif text-[11px] space-y-2">
          <div className="text-center text-[10px] font-medium">Wages Slip Rule 27(2) Maharashtra Minimum Wages Rules, 1963</div>
          <div className="flex items-center justify-between gap-3 border-b border-slate-900 pb-2">
            <div className="w-20 flex flex-col items-center justify-center shrink-0">
              <img src="/sk-logo.jpg" alt="SK Logo" className="h-14 sm:h-16 w-auto object-contain" />
              <span className="text-[7px] font-bold tracking-wider uppercase mt-0.5">ENTERPRISES</span>
            </div>
            <div className="flex-1 text-center">
              <h2 className="text-lg sm:text-xl font-extrabold tracking-wide">S K ENTERPRISES</h2>
              <p className="text-[10px]">Office No 505, Global Square, Deccan College Road, Yerwada, Pune 411006</p>
            </div>
            <div className="w-20 shrink-0 hidden sm:block" />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 border-b border-slate-900 pb-2 font-semibold">
            <p>MONTH : {month}</p>
            <p>SITE NAME : {String(mySite).toUpperCase()}</p>
            <p>SR.NO. : 1</p>
            <p>Name - {String(user.name || '').toUpperCase()}</p>
            <p>Designation - HK SUPERVISOR</p>
            <p>Paid Days : 31</p>
          </div>
          <div className="grid grid-cols-2 gap-4 pt-1">
            <div className="space-y-0.5">
              <p className="font-bold border-b border-slate-400 pb-0.5">EMOLUMENTS / EARNINGS</p>
              <div className="flex justify-between"><span>BASIC</span><span>11632</span></div>
              <div className="flex justify-between"><span>DA</span><span>3900</span></div>
              <div className="flex justify-between"><span>HRA</span><span>3883</span></div>
              <div className="flex justify-between"><span>OTHER</span><span>2990</span></div>
              <div className="flex justify-between"><span>BONUS</span><span>1294</span></div>
              <div className="flex justify-between"><span>LEAVE</span><span>1122</span></div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-900"><span>TOTAL</span><span>24821</span></div>
            </div>
            <div className="space-y-0.5">
              <p className="font-bold border-b border-slate-400 pb-0.5">DEDUCTIONS</p>
              <div className="flex justify-between"><span>PF</span><span>1800</span></div>
              <div className="flex justify-between"><span>ESIC</span><span>116</span></div>
              <div className="flex justify-between"><span>PT</span><span>200</span></div>
              <div className="flex justify-between"><span>MLWF / ADV / UNIFORM / FINE</span><span>-</span></div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-400"><span>TOTAL DEDUCTION</span><span>2116</span></div>
              <div className="flex justify-between font-bold pt-1 border-t border-slate-900"><span>NET PAYABLE</span><span>22705</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* Allocated Site Employees' Salary Slips */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto no-print">
        <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-bold">Allocated Staff Salary Slips — {mySite} ({filteredRows.length} Staff)</h3>
          <input
            type="text"
            value={staffSearch}
            onChange={(e) => { setStaffSearch(e.target.value); setStaffPage(1); }}
            placeholder="Search employee name or ID..."
            className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs w-56"
          />
        </div>
        <table className="w-full text-xs text-left">
          <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
            <tr><th className="px-3 py-2.5">Employee</th><th className="px-3 py-2.5">ID</th><th className="px-3 py-2.5">Gross</th><th className="px-3 py-2.5">Net Pay</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5 text-right">PDF Slip</th></tr>
          </thead>
          <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
            {pagedRows.map((item) => (
              <tr key={item.id}>
                <td className="px-3 py-2 font-bold">{item.name}</td>
                <td className="px-3 py-2">{item.empCode}</td>
                <td className="px-3 py-2">{formatINR(item.gross || 0)}</td>
                <td className="px-3 py-2 font-bold text-emerald-600">{formatINR(item.netPay || 0)}</td>
                <td className="px-3 py-2"><StatusBadge status={item.slipStatus} /></td>
                <td className="px-3 py-2 text-right">
                  <button
                    type="button"
                    onClick={() => openStaffSlipPdf(item)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-[11px] font-semibold"
                  >
                    <Download className="w-3.5 h-3.5" /> Download PDF
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {totalPages > 1 && (
          <div className="px-4 py-2.5 border-t border-gray-200 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500">Page {safePage} of {totalPages} ({filteredRows.length} staff)</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setStaffPage((p) => Math.max(1, p - 1))}
                className="px-2.5 py-1 rounded-lg border border-gray-300 dark:border-slate-700 disabled:opacity-40"
              >
                Prev
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setStaffPage((p) => Math.min(totalPages, p + 1))}
                className="px-2.5 py-1 rounded-lg border border-gray-300 dark:border-slate-700 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
      </div>
      <PrintPreviewModal
        open={Boolean(slipPreview)}
        onClose={() => setSlipPreview(null)}
        mode="salarySlip"
        employee={slipPreview?.employee}
        salaryData={slipPreview?.salaryData}
      />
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
  const [statusFilter, setStatusFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    department: user.department || 'Housekeeping',
    priority: 'Medium',
    endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
  });

  const siteTasks = (data.tasks || []).filter(
    (t) => String(t.siteName || '').toLowerCase() === String(mySite).toLowerCase()
  );
  const tasks = siteTasks.filter((t) =>
    mode === 'assigned'
      ? t.assignedByRole !== 'supervisor' && t.assignedBy !== user.name
      : true
  );
  const filtered = tasks.filter((t) => {
    const matchStatus = statusFilter === 'All' || t.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchSearch = !q ||
      String(t.title || '').toLowerCase().includes(q) ||
      String(t.description || '').toLowerCase().includes(q) ||
      String(t.assignedBy || '').toLowerCase().includes(q);
    return matchStatus && matchSearch;
  });

  const updateStatus = async (task, status) => {
    const progress = status === 'Completed' ? 100 : status === 'In Progress' ? 50 : 0;
    await apiCall(`/api/tasks/${task.id}`, 'PUT', { status, progress });
    toast(`Task marked ${status}`);
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();
    await apiCall('/api/tasks', 'POST', {
      ...form,
      siteName: mySite,
      status: 'Pending',
      progress: 0,
      assignedBy: user.name,
      assignedByRole: 'supervisor',
      assignedToRole: 'Supervisor',
      startDate: new Date().toISOString().split('T')[0],
    });
    setAddOpen(false);
    setForm({
      title: '',
      description: '',
      department: user.department || 'Housekeeping',
      priority: 'Medium',
      endDate: new Date(Date.now() + 86400000).toISOString().split('T')[0],
    });
    toast('Task added to My Tasks!');
  };

  return (
    <Layout
      title={mode === 'assigned' ? 'Assigned Tasks (Management)' : 'My Tasks'}
      subtitle={`Site: ${mySite} • ${mode === 'assigned' ? 'Tasks assigned by Super Admin / Admin / Manager' : 'Daily site & personal task checklist'}`}
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        <KpiCard title="Total" value={tasks.length} color="blue" />
        <KpiCard title="Done" value={tasks.filter((t) => t.status === 'Completed').length} color="green" />
        <KpiCard title="In Progress" value={tasks.filter((t) => t.status === 'In Progress').length} color="amber" />
        <KpiCard title="Pending" value={tasks.filter((t) => t.status === 'Pending').length} color="red" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex flex-wrap items-center gap-1.5">
          {['All', 'Pending', 'In Progress', 'Completed'].map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                statusFilter === st
                  ? 'bg-blue-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search tasks..."
            className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs w-44 sm:w-56"
          />
          {mode === 'my' && (
            <button
              type="button"
              onClick={() => setAddOpen(true)}
              className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <Plus className="w-3.5 h-3.5" /> Add Task
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-8 text-center space-y-2">
          <CheckCircle2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
            {tasks.length === 0 ? `No tasks found for ${mySite}` : 'No tasks match your filter'}
          </p>
          <p className="text-xs text-slate-500">
            {mode === 'my' ? 'Click "Add Task" to create a new site task.' : 'Tasks assigned by Super Admin, Admin, or Manager will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => (
            <div key={t.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-[220px] flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{t.title}</p>
                  {t.department && (
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-semibold">
                      {t.department}
                    </span>
                  )}
                </div>
                <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Due: {t.endDate || '—'} • Priority: {t.priority || 'Medium'} • Assigned By: {t.assignedBy || 'Super Admin'}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={t.status} />
                {t.status === 'Pending' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(t, 'In Progress')}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold"
                  >
                    Start
                  </button>
                )}
                {t.status !== 'Completed' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(t, 'Completed')}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                  >
                    Mark Done
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={addOpen} onClose={() => setAddOpen(false)} title={`Add My Task — ${mySite}`}>
        <form onSubmit={handleCreateTask} className="space-y-3 text-xs">
          <input
            required
            placeholder="Task Title *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <textarea
            rows={3}
            placeholder="Task Description / Instructions"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          />
          <div className="grid grid-cols-3 gap-2">
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option>Housekeeping</option>
              <option>Security</option>
              <option>Maintenance</option>
              <option>Waste Management</option>
            </select>
            <select
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option>High</option>
              <option>Medium</option>
              <option>Low</option>
            </select>
            <input
              type="date"
              value={form.endDate}
              onChange={(e) => setForm({ ...form, endDate: e.target.value })}
              className="px-2.5 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <button type="submit" className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold">
            Save Task
          </button>
        </form>
      </Modal>
    </Layout>
  );
}
