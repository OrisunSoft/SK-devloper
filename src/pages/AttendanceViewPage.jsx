import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Search, RefreshCw, Download, Printer, CheckCircle2, Eye, Cpu, ScanFace, LogOut } from 'lucide-react';
import Layout from '../components/Layout';
import FaceRecognitionModal from '../components/FaceRecognitionModal';
import { StatusBadge, Modal } from '../components/UI';
import { useApp, exportCSV } from '../context/AppContext';

export default function AttendanceViewPage() {
  const { user, data, apiCall, toast, refreshData } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const viewMode = params.get('view') || 'site';
  const serviceParam = params.get('service') || '';
  const modeParam = params.get('mode') || '';
  const initialDate = params.get('date') || new Date().toISOString().split('T')[0];

  const [date, setDate] = useState(initialDate);
  const [search, setSearch] = useState('');
  const [selectedSiteDetail, setSelectedSiteDetail] = useState(null);
  const [detailTab, setDetailTab] = useState('Employees');
  const [statusFilter, setStatusFilter] = useState('All');
  const [supMode, setSupMode] = useState(modeParam || 'daily');
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [manualModalOpen, setManualModalOpen] = useState(false);
  const [manualForm, setManualForm] = useState({
    date: '',
    siteName: '',
    employeeId: '',
    status: 'Present',
    checkIn: '09:00',
    checkOut: '18:00',
    hours: '9.0',
  });

  const formatTime12h = (t24) => {
    if (!t24) return '';
    if (/am|pm/i.test(t24)) return t24;
    const [hStr, mStr] = String(t24).split(':');
    const h = Number(hStr);
    const m = Number(mStr || 0);
    if (Number.isNaN(h)) return t24;
    const period = h >= 12 ? 'PM' : 'AM';
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
  };

  const calcShiftHours = (in24, out24) => {
    if (!in24 || !out24) return '';
    const [ih, im] = in24.split(':').map(Number);
    const [oh, om] = out24.split(':').map(Number);
    if ([ih, im, oh, om].some(Number.isNaN)) return '';
    let diffMin = (oh * 60 + om) - (ih * 60 + im);
    if (diffMin <= 0) diffMin += 24 * 60;
    return (diffMin / 60).toFixed(1);
  };

  const isSupervisor = user.role === 'supervisor';
  const mySite = user.assignedSites?.[0] || 'PERNE';

  const scopedSites = isSupervisor
    ? data.sites.filter((s) => s.name === mySite)
    : serviceParam
    ? data.sites.filter((s) => (s.services || []).includes(serviceParam))
    : data.sites;

  const filteredSites = scopedSites.filter((s) => s.name.toLowerCase().includes(search.toLowerCase()));

  const markStatus = async (empId, status, shift) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await apiCall('/api/attendance/mark', 'POST', {
      date,
      employeeId: empId,
      status,
      shift,
      checkIn: status === 'Present' ? nowTime : '',
      checkOut: '',
    });
    toast(`Marked ${status}`);
  };

  const markCheckOut = async (empId, shift) => {
    const nowTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    await apiCall('/api/attendance/mark', 'POST', {
      date,
      employeeId: empId,
      status: 'Present',
      shift,
      checkOut: nowTime,
      hours: '8.0',
    });
    toast(`Checked out at ${nowTime}`);
  };

  // Supervisor direct attendance table view
  const openManualModal = (defaultSiteName) => {
    const targetSite = defaultSiteName || mySite;
    const firstEmp = data.employees.find(
      (e) => String(e.siteName || '').toLowerCase() === String(targetSite).toLowerCase() && e.status === 'Active'
    );
    setManualForm((prev) => ({
      ...prev,
      date,
      siteName: targetSite,
      employeeId: firstEmp?.id || '',
    }));
    setManualModalOpen(true);
  };

  const manualSiteOptions = isSupervisor
    ? (user.assignedSites?.length ? user.assignedSites : [mySite]).map((name) => ({ id: name, name }))
    : filteredSites;

  const manualModalElement = (
    <Modal open={manualModalOpen} onClose={() => setManualModalOpen(false)} title={`Manual Attendance — ${manualForm.date || date}`}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!manualForm.employeeId) { toast('Please select an employee', 'error'); return; }
          await apiCall('/api/attendance/mark', 'POST', {
            date: manualForm.date || date,
            employeeId: manualForm.employeeId,
            status: manualForm.status,
            checkIn: manualForm.status === 'Present' || manualForm.status === 'Half Day' ? formatTime12h(manualForm.checkIn) : '',
            checkOut: manualForm.status === 'Present' || manualForm.status === 'Half Day' ? formatTime12h(manualForm.checkOut) : '',
            hours: manualForm.status === 'Present' ? manualForm.hours : manualForm.status === 'Half Day' ? (manualForm.hours || '4.0') : '0',
          });
          toast('Manual attendance saved!');
          setManualModalOpen(false);
        }}
        className="space-y-3 text-xs"
      >
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Date</label>
            <input
              type="date"
              value={manualForm.date || date}
              onChange={(e) => setManualForm({ ...manualForm, date: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Site</label>
            <select
              value={manualForm.siteName}
              onChange={(e) => {
                const sName = e.target.value;
                const firstEmp = data.employees.find(
                  (emp) => String(emp.siteName || '').toLowerCase() === String(sName).toLowerCase() && emp.status === 'Active'
                );
                setManualForm({ ...manualForm, siteName: sName, employeeId: firstEmp?.id || '' });
              }}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {manualSiteOptions.map((s) => <option key={s.id} value={s.name}>{s.name}</option>)}
            </select>
          </div>
        </div>
        <div>
          <label className="block font-semibold mb-1">Employee</label>
          <select
            required
            value={manualForm.employeeId}
            onChange={(e) => setManualForm({ ...manualForm, employeeId: e.target.value })}
            className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
          >
            <option value="">Select Employee *</option>
            {data.employees
              .filter(
                (emp) =>
                  String(emp.siteName || '').toLowerCase() === String(manualForm.siteName || mySite).toLowerCase() &&
                  emp.status === 'Active'
              )
              .map((emp) => <option key={emp.id} value={emp.id}>{emp.name} ({emp.employeeId})</option>)}
          </select>
        </div>
        {(manualForm.status === 'Present' || manualForm.status === 'Half Day') && (
          <div className="space-y-1.5">
            <label className="block font-semibold text-slate-600 dark:text-slate-300">Quick Shift Time</label>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Morning (8AM–5PM)', inT: '08:00', outT: '17:00', hrs: '9.0', st: 'Present' },
                { label: 'General (9AM–6PM)', inT: '09:00', outT: '18:00', hrs: '9.0', st: 'Present' },
                { label: 'Night (10PM–6AM)', inT: '22:00', outT: '06:00', hrs: '8.0', st: 'Present' },
                { label: 'Half Day (8AM–12PM)', inT: '08:00', outT: '12:00', hrs: '4.0', st: 'Half Day' },
                { label: 'Check-In Only (Now)', inT: new Date().toTimeString().slice(0, 5), outT: '', hrs: '8.0', st: 'Present' },
              ].map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => setManualForm({ ...manualForm, checkIn: p.inT, checkOut: p.outT, hours: p.hrs, status: p.st })}
                  className="px-2.5 py-1 rounded-lg border border-blue-200 bg-blue-50 hover:bg-blue-100 text-blue-700 text-[11px] font-semibold"
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block font-semibold mb-1">Status</label>
            <select
              value={manualForm.status}
              onChange={(e) => setManualForm({ ...manualForm, status: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              <option>Present</option><option>Absent</option><option>Weekly Off</option><option>Half Day</option>
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Hours</label>
            <input value={manualForm.hours} onChange={(e) => setManualForm({ ...manualForm, hours: e.target.value })} className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" />
          </div>
          <div>
            <label className="block font-semibold mb-1">Check-In Time</label>
            <input
              type="time"
              value={manualForm.checkIn}
              onChange={(e) => {
                const nextIn = e.target.value;
                const autoH = calcShiftHours(nextIn, manualForm.checkOut);
                setManualForm({ ...manualForm, checkIn: nextIn, ...(autoH ? { hours: autoH } : {}) });
              }}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Check-Out Time</label>
            <input
              type="time"
              value={manualForm.checkOut}
              onChange={(e) => {
                const nextOut = e.target.value;
                const autoH = calcShiftHours(manualForm.checkIn, nextOut);
                setManualForm({ ...manualForm, checkOut: nextOut, ...(autoH ? { hours: autoH } : {}) });
              }}
              className="w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={() => setManualModalOpen(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Mark Attendance</button>
        </div>
      </form>
    </Modal>
  );

  if (isSupervisor) {
    const siteEmps = data.employees.filter((e) => e.siteName === mySite && e.status === 'Active');
    const attRows = siteEmps.map((emp) => {
      const rec = data.attendance.find((a) => a.date === date && a.employeeId === emp.id);
      return { emp, rec };
    });

    const filteredRows = attRows.filter(({ emp, rec }) => {
      if (search && !emp.name.toLowerCase().includes(search.toLowerCase()) && !String(emp.employeeId).toLowerCase().includes(search.toLowerCase())) {
        return false;
      }
      const st = rec?.status || 'Pending';
      if (statusFilter !== 'All' && st !== statusFilter) return false;
      return true;
    });

    const counts = {
      P: attRows.filter((r) => r.rec?.status === 'Present').length,
      A: attRows.filter((r) => r.rec?.status === 'Absent').length,
      WO: attRows.filter((r) => r.rec?.status === 'Weekly Off').length,
    };

    return (
      <Layout
        title={supMode === 'weekly-off' ? 'Mark Weekly Off' : supMode === 'assign-shift' ? 'Assign Shifts' : `Attendance — ${mySite}`}
        subtitle={`P: ${counts.P} • A: ${counts.A} • WO: ${counts.WO}`}
      >
        {/* Mode Tabs & Face Match Button */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-3 sm:p-4 mb-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: 'daily', label: 'Daily Attendance' },
                { key: 'weekly-off', label: 'Mark Weekly Off' },
                { key: 'assign-shift', label: 'Assign Shifts' },
              ].map((m) => (
                <button
                  key={m.key}
                  onClick={() => setSupMode(m.key)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${supMode === m.key ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                >
                  {m.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openManualModal(mySite)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
              >
                <CheckCircle2 className="w-4 h-4" /> Manual Attendance
              </button>
              <button
                type="button"
                onClick={() => setFaceModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
              >
                <ScanFace className="w-4 h-4" /> Face Match Attendance
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search staff..." className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs">
                <option value="All">All Status</option>
                <option value="Present">Present</option>
                <option value="Weekly Off">Weekly Off</option>
                <option value="Absent">Absent</option>
                <option value="Pending">Pending</option>
              </select>
            </div>
            <button
              onClick={() =>
                exportCSV(
                  `attendance_${mySite}_${date}.csv`,
                  filteredRows.map((r, i) => ({
                    '#': i + 1,
                    Employee: r.emp.name,
                    Department: r.emp.department,
                    Shift: r.rec?.shift || r.emp.shift,
                    In: r.rec?.checkIn || '-',
                    Out: r.rec?.checkOut || '-',
                    Status: r.rec?.status || 'Pending',
                  }))
                )
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Employee</th>
                <th className="px-3 py-2.5">Face</th>
                <th className="px-3 py-2.5">Shift</th>
                <th className="px-3 py-2.5">In / Out</th>
                <th className="px-3 py-2.5">Hours</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {filteredRows.map(({ emp, rec }, idx) => (
                <tr key={emp.id}>
                  <td className="px-3 py-2.5">{idx + 1}</td>
                  <td className="px-3 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="w-7 h-7 rounded-full bg-blue-600 text-white font-bold flex items-center justify-center text-[10px] overflow-hidden shrink-0">
                        {emp.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : emp.name.slice(0, 2)}
                      </div>
                      <div>
                        <p className="font-bold">{emp.name}</p>
                        <p className="text-[10px] text-slate-400">{emp.employeeId} • {emp.department}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${emp.faceRegistered ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                      {emp.faceRegistered ? 'Verified' : 'Unreg.'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5">
                    {supMode === 'assign-shift' ? (
                      <select
                        value={rec?.shift || emp.shift}
                        onChange={(e) => markStatus(emp.id, rec?.status || 'Present', e.target.value)}
                        className="px-2 py-1 rounded border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                      >
                        <option>Morning Shift</option>
                        <option>General Shift</option>
                        <option>Night Shift</option>
                      </select>
                    ) : (
                      rec?.shift || emp.shift
                    )}
                  </td>
                  <td className="px-3 py-2.5">{rec?.checkIn || '-'} / {rec?.checkOut || '-'}</td>
                  <td className="px-3 py-2.5">{rec?.hours || '0'}h</td>
                  <td className="px-3 py-2.5"><StatusBadge status={rec?.status || 'Pending'} /></td>
                  <td className="px-3 py-2.5">
                    <div className="flex gap-1">
                      <button onClick={() => markStatus(emp.id, 'Present', emp.shift)} className="px-2 py-1 rounded bg-emerald-600 text-white text-[11px] font-semibold">P</button>
                      <button onClick={() => markStatus(emp.id, 'Weekly Off', emp.shift)} className="px-2 py-1 rounded bg-amber-500 text-white text-[11px] font-semibold">WO</button>
                      <button onClick={() => markStatus(emp.id, 'Absent', emp.shift)} className="px-2 py-1 rounded bg-red-600 text-white text-[11px] font-semibold">A</button>
                      {rec?.status === 'Present' && rec?.checkIn && !rec?.checkOut && (
                        <button onClick={() => markCheckOut(emp.id, emp.shift)} className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold inline-flex items-center gap-0.5" title="Check Out">
                          <LogOut className="w-3 h-3" /> Out
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <FaceRecognitionModal
          open={faceModalOpen}
          onClose={() => setFaceModalOpen(false)}
          siteName={mySite}
          date={date}
        />
        {manualModalElement}
      </Layout>
    );
  }

  return (
    <Layout
      title={serviceParam ? `Service Attendance — ${serviceParam}` : 'Site-wise Attendance Overview'}
      subtitle={`Date: ${date} • ${filteredSites.length} Sites`}
    >
      {/* Header Controls */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search sites..." className="pl-8 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openManualModal(selectedSiteDetail?.name || filteredSites[0]?.name || mySite)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
          >
            <CheckCircle2 className="w-4 h-4" /> Manual Attendance
          </button>
          <button
            onClick={() => setFaceModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
          >
            <ScanFace className="w-4 h-4" /> Face Match Attendance
          </button>
          <button onClick={() => { refreshData(); toast('Attendance data refreshed'); }} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
            <RefreshCw className="w-3.5 h-3.5" /> Refresh Data
          </button>
        </div>
      </div>

      {/* Site Cards or Service Table */}
      {viewMode === 'service' ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
              <tr>
                <th className="px-3 py-2.5">#</th>
                <th className="px-3 py-2.5">Site Name</th>
                <th className="px-3 py-2.5">Daily Req</th>
                <th className="px-3 py-2.5">Present</th>
                <th className="px-3 py-2.5">WO</th>
                <th className="px-3 py-2.5">Absent</th>
                <th className="px-3 py-2.5">Rate</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
              {filteredSites.map((s, idx) => {
                const req = Object.values(s.deployment || {}).reduce((a, b) => a + Number(b || 0), 0);
                const recs = data.attendance.filter((a) => a.date === date && a.siteName === s.name);
                const present = recs.filter((r) => r.status === 'Present').length;
                const wo = recs.filter((r) => r.status === 'Weekly Off').length;
                const absent = recs.filter((r) => r.status === 'Absent').length;
                const rate = recs.length ? Math.round((present / recs.length) * 100) : 0;
                return (
                  <tr key={s.id}>
                    <td className="px-3 py-2.5">{idx + 1}</td>
                    <td className="px-3 py-2.5 font-bold">{s.name}</td>
                    <td className="px-3 py-2.5 bg-blue-50/70 text-blue-800 font-semibold">{req}</td>
                    <td className="px-3 py-2.5 bg-green-50/70 text-green-800 font-semibold">{present}</td>
                    <td className="px-3 py-2.5 bg-purple-50/70 text-purple-800 font-semibold">{wo}</td>
                    <td className="px-3 py-2.5 bg-red-50/70 text-red-800 font-semibold">{absent}</td>
                    <td className="px-3 py-2.5 font-bold">{rate}%</td>
                    <td className="px-3 py-2.5"><StatusBadge status={rate >= 70 ? 'Excellent' : 'Poor'} /></td>
                    <td className="px-3 py-2.5">
                      <button onClick={() => setSelectedSiteDetail(s)} className="px-2.5 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold">View</button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredSites.map((s) => {
            const req = Object.values(s.deployment || {}).reduce((a, b) => a + Number(b || 0), 0);
            const recs = data.attendance.filter((a) => a.date === date && a.siteName === s.name);
            const present = recs.filter((r) => r.status === 'Present').length;
            const absent = recs.filter((r) => r.status === 'Absent').length;
            const rate = recs.length ? Math.round((present / recs.length) * 100) : 0;
            return (
              <div key={s.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 shadow-sm">
                <div className="flex items-start justify-between mb-3">
                  <div>
                    <h3 className="text-sm font-bold">{s.name}</h3>
                    <p className="text-xs text-slate-500">{s.clientName}</p>
                  </div>
                  <StatusBadge status={rate >= 70 ? 'Excellent' : 'Poor'} />
                </div>
                <div className="grid grid-cols-4 gap-2 text-center text-xs mb-3">
                  <div className="p-2 rounded-lg bg-blue-50 text-blue-800"><p className="text-[10px]">Daily Req</p><p className="font-bold">{req}</p></div>
                  <div className="p-2 rounded-lg bg-green-50 text-green-800"><p className="text-[10px]">Present</p><p className="font-bold">{present}</p></div>
                  <div className="p-2 rounded-lg bg-red-50 text-red-800"><p className="text-[10px]">Absent</p><p className="font-bold">{absent}</p></div>
                  <div className="p-2 rounded-lg bg-slate-100 text-slate-800"><p className="text-[10px]">Rate %</p><p className="font-bold">{rate}%</p></div>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setSelectedSiteDetail(s)} className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold">
                    <Eye className="w-3.5 h-3.5" /> Details
                  </button>
                  <button onClick={() => { setSelectedSiteDetail(s); setDetailTab('Machines'); }} className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold">
                    <Cpu className="w-3.5 h-3.5" /> Machines
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Site Details 7-Subtab Modal */}
      <Modal
        open={Boolean(selectedSiteDetail)}
        onClose={() => setSelectedSiteDetail(null)}
        title={`Site Details — ${selectedSiteDetail?.name}`}
        subtitle={`Date: ${date}`}
        maxWidth="max-w-5xl"
      >
        {selectedSiteDetail && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {['Employees', 'Machines', 'Grooming', 'Incidents', 'Cleaning Photos', 'Shift', 'Training'].map((t) => (
                  <button
                    key={t}
                    onClick={() => setDetailTab(t)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${detailTab === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <button onClick={() => window.print()} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold">
                  <Printer className="w-3.5 h-3.5" /> Print Full Month
                </button>
                <button
                  onClick={() => exportCSV(`${selectedSiteDetail.name}_attendance.csv`, data.attendance.filter((a) => a.siteName === selectedSiteDetail.name))}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                >
                  <Download className="w-3.5 h-3.5" /> Export
                </button>
              </div>
            </div>

            {detailTab === 'Employees' && (
              <>
                <div className="flex gap-2">
                  {['All', 'Present', 'Weekly Off', 'Absent'].map((st) => (
                    <button key={st} onClick={() => setStatusFilter(st)} className={`px-3 py-1 rounded-full text-xs font-semibold ${statusFilter === st ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>
                      {st}
                    </button>
                  ))}
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800 uppercase">
                      <tr>
                        <th className="px-3 py-2">Emp ID</th>
                        <th className="px-3 py-2">Name</th>
                        <th className="px-3 py-2">Department</th>
                        <th className="px-3 py-2">Shift</th>
                        <th className="px-3 py-2">Check In</th>
                        <th className="px-3 py-2">Check Out</th>
                        <th className="px-3 py-2">Hours</th>
                        <th className="px-3 py-2">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                      {data.attendance
                        .filter((a) => a.siteName === selectedSiteDetail.name && a.date === date && (statusFilter === 'All' || a.status === statusFilter))
                        .map((a) => (
                          <tr key={a.id}>
                            <td className="px-3 py-2">{a.empCode}</td>
                            <td className="px-3 py-2 font-bold">{a.employeeName}</td>
                            <td className="px-3 py-2">{a.department}</td>
                            <td className="px-3 py-2">{a.shift}</td>
                            <td className="px-3 py-2">{a.checkIn || '-'}</td>
                            <td className="px-3 py-2">{a.checkOut || '-'}</td>
                            <td className="px-3 py-2">{a.hours}</td>
                            <td className="px-3 py-2"><StatusBadge status={a.status} /></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}

            {detailTab === 'Machines' && (
              <div className="space-y-2">
                {data.machines.filter((m) => m.siteName === selectedSiteDetail.name).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No machines assigned to {selectedSiteDetail.name}.</p>
                ) : data.machines.filter((m) => m.siteName === selectedSiteDetail.name).map((m) => (
                  <div key={m.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                    <div><p className="font-bold">{m.name} ({m.model})</p><p className="text-slate-500">Assigned: {m.assignedTo}</p></div>
                    <StatusBadge status={m.status} />
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Grooming' && (
              <div className="space-y-2">
                {data.groomingRecords.filter((g) => g.siteName === selectedSiteDetail.name).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No grooming records for {selectedSiteDetail.name}.</p>
                ) : data.groomingRecords.filter((g) => g.siteName === selectedSiteDetail.name).map((g) => (
                  <div key={g.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                    <div><p className="font-bold">{g.employeeName}</p><p className="text-slate-500">Uniform: {g.uniform} • ID: {g.idCard} • Shoes: {g.shoes}</p></div>
                    <StatusBadge status={g.status} />
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Incidents' && (
              <div className="space-y-2">
                {data.incidents.filter((i) => i.siteName === selectedSiteDetail.name).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No incidents reported at {selectedSiteDetail.name}.</p>
                ) : data.incidents.filter((i) => i.siteName === selectedSiteDetail.name).map((i) => (
                  <div key={i.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                    <div><p className="font-bold">{i.category}</p><p className="text-slate-500">{i.description}</p></div>
                    <StatusBadge status={i.status} />
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Cleaning Photos' && (
              <div className="space-y-2">
                {data.cleaningPhotos.filter((c) => c.siteName === selectedSiteDetail.name).length === 0 ? (
                  <p className="text-xs text-slate-500 py-4 text-center">No cleaning photos uploaded for {selectedSiteDetail.name}.</p>
                ) : data.cleaningPhotos.filter((c) => c.siteName === selectedSiteDetail.name).map((c) => (
                  <div key={c.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 text-xs">
                    <p className="font-bold">{c.area} ({c.date})</p>
                    <p className="text-slate-500">{c.caption} — by {c.uploadedBy}</p>
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Shift' && (
              <div className="space-y-2">
                {(selectedSiteDetail.shifts || []).map((sh) => (
                  <div key={sh.name} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between text-xs">
                    <span className="font-bold">{sh.name}</span>
                    <span>{sh.start} — {sh.end}</span>
                  </div>
                ))}
              </div>
            )}

            {detailTab === 'Training' && (
              <div className="space-y-2">
                {data.trainings.filter((t) => t.siteName === selectedSiteDetail.name).map((t) => (
                  <div key={t.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                    <div><p className="font-bold">{t.title} ({t.kind})</p><p className="text-slate-500">{t.date} {t.time} • {t.attendees} attendees</p></div>
                    <StatusBadge status={t.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </Modal>

      <FaceRecognitionModal
        open={faceModalOpen}
        onClose={() => setFaceModalOpen(false)}
        siteName={selectedSiteDetail?.name || filteredSites[0]?.name || mySite}
        date={date}
      />

      {manualModalElement}
    </Layout>
  );
}
