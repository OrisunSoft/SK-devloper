import React, { useState } from 'react';
import { Plus, RefreshCw, Search, Eye, Edit2, Trash2, Power, Calendar, CheckCircle2, ChevronLeft, ChevronRight, Download } from 'lucide-react';
import Layout from '../components/Layout';
import DateRangeCalendar from '../components/DateRangeCalendar';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR, exportCSV } from '../context/AppContext';

export default function OperationsPage({ initialTab = 'Assign Task', managerAssignOnly = false }) {
  const { user, data, apiCall, toast, refreshData } = useApp();
  const isManager = user.role === 'manager';
  const isSupervisor = user.role === 'supervisor';
  const mySite = user.assignedSites?.[0] || 'PERNE';

  const [siteFilter, setSiteFilter] = useState(isSupervisor ? mySite : 'All Sites');
  const [tab, setTab] = useState(initialTab);
  const [taskModal, setTaskModal] = useState(false);
  const [siteModal, setSiteModal] = useState(false);
  const [viewSite, setViewSite] = useState(null);
  const [editingSite, setEditingSite] = useState(null);
  const [trainingModal, setTrainingModal] = useState(null); // 'Training' | 'Briefing' | null
  const [search, setSearch] = useState('');
  const [rosterView, setRosterView] = useState('Weekly');
  const [rosterStartDate, setRosterStartDate] = useState(new Date().toISOString().split('T')[0]);
  const [rosterEndDate, setRosterEndDate] = useState('');
  const [rosterDateOpen, setRosterDateOpen] = useState(false);
  const [rosterStatusFilter, setRosterStatusFilter] = useState('All');
  const [rosterSearch, setRosterSearch] = useState('');

  const [taskForm, setTaskForm] = useState({
    siteName: isSupervisor ? mySite : data.sites[0]?.name || 'PERNE',
    title: '', type: 'Routine', priority: 'Medium', description: '',
    startDate: new Date().toISOString().split('T')[0],
    endDate: new Date().toISOString().split('T')[0],
    dueDateTime: '',
    selectedSupervisors: [],
  });

  const [siteForm, setSiteForm] = useState({
    name: '', clientName: '', location: '', areaSqft: '', contractValue: '', contractEndDate: '',
    lat: '18.5204', lng: '73.8567', radius: '200',
    services: ['Housekeeping'],
    shifts: [{ name: 'General Shift', start: '09:00', end: '18:00' }],
    deployment: { Housekeeping: 4, Security: 2, 'Waste Management': 1, 'Parking Management': 0, Consumables: 0, Technician: 1, Supervisor: 1, Other: 0 },
  });

  const [trnForm, setTrnForm] = useState({
    title: '', type: 'Safety Training', siteName: isSupervisor ? mySite : data.sites[0]?.name || 'PERNE',
    department: 'All Departments', trainer: user.name, date: new Date().toISOString().split('T')[0],
    time: '09:30', duration: '2 hours', maxAttendees: 20, location: '', description: '',
    objectives: [''], attachments: [],
  });

  const [briefForm, setBriefForm] = useState({
    date: new Date().toISOString().split('T')[0], time: '09:00', shift: 'morning',
    conductedBy: user.name, siteName: isSupervisor ? mySite : data.sites[0]?.name || 'PERNE',
    department: 'All Departments', attendees: 0,
    topics: [''], keyPoints: [''], notes: '', actionItems: [''], attachments: [],
  });

  const scopedSites = isManager
    ? data.sites.filter((s) => (user.assignedSites || []).includes(s.name))
    : isSupervisor
    ? data.sites.filter((s) => s.name === mySite)
    : data.sites;

  const filteredTasks = data.tasks.filter((t) => {
    if (siteFilter !== 'All Sites' && t.siteName !== siteFilter) return false;
    if (isManager && managerAssignOnly && !(user.assignedSites || []).includes(t.siteName)) return false;
    if (search && !t.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const handleAssignTask = async (e) => {
    e.preventDefault();
    await apiCall('/api/tasks', 'POST', {
      ...taskForm,
      status: 'Pending',
      assignedBy: user.role === 'manager' ? user.name : 'Super Admin',
      assignedToRole: 'Supervisor',
      staffCount: 4,
      progress: 0,
    });
    setTaskModal(false);
    setTaskForm({ ...taskForm, title: '', description: '' });
    toast('Task assigned!');
  };

  const handleCreateSite = async (e) => {
    e.preventDefault();
    if (editingSite) {
      await apiCall(`/api/sites/${editingSite.id}`, 'PUT', {
        ...siteForm,
        areaSqft: Number(siteForm.areaSqft || 0),
        contractValue: Number(siteForm.contractValue || 0),
      });
      setEditingSite(null);
      setSiteModal(false);
      toast('Site updated!');
      return;
    }
    await apiCall('/api/sites', 'POST', {
      ...siteForm,
      areaSqft: Number(siteForm.areaSqft || 0),
      contractValue: Number(siteForm.contractValue || 0),
      shifts: siteForm.shifts?.length ? siteForm.shifts : [{ name: 'General Shift', start: '09:00', end: '18:00' }],
      deployment: siteForm.deployment || { Housekeeping: 4, Security: 2, Supervisor: 1 },
      managerReq: Number(siteForm.managerReq ?? 1),
      supervisorReq: Number(siteForm.supervisorReq ?? 1),
      status: 'Active',
    });
    setSiteModal(false);
    toast('Site added!');
  };

  const handleCreateTraining = async (e) => {
    e.preventDefault();
    if (trainingModal === 'Training') {
      await apiCall('/api/trainings', 'POST', {
        ...trnForm,
        kind: 'Training',
        attendees: Number(trnForm.maxAttendees || 20),
        notes: trnForm.description || trnForm.objectives.filter(Boolean).join('; '),
        status: 'Scheduled',
      });
    } else {
      await apiCall('/api/trainings', 'POST', {
        ...briefForm,
        kind: 'Briefing',
        title: briefForm.topics.filter(Boolean)[0] || `${briefForm.shift} Shift Briefing`,
        trainer: briefForm.conductedBy,
        attendees: Number(briefForm.attendees || 0),
        status: 'Scheduled',
      });
    }
    setTrainingModal(null);
    toast(`${trainingModal} scheduled!`);
  };

  const toggleSiteStatus = async (s) => {
    const next = s.status === 'Active' ? 'Inactive' : 'Active';
    await apiCall(`/api/sites/${s.id}`, 'PUT', { status: next });
    toast(`${s.name} is now ${next}`);
  };

  const deleteSite = async (id) => {
    await apiCall(`/api/sites/${id}`, 'DELETE');
    toast('Site deleted');
  };

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  // Manager Operations & Assign Task view with site staffing cards and supervisor assignment
  if (isManager && initialTab === 'Assign Task') {
    return (
      <Layout title="Manager Operations" subtitle="Site Staffing Health & Task Overview">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-5">
          <KpiCard title="Assigned Sites" value={scopedSites.length} color="blue" />
          <KpiCard title="Active Tasks" value={filteredTasks.filter((t) => t.status !== 'Completed').length} color="amber" />
          <KpiCard title="Completed Tasks" value={filteredTasks.filter((t) => t.status === 'Completed').length} color="green" />
        </div>

        <h3 className="text-sm font-bold mb-3">Site Staffing Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          {scopedSites.map((s) => {
            const mgrCount = data.users.filter((u) => u.role === 'manager' && (u.assignedSites || []).includes(s.name)).length;
            const supCount = data.users.filter((u) => u.role === 'supervisor' && (u.assignedSites || []).includes(s.name)).length;
            const needSup = Math.max(0, (s.supervisorReq || 1) - supCount);
            return (
              <div key={s.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-bold text-sm">{s.name}</p>
                    <p className="text-xs text-slate-500">{s.location}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold ${needSup === 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                    {needSup === 0 ? <><CheckCircle2 className="w-3 h-3" /> Staffed</> : `Need ${needSup} Sup`}
                  </span>
                </div>
                <div className="flex gap-3 text-xs text-slate-600 dark:text-slate-300 mt-2">
                  <span>Managers: <strong>{mgrCount}/{s.managerReq || 1}</strong></span>
                  <span>Supervisors: <strong>{supCount}/{s.supervisorReq || 1}</strong></span>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-sm font-bold">Tasks in Your Sites</h3>
            <button onClick={() => setTaskModal(true)} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Assign Task
            </button>
          </div>
          <div className="space-y-2.5">
            {filteredTasks.map((t) => (
              <div key={t.id} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold">{t.title}</p>
                  <p className="text-slate-500">{t.siteName} • Due: {t.endDate} • Priority: {t.priority}</p>
                </div>
                <StatusBadge status={t.status} />
              </div>
            ))}
          </div>
        </div>

        <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign Task to Supervisors" maxWidth="max-w-2xl">
          <form onSubmit={handleAssignTask} className="space-y-3 text-xs">
            <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300 font-semibold">
              Manager Task Assignment — Select site and supervisors to assign this task.
            </div>
            <div>
              <label className="block font-semibold mb-1">Select Your Site *</label>
              <select className={inputCls} value={taskForm.siteName} onChange={(e) => setTaskForm({ ...taskForm, siteName: e.target.value, selectedSupervisors: [] })}>
                {scopedSites.map((s) => <option key={s.id} value={s.name}>{s.name} ({s.clientName || 'No Client'})</option>)}
              </select>
            </div>
            <input required placeholder="Task Title *" className={inputCls} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
            <div className="grid grid-cols-2 gap-3">
              <select className={inputCls} value={taskForm.type} onChange={(e) => setTaskForm({ ...taskForm, type: e.target.value })}>
                {['Routine', 'Inspection', 'Maintenance', 'Training', 'Audit', 'Emergency', 'Safety Check', 'Other'].map((o) => <option key={o}>{o}</option>)}
              </select>
              <select className={inputCls} value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                <option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
            <textarea required rows={3} placeholder="Enter detailed task description *" className={inputCls} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div><label className="block font-semibold mb-1">Start Date *</label><input required type="date" className={inputCls} value={taskForm.startDate} onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">End Date *</label><input required type="date" className={inputCls} value={taskForm.endDate} onChange={(e) => setTaskForm({ ...taskForm, endDate: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Due Date &amp; Time *</label><input required type="datetime-local" className={inputCls} value={taskForm.dueDateTime} onChange={(e) => setTaskForm({ ...taskForm, dueDateTime: e.target.value })} /></div>
            </div>
            <div>
              <label className="block font-semibold mb-1">Select Supervisors ({taskForm.selectedSupervisors.length} selected)</label>
              <div className="flex flex-wrap gap-2">
                {data.users.filter((u) => u.role === 'supervisor' && (u.assignedSites || []).includes(taskForm.siteName)).map((sup) => (
                  <label key={sup.id} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={taskForm.selectedSupervisors.includes(sup.id)}
                      onChange={(e) => {
                        const next = e.target.checked
                          ? [...taskForm.selectedSupervisors, sup.id]
                          : taskForm.selectedSupervisors.filter((x) => x !== sup.id);
                        setTaskForm({ ...taskForm, selectedSupervisors: next });
                      }}
                    />
                    <span>{sup.name}</span>
                  </label>
                ))}
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Assign to {taskForm.selectedSupervisors.length || 1} Supervisor(s)</button>
            </div>
          </form>
        </Modal>
      </Layout>
    );
  }

  return (
    <Layout
      title={isSupervisor ? `${tab} — ${mySite}` : 'Operations Management'}
      subtitle="Tasks, Sites, Training & Briefing, Roster & Work Queries"
    >
      {/* Top Bar */}
      {!isSupervisor && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['Assign Task', 'Sites', 'Training & Briefing', 'Roster', 'Alerts & Issues'].map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                  tab === t ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}>
              <option>All Sites</option>
              {data.sites.map((s) => <option key={s.id}>{s.name}</option>)}
            </select>
            <button onClick={() => { refreshData(); toast('Refreshed'); }} className="p-2 rounded-lg border border-gray-300 dark:border-slate-700">
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* TAB 1: Assign Task */}
      {tab === 'Assign Task' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard title="Total Tasks" value={filteredTasks.length} color="blue" />
            <KpiCard title="In Progress" value={filteredTasks.filter((t) => t.status === 'In Progress').length} color="amber" />
            <KpiCard title="Completed" value={filteredTasks.filter((t) => t.status === 'Completed').length} color="green" />
            <KpiCard title="Cancelled" value={filteredTasks.filter((t) => t.status === 'Cancelled').length} color="red" />
          </div>
          <div className="flex flex-wrap justify-between gap-3">
            <div className="relative max-w-xs flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search tasks..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
            </div>
            <button onClick={() => setTaskModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Assign New Task
            </button>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Task Details</th>
                  <th className="px-3 py-2.5">Site</th>
                  <th className="px-3 py-2.5">Staff</th>
                  <th className="px-3 py-2.5">Progress</th>
                  <th className="px-3 py-2.5">Priority</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Dates</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {filteredTasks.map((t) => (
                  <tr key={t.id}>
                    <td className="px-3 py-2.5"><p className="font-bold">{t.title}</p><p className="text-slate-400">{t.type}</p></td>
                    <td className="px-3 py-2.5 font-semibold">{t.siteName}</td>
                    <td className="px-3 py-2.5">{t.staffCount || 1}</td>
                    <td className="px-3 py-2.5">{t.progress || 0}%</td>
                    <td className="px-3 py-2.5"><StatusBadge status={t.priority} /></td>
                    <td className="px-3 py-2.5">
                      <select
                        value={t.status}
                        onChange={(e) => apiCall(`/api/tasks/${t.id}`, 'PUT', { status: e.target.value, progress: e.target.value === 'Completed' ? 100 : e.target.value === 'In Progress' ? 50 : 0 })}
                        className="px-2 py-1 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-semibold"
                      >
                        <option>Pending</option>
                        <option>In Progress</option>
                        <option>Completed</option>
                        <option>Cancelled</option>
                      </select>
                    </td>
                    <td className="px-3 py-2.5">{t.startDate} → {t.endDate}</td>
                    <td className="px-3 py-2.5">
                      <button onClick={() => apiCall(`/api/tasks/${t.id}`, 'DELETE')} className="p-1 text-red-500 hover:bg-red-50 rounded">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: Sites */}
      {tab === 'Sites' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard title="Total Sites" value={data.sites.length} subtitle={`${data.sites.filter((s) => s.status === 'Active').length} Active`} color="blue" />
            <KpiCard title="Total Staff" value={data.employees.filter((e) => e.status === 'Active').length} color="green" />
            <KpiCard title="Total Contract Value" value={formatINR(data.sites.reduce((a, b) => a + Number(b.contractValue || 0), 0))} color="purple" />
            <KpiCard title="Average Area" value={`${Math.round(data.sites.reduce((a, b) => a + Number(b.areaSqft || 0), 0) / Math.max(1, data.sites.length))} sqft`} color="amber" />
          </div>
          <div className="flex justify-end">
            <button onClick={() => setSiteModal(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">
              <Plus className="w-4 h-4" /> Add Site
            </button>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
                <tr>
                  <th className="px-3 py-2.5">Site Name</th>
                  <th className="px-3 py-2.5">Client</th>
                  <th className="px-3 py-2.5">Location</th>
                  <th className="px-3 py-2.5">Services</th>
                  <th className="px-3 py-2.5">Staff Count</th>
                  <th className="px-3 py-2.5">Area</th>
                  <th className="px-3 py-2.5">Value</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {data.sites.map((s) => {
                  const totalReq = Object.values(s.deployment || {}).reduce((a, b) => a + Number(b || 0), 0);
                  const activeStaff = data.employees.filter((e) => String(e.siteName || '').toLowerCase() === String(s.name || '').toLowerCase() && e.status === 'Active').length;
                  return (
                  <tr key={s.id}>
                    <td className="px-3 py-2.5 font-bold">{s.name}</td>
                    <td className="px-3 py-2.5">{s.clientName}</td>
                    <td className="px-3 py-2.5">{s.location}</td>
                    <td className="px-3 py-2.5">{(s.services || []).join(', ')}</td>
                    <td className="px-3 py-2.5">
                      <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold">{totalReq} Req</span>
                      <span className="ml-1 text-[10px] text-slate-400">({activeStaff} Active)</span>
                    </td>
                    <td className="px-3 py-2.5">{s.areaSqft} sqft</td>
                    <td className="px-3 py-2.5 font-semibold">{formatINR(s.contractValue)}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={s.status} /></td>
                    <td className="px-3 py-2.5 flex gap-1.5">
                      <button onClick={() => setViewSite(s)} className="px-2 py-1 rounded bg-blue-50 text-blue-600 text-[11px]" title="View Site">
                        <Eye className="w-3 h-3" />
                      </button>
                      <button
                        onClick={() => {
                          setEditingSite(s);
                          setSiteForm({
                            name: s.name,
                            clientName: s.clientName || '',
                            location: s.location || '',
                            areaSqft: s.areaSqft || '',
                            contractValue: s.contractValue || '',
                            contractEndDate: s.contractEndDate || '',
                            lat: s.lat || '18.5204',
                            lng: s.lng || '73.8567',
                            radius: s.radius || '200',
                            services: s.services || ['Housekeeping'],
                            shifts: s.shifts || [{ name: 'General Shift', start: '09:00', end: '18:00' }],
                            deployment: s.deployment || { Housekeeping: 4, Security: 2, Supervisor: 1 },
                            managerReq: s.managerReq ?? 1,
                            supervisorReq: s.supervisorReq ?? 1,
                          });
                          setSiteModal(true);
                        }}
                        className="px-2 py-1 rounded bg-indigo-50 text-indigo-600 text-[11px]"
                        title="Edit Site & Staff Count"
                      >
                        <Edit2 className="w-3 h-3" />
                      </button>
                      <button onClick={() => toggleSiteStatus(s)} className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 text-[11px] font-semibold" title="Activate/Deactivate">
                        <Power className="w-3 h-3" />
                      </button>
                      <button onClick={() => deleteSite(s.id)} className="px-2 py-1 rounded bg-red-50 text-red-600 text-[11px]" title="Delete Site">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </td>
                  </tr>
                );})}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Training & Briefing */}
      {tab === 'Training & Briefing' && (
        <div className="space-y-4">
          <div className="flex justify-end gap-2">
            <button onClick={() => setTrainingModal('Training')} className="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">+ Add Training</button>
            <button onClick={() => setTrainingModal('Briefing')} className="px-3.5 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold">+ Add Briefing</button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.trainings
              .filter((t) => siteFilter === 'All Sites' || t.siteName === siteFilter)
              .map((t) => (
                <div key={t.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-bold uppercase text-blue-600">{t.kind} • {t.siteName}</span>
                    <h4 className="text-sm font-bold mt-0.5">{t.title}</h4>
                    <p className="text-xs text-slate-500 mt-1">{t.notes}</p>
                    <p className="text-[11px] text-slate-400 mt-1">{t.date} {t.time} • Trainer: {t.trainer} • {t.attendees} attendees</p>
                  </div>
                  <StatusBadge status={t.status} />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* TAB 4: Roster */}
      {tab === 'Roster' && (() => {
        const todayIso = new Date().toISOString().split('T')[0];
        const safeBase = /^\d{4}-\d{2}-\d{2}$/.test(rosterStartDate) ? rosterStartDate : todayIso;
        const defaultCount = rosterView === 'Daily' ? 1 : rosterView === 'Weekly' ? 7 : rosterView === 'Fortnightly' ? 14 : 30;

        let dayCount = defaultCount;
        if (/^\d{4}-\d{2}-\d{2}$/.test(rosterEndDate)) {
          const sDt = new Date(`${safeBase}T00:00:00`);
          const eDt = new Date(`${rosterEndDate}T00:00:00`);
          const diff = Math.round((eDt - sDt) / (1000 * 60 * 60 * 24)) + 1;
          if (diff >= 1 && diff <= 31) dayCount = diff;
        }

        const dates = Array.from({ length: dayCount }, (_, i) => {
          const d = new Date(`${safeBase}T00:00:00`);
          d.setDate(d.getDate() + i);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          return {
            iso: `${yyyy}-${mm}-${dd}`,
            label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }),
            day: d.toLocaleDateString('en-US', { weekday: 'short' }),
          };
        });

        const shiftRange = (dir) => {
          const d = new Date(`${safeBase}T00:00:00`);
          d.setDate(d.getDate() + dir * defaultCount);
          const yyyy = d.getFullYear();
          const mm = String(d.getMonth() + 1).padStart(2, '0');
          const dd = String(d.getDate()).padStart(2, '0');
          setRosterStartDate(`${yyyy}-${mm}-${dd}`);
          setRosterEndDate('');
        };

        const rosterEmps = data.employees.filter(
          (e) =>
            e.status === 'Active' &&
            (siteFilter === 'All Sites' || e.siteName === siteFilter) &&
            (!rosterSearch || e.name.toLowerCase().includes(rosterSearch.toLowerCase()))
        );

        const cycleRosterStatus = async (empId, dateIso, current) => {
          const next = current === 'Present' ? 'Weekly Off' : current === 'Weekly Off' ? 'Absent' : 'Present';
          await apiCall('/api/attendance/mark', 'POST', { date: dateIso, employeeId: empId, status: next });
          toast(`Updated ${dateIso} to ${next}`);
        };

        return (
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-3">
            {/* Compact Single-Row Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl bg-slate-100 dark:bg-slate-800 p-1 gap-0.5">
                {['Daily', 'Weekly', 'Fortnightly', 'Monthly'].map((r) => (
                  <button
                    key={r}
                    onClick={() => { setRosterView(r); setRosterEndDate(''); }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition-colors ${rosterView === r ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'}`}
                  >
                    {r}
                  </button>
                ))}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 text-xs min-w-0">
                {/* Unified Compact Date Range Pill + Popover */}
                <div className="relative flex items-center rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70">
                  <button type="button" onClick={() => shiftRange(-1)} className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-l-xl" title="Previous">
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setRosterDateOpen((o) => !o)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 font-semibold hover:bg-slate-200/50 dark:hover:bg-slate-700/60 whitespace-nowrap"
                  >
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>{dates[0]?.label} – {dates[dates.length - 1]?.label}</span>
                  </button>
                  <button type="button" onClick={() => shiftRange(1)} className="p-1.5 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-r-xl" title="Next">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>

                  {rosterDateOpen && (
                    <>
                      <div className="fixed inset-0 z-30" onClick={() => setRosterDateOpen(false)} />
                      <div className="fixed inset-x-3 top-28 sm:absolute sm:inset-x-auto sm:left-0 lg:left-auto lg:right-0 sm:top-full sm:mt-2 sm:w-80 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 p-4 z-40">
                        <DateRangeCalendar
                          startDate={safeBase}
                          endDate={rosterEndDate || dates[dates.length - 1]?.iso || ''}
                          onSelectRange={(s, e) => {
                            if (s) setRosterStartDate(s);
                            setRosterEndDate(e || '');
                          }}
                          onReset={() => {
                            setRosterStartDate(todayIso);
                            setRosterEndDate('');
                          }}
                          onClose={() => setRosterDateOpen(false)}
                        />
                      </div>
                    </>
                  )}
                </div>

                {/* Compact Status Filter */}
                <select
                  aria-label="Status Filter"
                  value={rosterStatusFilter}
                  onChange={(e) => setRosterStatusFilter(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-semibold"
                >
                  <option value="All">Status: All</option>
                  <option value="Present">Working (P)</option>
                  <option value="Weekly Off">Week Off (WO)</option>
                  <option value="Absent">Absent (A)</option>
                </select>

                {/* Compact Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                    placeholder="Search staff..."
                    className="w-32 xl:w-40 pl-8 pr-2.5 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-800"
                  />
                </div>

                <button
                  type="button"
                  onClick={() =>
                    exportCSV(
                      `roster_${safeBase}.csv`,
                      rosterEmps.map((emp, idx) => {
                        const row = { Employee: emp.name, Site: emp.siteName };
                        dates.forEach((d, dIdx) => {
                          const rec = data.attendance.find((a) => a.date === d.iso && a.employeeId === emp.id);
                          row[d.iso] = rec?.status || ((idx + dIdx) % 7 === 6 ? 'Weekly Off' : 'Present');
                        });
                        return row;
                      })
                    )
                  }
                  className="p-1.5 rounded-xl border border-gray-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="Export CSV"
                >
                  <Download className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <div className="flex gap-3 font-semibold">
                <span className="text-emerald-600">● Working (P)</span>
                <span className="text-amber-500">● Week Off (WO)</span>
                <span className="text-red-500">● Absent (A)</span>
              </div>
              <span className="text-slate-400">
                {dates.length} day{dates.length > 1 ? 's' : ''} • Tap cell to toggle
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800">
                  <tr>
                    <th className="px-3 py-2">Employee</th>
                    <th className="px-3 py-2">Site</th>
                    {dates.map((d) => (
                      <th key={d.iso} className="px-2 py-2 text-center whitespace-nowrap">
                        <div>{d.label}</div>
                        <div className="text-[10px] font-normal text-slate-400">{d.day}</div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {rosterEmps.map((emp, idx) => (
                    <tr key={emp.id}>
                      <td className="px-3 py-2 font-bold whitespace-nowrap">{emp.name}</td>
                      <td className="px-3 py-2 whitespace-nowrap">{emp.siteName}</td>
                      {dates.map((d, dIdx) => {
                        const rec = data.attendance.find((a) => a.date === d.iso && a.employeeId === emp.id);
                        const st = rec?.status || ((idx + dIdx) % 7 === 6 ? 'Weekly Off' : 'Present');
                        if (rosterStatusFilter !== 'All' && st !== rosterStatusFilter) {
                          return <td key={d.iso} className="px-2 py-2 text-center text-slate-300 dark:text-slate-700">-</td>;
                        }
                        const code = st === 'Weekly Off' ? 'WO' : st === 'Absent' ? 'A' : 'P';
                        const cls =
                          code === 'WO'
                            ? 'bg-amber-100 text-amber-700'
                            : code === 'A'
                            ? 'bg-red-100 text-red-700'
                            : 'bg-emerald-100 text-emerald-700';
                        return (
                          <td key={d.iso} className="px-2 py-2 text-center">
                            <button
                              type="button"
                              onClick={() => cycleRosterStatus(emp.id, d.iso, st)}
                              title={`${emp.name} • ${d.iso} (${st}) — click to change`}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold ${cls} hover:opacity-80`}
                            >
                              {code}
                            </button>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* TAB 5: Alerts & Issues */}
      {tab === 'Alerts & Issues' && (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard title="Total Queries" value={data.workQueries.length} color="blue" />
            <KpiCard title="Pending" value={data.workQueries.filter((q) => q.status === 'Pending').length} color="amber" />
            <KpiCard title="In Progress" value={data.workQueries.filter((q) => q.status === 'In Progress').length} color="purple" />
            <KpiCard title="Resolved" value={data.workQueries.filter((q) => q.status === 'Resolved').length} color="green" />
          </div>
          <div className="space-y-3">
            {data.workQueries.map((q) => (
              <div key={q.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 flex justify-between items-center text-xs">
                <div>
                  <p className="font-bold text-sm">{q.title} <span className="text-slate-400">({q.siteName})</span></p>
                  <p className="text-slate-500 mt-0.5">{q.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge status={q.status} />
                  {q.status !== 'Resolved' && (
                    <button onClick={() => apiCall(`/api/work-queries/${q.id}`, 'PUT', { status: 'Resolved' })} className="px-2.5 py-1 rounded bg-emerald-600 text-white font-semibold">
                      Resolve
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Modals */}
      <Modal open={taskModal} onClose={() => setTaskModal(false)} title="Assign New Task" maxWidth="max-w-2xl">
        <form onSubmit={handleAssignTask} className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1">Select Site *</label>
            <select className={inputCls} value={taskForm.siteName} onChange={(e) => setTaskForm({ ...taskForm, siteName: e.target.value })}>
              {data.sites.map((s) => <option key={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Task Title *</label>
            <input required placeholder="Enter task title" className={inputCls} value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Task Type *</label>
              <select className={inputCls} value={taskForm.type} onChange={(e) => setTaskForm({ ...taskForm, type: e.target.value })}>
                {['Routine', 'Inspection', 'Maintenance', 'Training', 'Audit', 'Emergency', 'Safety Check', 'Other'].map((o) => <option key={o}>{o}</option>)}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Priority *</label>
              <select className={inputCls} value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
                <option>High</option><option>Medium</option><option>Low</option><option>Urgent</option>
              </select>
            </div>
          </div>
          <div>
            <label className="block font-semibold mb-1">Description *</label>
            <textarea required rows={3} placeholder="Enter detailed task description" className={inputCls} value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div><label className="block font-semibold mb-1">Start Date *</label><input required type="date" className={inputCls} value={taskForm.startDate} onChange={(e) => setTaskForm({ ...taskForm, startDate: e.target.value })} /></div>
            <div><label className="block font-semibold mb-1">End Date *</label><input required type="date" className={inputCls} value={taskForm.endDate} onChange={(e) => setTaskForm({ ...taskForm, endDate: e.target.value })} /></div>
            <div><label className="block font-semibold mb-1">Due Date &amp; Time *</label><input required type="datetime-local" className={inputCls} value={taskForm.dueDateTime} onChange={(e) => setTaskForm({ ...taskForm, dueDateTime: e.target.value })} /></div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setTaskModal(false)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Assign Task</button>
          </div>
        </form>
      </Modal>

      <Modal open={siteModal} onClose={() => { setSiteModal(false); setEditingSite(null); }} title={editingSite ? `Edit Site — ${editingSite.name}` : 'Add New Site'} maxWidth="max-w-3xl">
        <form onSubmit={handleCreateSite} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <input required placeholder="Site Name *" className={inputCls} value={siteForm.name} onChange={(e) => setSiteForm({ ...siteForm, name: e.target.value })} />
            <input required placeholder="Client Name *" className={inputCls} value={siteForm.clientName} onChange={(e) => setSiteForm({ ...siteForm, clientName: e.target.value })} />
            <input required placeholder="Location *" className={inputCls} value={siteForm.location} onChange={(e) => setSiteForm({ ...siteForm, location: e.target.value })} />
            <input type="number" placeholder="Area (sqft)" className={inputCls} value={siteForm.areaSqft} onChange={(e) => setSiteForm({ ...siteForm, areaSqft: e.target.value })} />
            <input type="number" placeholder="Contract Value (₹)" className={inputCls} value={siteForm.contractValue} onChange={(e) => setSiteForm({ ...siteForm, contractValue: e.target.value })} />
            <input type="date" placeholder="Contract End Date" className={inputCls} value={siteForm.contractEndDate} onChange={(e) => setSiteForm({ ...siteForm, contractEndDate: e.target.value })} />
          </div>
          <div className="grid grid-cols-3 gap-2.5">
            <input placeholder="Latitude" className={inputCls} value={siteForm.lat} onChange={(e) => setSiteForm({ ...siteForm, lat: e.target.value })} />
            <input placeholder="Longitude" className={inputCls} value={siteForm.lng} onChange={(e) => setSiteForm({ ...siteForm, lng: e.target.value })} />
            <input type="number" placeholder="Radius (m)" className={inputCls} value={siteForm.radius} onChange={(e) => setSiteForm({ ...siteForm, radius: e.target.value })} />
          </div>
          <div className="flex flex-wrap gap-2">
            {['Housekeeping', 'Security', 'Waste Management', 'Parking Management', 'Consumables', 'Technician', 'Other'].map((srv) => (
              <label key={srv} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 cursor-pointer">
                <input
                  type="checkbox"
                  checked={(siteForm.services || []).includes(srv)}
                  onChange={(e) => {
                    const next = e.target.checked ? [...(siteForm.services || []), srv] : (siteForm.services || []).filter((x) => x !== srv);
                    setSiteForm({ ...siteForm, services: next });
                  }}
                />
                <span>{srv}</span>
              </label>
            ))}
          </div>
          {/* Staff Deployment Count (+/- per role) */}
          <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between">
              <p className="font-bold text-slate-800 dark:text-white">
                Staff Deployment Count (Total: {Object.values(siteForm.deployment || {}).reduce((a, b) => a + Number(b || 0), 0)})
              </p>
              <button
                type="button"
                onClick={() => {
                  const roleName = window.prompt('Enter role/department name (e.g. Security Guard, Housekeeping, Supervisor):');
                  if (!roleName || !roleName.trim()) return;
                  setSiteForm((prev) => ({
                    ...prev,
                    deployment: { ...(prev.deployment || {}), [roleName.trim()]: Number(prev.deployment?.[roleName.trim()] || 1) },
                  }));
                }}
                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold"
              >
                + Add Role
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {Object.entries(siteForm.deployment || {}).map(([roleName, count]) => (
                <div key={roleName} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700">
                  <span className="font-semibold truncate">{roleName}</span>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setSiteForm((prev) => ({
                        ...prev,
                        deployment: { ...(prev.deployment || {}), [roleName]: Math.max(0, Number(count || 0) - 1) },
                      }))}
                      className="w-6 h-6 rounded-md bg-rose-100 text-rose-700 font-bold hover:bg-rose-200"
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min={0}
                      value={count}
                      onChange={(e) => setSiteForm((prev) => ({
                        ...prev,
                        deployment: { ...(prev.deployment || {}), [roleName]: Math.max(0, Number(e.target.value || 0)) },
                      }))}
                      className="w-12 text-center py-0.5 rounded border border-gray-200 dark:border-slate-700 bg-transparent font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => setSiteForm((prev) => ({
                        ...prev,
                        deployment: { ...(prev.deployment || {}), [roleName]: Number(count || 0) + 1 },
                      }))}
                      className="w-6 h-6 rounded-md bg-emerald-100 text-emerald-700 font-bold hover:bg-emerald-200"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => { setSiteModal(false); setEditingSite(null); }} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">{editingSite ? 'Save Changes' : 'Create Site'}</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(viewSite)} onClose={() => setViewSite(null)} title={`Site Details — ${viewSite?.name}`}>
        {viewSite && (
          <div className="grid grid-cols-2 gap-3 text-xs">
            <p><strong>Client:</strong> {viewSite.clientName}</p>
            <p><strong>Location:</strong> {viewSite.location}</p>
            <p><strong>Area:</strong> {viewSite.areaSqft} sqft</p>
            <p><strong>Contract Value:</strong> {formatINR(viewSite.contractValue)}</p>
            <p><strong>Status:</strong> {viewSite.status}</p>
            <p><strong>Services:</strong> {(viewSite.services || []).join(', ')}</p>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(trainingModal)} onClose={() => setTrainingModal(null)} title={trainingModal === 'Training' ? 'Add New Training Session' : 'Add New Staff Briefing'} maxWidth="max-w-3xl">
        {trainingModal === 'Training' ? (
          <form onSubmit={handleCreateTraining} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Title *</label><input required className={inputCls} value={trnForm.title} onChange={(e) => setTrnForm({ ...trnForm, title: e.target.value })} /></div>
              <div>
                <label className="block font-semibold mb-1">Type</label>
                <select className={inputCls} value={trnForm.type} onChange={(e) => setTrnForm({ ...trnForm, type: e.target.value })}>
                  <option>Safety Training</option><option>Technical Training</option><option>Soft Skills</option><option>Compliance</option><option>Other</option>
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Date *</label><input required type="date" className={inputCls} value={trnForm.date} onChange={(e) => setTrnForm({ ...trnForm, date: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Time</label><input type="time" className={inputCls} value={trnForm.time} onChange={(e) => setTrnForm({ ...trnForm, time: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Duration</label><input placeholder="e.g., 2 hours" className={inputCls} value={trnForm.duration} onChange={(e) => setTrnForm({ ...trnForm, duration: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Trainer *</label><input required className={inputCls} value={trnForm.trainer} onChange={(e) => setTrnForm({ ...trnForm, trainer: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Site</label><select className={inputCls} value={trnForm.siteName} onChange={(e) => setTrnForm({ ...trnForm, siteName: e.target.value })}>{data.sites.map((s) => <option key={s.id}>{s.name}</option>)}</select></div>
              <div>
                <label className="block font-semibold mb-1">Department</label>
                <select className={inputCls} value={trnForm.department} onChange={(e) => setTrnForm({ ...trnForm, department: e.target.value })}>
                  {['All Departments', 'Housekeeping', 'Security', 'Maintenance', 'Operations', 'Front Desk', 'Administration', 'IT Support'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Max Attendees</label><input type="number" className={inputCls} value={trnForm.maxAttendees} onChange={(e) => setTrnForm({ ...trnForm, maxAttendees: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Location</label><input className={inputCls} value={trnForm.location} onChange={(e) => setTrnForm({ ...trnForm, location: e.target.value })} /></div>
            </div>
            <div><label className="block font-semibold mb-1">Description</label><textarea rows={2} className={inputCls} value={trnForm.description} onChange={(e) => setTrnForm({ ...trnForm, description: e.target.value })} /></div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center"><label className="font-semibold">Training Objectives</label><button type="button" onClick={() => setTrnForm({ ...trnForm, objectives: [...trnForm.objectives, ''] })} className="text-blue-600 font-semibold">+ Add Objective</button></div>
              {trnForm.objectives.map((obj, idx) => (
                <input key={idx} placeholder={`Objective ${idx + 1}`} className={inputCls} value={obj} onChange={(e) => { const next = [...trnForm.objectives]; next[idx] = e.target.value; setTrnForm({ ...trnForm, objectives: next }); }} />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTrainingModal(null)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">Add Training</button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleCreateTraining} className="space-y-3 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div><label className="block font-semibold mb-1">Date *</label><input required type="date" className={inputCls} value={briefForm.date} onChange={(e) => setBriefForm({ ...briefForm, date: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Time</label><input type="time" className={inputCls} value={briefForm.time} onChange={(e) => setBriefForm({ ...briefForm, time: e.target.value })} /></div>
              <div>
                <label className="block font-semibold mb-1">Shift</label>
                <select className={inputCls} value={briefForm.shift} onChange={(e) => setBriefForm({ ...briefForm, shift: e.target.value })}>
                  <option value="morning">morning</option><option value="evening">evening</option><option value="night">night</option>
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Conducted By *</label><input required className={inputCls} value={briefForm.conductedBy} onChange={(e) => setBriefForm({ ...briefForm, conductedBy: e.target.value })} /></div>
              <div><label className="block font-semibold mb-1">Site *</label><select className={inputCls} value={briefForm.siteName} onChange={(e) => setBriefForm({ ...briefForm, siteName: e.target.value })}>{data.sites.map((s) => <option key={s.id}>{s.name}</option>)}</select></div>
              <div>
                <label className="block font-semibold mb-1">Department</label>
                <select className={inputCls} value={briefForm.department} onChange={(e) => setBriefForm({ ...briefForm, department: e.target.value })}>
                  {['All Departments', 'Housekeeping', 'Security', 'Maintenance', 'Operations', 'Front Desk', 'Administration', 'IT Support'].map((d) => <option key={d}>{d}</option>)}
                </select>
              </div>
              <div><label className="block font-semibold mb-1">Attendees Count</label><input type="number" className={inputCls} value={briefForm.attendees} onChange={(e) => setBriefForm({ ...briefForm, attendees: e.target.value })} /></div>
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center"><label className="font-semibold">Topics</label><button type="button" onClick={() => setBriefForm({ ...briefForm, topics: [...briefForm.topics, ''] })} className="text-blue-600 font-semibold">+ Add Topic</button></div>
              {briefForm.topics.map((t, idx) => (
                <input key={idx} placeholder={`Topic ${idx + 1}`} className={inputCls} value={t} onChange={(e) => { const next = [...briefForm.topics]; next[idx] = e.target.value; setBriefForm({ ...briefForm, topics: next }); }} />
              ))}
            </div>
            <div className="space-y-1.5">
              <div className="flex justify-between items-center"><label className="font-semibold">Key Points</label><button type="button" onClick={() => setBriefForm({ ...briefForm, keyPoints: [...briefForm.keyPoints, ''] })} className="text-blue-600 font-semibold">+ Add Key Point</button></div>
              {briefForm.keyPoints.map((kp, idx) => (
                <input key={idx} placeholder={`Key Point ${idx + 1}`} className={inputCls} value={kp} onChange={(e) => { const next = [...briefForm.keyPoints]; next[idx] = e.target.value; setBriefForm({ ...briefForm, keyPoints: next }); }} />
              ))}
            </div>
            <div><label className="block font-semibold mb-1">Notes</label><textarea rows={2} className={inputCls} value={briefForm.notes} onChange={(e) => setBriefForm({ ...briefForm, notes: e.target.value })} /></div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setTrainingModal(null)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-600 text-white font-semibold">Add Briefing</button>
            </div>
          </form>
        )}
      </Modal>
    </Layout>
  );
}
