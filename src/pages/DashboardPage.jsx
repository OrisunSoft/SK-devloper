import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock, Coffee, LogOut as CheckoutIcon, ChevronLeft, ChevronRight, Download,
  Search, Building2, Users, CheckCircle2, Camera, CalendarOff, CalendarClock,
  Wrench, Sparkles, AlertTriangle, Image, Layers, Receipt, Briefcase, MapPin, ClipboardList,
  ShieldCheck, Recycle, CarFront, Package,
} from 'lucide-react';
import Layout from '../components/Layout';
import CreateNewModal from '../components/CreateNewModal';
import FaceRecognitionModal from '../components/FaceRecognitionModal';
import { DonutChart, KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, ROLE_PREFIX, formatINR, exportCSV } from '../context/AppContext';

const DEPARTMENTS = [
  { name: 'Housekeeping', icon: Sparkles, color: 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' },
  { name: 'Security', icon: ShieldCheck, color: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/30 dark:text-emerald-400' },
  { name: 'Waste Management', icon: Recycle, color: 'bg-teal-50 text-teal-600 dark:bg-teal-900/30 dark:text-teal-400' },
  { name: 'Parking Management', icon: CarFront, color: 'bg-amber-50 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400' },
  { name: 'Consumables', icon: Package, color: 'bg-purple-50 text-purple-600 dark:bg-purple-900/30 dark:text-purple-400' },
  { name: 'Technician', icon: Wrench, color: 'bg-cyan-50 text-cyan-600 dark:bg-cyan-900/30 dark:text-cyan-400' },
  { name: 'Other', icon: Layers, color: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
];

function getPastDate(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toISOString().split('T')[0];
}

function getDayLabel(daysAgo) {
  if (daysAgo === 1) return 'Yesterday';
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return d.toLocaleDateString('en-US', { weekday: 'long' });
}

function scopedSitesCount(sites, user) {
  return sites.filter((s) => (user.assignedSites || []).includes(s.name)).length;
}

export default function DashboardPage() {
  const { user, data, apiCall, toast } = useApp();
  const navigate = useNavigate();
  const prefix = ROLE_PREFIX[user.role] || '/superadmin';

  const [createOpen, setCreateOpen] = useState(false);
  const [todayOffset, setTodayOffset] = useState(0);
  const [payrollView, setPayrollView] = useState('list');
  const [payrollSearch, setPayrollSearch] = useState('');
  const [payrollMonth, setPayrollMonth] = useState('December 2026');
  const [payrollStatusFilter, setPayrollStatusFilter] = useState('All');
  const [payrollPage, setPayrollPage] = useState(1);
  const PAYROLL_PAGE_SIZE = 10;
  const [selectedChartSite, setSelectedChartSite] = useState(data.sites[0]?.name || 'PERNE');
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [faceSelectedEmp, setFaceSelectedEmp] = useState('');

  const todayStr = getPastDate(0);
  const checkInKey = `${user.id}_${todayStr}`;
  const checkInState = data.checkInLogs?.[checkInKey] || { status: 'Not Started', hours: '0.0h' };

  const handleSelfCheckIn = async (action) => {
    await apiCall(`/api/checkin/${user.id}`, 'POST', { action });
    toast(`Status updated: ${action}`);
  };

  // Attendance stats helper
  const getStatsForDate = (dateStr) => {
    const recs = data.attendance.filter((a) => a.date === dateStr);
    const present = recs.filter((a) => a.status === 'Present').length;
    const wo = recs.filter((a) => a.status === 'Weekly Off').length;
    const absent = recs.filter((a) => a.status === 'Absent').length;
    return { present, wo, absent, total: recs.length };
  };

  const selectedDateStr = getPastDate(todayOffset);
  const todayStats = getStatsForDate(selectedDateStr);
  const totalDeployment = data.sites
    .filter((s) => s.status === 'Active')
    .reduce(
      (sum, s) => sum + Object.values(s.deployment || {}).reduce((a, b) => a + Number(b || 0), 0),
      0
    );
  const actualStaff = data.employees.filter((e) => e.status === 'Active').length;

  // Available months from invoices + defaults
  const availableMonths = Array.from(
    new Set(['December 2026', 'November 2026', 'October 2026', ...data.invoices.map((i) => i.servicePeriod).filter(Boolean)])
  );

  // Payroll summary by site (month-wise filtered)
  const payrollRows = data.sites.map((site) => {
    const siteInvoices = data.invoices.filter(
      (i) => i.siteName === site.name && (payrollMonth === 'All Months' || i.servicePeriod === payrollMonth)
    );
    const billing = siteInvoices.reduce((s, i) => s + Number(i.totalAmount || 0), 0);
    const paid = siteInvoices.filter((i) => i.status === 'Paid').reduce((s, i) => s + Number(i.totalAmount || 0), 0);
    const hold = Math.round(billing * 0.05);
    const diff = Math.max(0, billing - paid - hold);
    return {
      site: site.name,
      month: payrollMonth,
      billing,
      paid,
      hold,
      diff,
      status: billing === 0 ? 'No Billing' : diff <= 0 ? 'Settled' : 'Pending',
      remark: billing === 0 ? `No invoice for ${payrollMonth}` : diff <= 0 ? 'Cleared' : 'Awaiting client payment',
      empCount: data.employees.filter((e) => e.siteName === site.name && e.status === 'Active').length,
    };
  });

  const filteredPayroll = payrollRows.filter((r) => {
    if (payrollSearch && !r.site.toLowerCase().includes(payrollSearch.toLowerCase())) return false;
    if (payrollStatusFilter !== 'All' && r.status !== payrollStatusFilter) return false;
    return true;
  });

  const totalBilling = payrollRows.reduce((s, r) => s + r.billing, 0);
  const totalPaid = payrollRows.reduce((s, r) => s + r.paid, 0);
  const totalHold = payrollRows.reduce((s, r) => s + r.hold, 0);
  const totalDiff = payrollRows.reduce((s, r) => s + r.diff, 0);

  // Supervisor specific view
  if (user.role === 'supervisor') {
    const mySite = user.assignedSites?.[0] || 'PERNE';
    const myTasks = data.tasks.filter((t) => t.siteName === mySite);
    const myLeaves = data.leaves.filter((l) => l.siteName === mySite);
    const mySiteEmps = data.employees.filter((e) => e.siteName === mySite && e.status === 'Active');

    const tiles = [
      { label: 'Attendance', sub: 'Face Recognition', icon: Camera, color: 'bg-blue-600 text-white', action: () => setFaceModalOpen(true) },
      { label: 'Mark Weekly Off', sub: 'Site Roster WO', icon: CalendarOff, color: 'bg-amber-500 text-white', action: () => navigate(`${prefix}/attendance?mode=weekly-off`) },
      { label: 'Assign Shifts', sub: 'Shift Allocation', icon: CalendarClock, color: 'bg-indigo-600 text-white', action: () => navigate(`${prefix}/attendance?mode=assign-shift`) },
      { label: 'Employee Data', sub: `${mySiteEmps.length} Active Staff`, icon: Users, color: 'bg-emerald-600 text-white', action: () => navigate(`${prefix}/attendance`) },
      { label: 'Machine Status', sub: 'Site Equipment', icon: Wrench, color: 'bg-cyan-600 text-white', action: () => navigate(`${prefix}/machine-status`) },
      { label: 'Grooming Status', sub: 'Uniform & ID', icon: Sparkles, color: 'bg-purple-600 text-white', action: () => navigate(`${prefix}/grooming`) },
      { label: 'Incident Reports', sub: 'Log & Track', icon: AlertTriangle, color: 'bg-red-600 text-white', action: () => navigate(`${prefix}/incidents`) },
      { label: 'Cleaning Photos', sub: 'Daily Proof', icon: Image, color: 'bg-teal-600 text-white', action: () => navigate(`${prefix}/cleaning-photos`) },
      { label: 'Shift Deployment', sub: 'Today & Tomorrow', icon: Layers, color: 'bg-slate-700 text-white', action: () => navigate(`${prefix}/shift-deployment`) },
      { label: 'Salary Slip', sub: 'Download Slip', icon: Receipt, color: 'bg-pink-600 text-white', action: () => navigate(`${prefix}/salary-slip`) },
    ];

    return (
      <Layout
        title="Supervisor Dashboard"
        subtitle={`Assigned Site: ${mySite} • Daily Site Operations`}
        showFab
        onOpenCreateNew={() => setCreateOpen(true)}
      >
        {/* Check-in / Break Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-slate-500">My Shift Status</p>
              <div className="flex items-center gap-2">
                <StatusBadge status={checkInState.status} />
                <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                  Hours: {checkInState.hours}
                </span>
              </div>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleSelfCheckIn('checkin')}
              disabled={checkInState.status !== 'Not Started'}
              className="px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              Check In
            </button>
            <button
              onClick={() => handleSelfCheckIn('breakin')}
              disabled={checkInState.status !== 'Checked In'}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <Coffee className="w-3.5 h-3.5" /> Break In
            </button>
            <button
              onClick={() => handleSelfCheckIn('breakout')}
              disabled={checkInState.status !== 'On Break'}
              className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-40"
            >
              Break Out
            </button>
            <button
              onClick={() => handleSelfCheckIn('checkout')}
              disabled={checkInState.status === 'Not Started' || checkInState.status === 'Completed'}
              className="px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold disabled:opacity-40 inline-flex items-center gap-1"
            >
              <CheckoutIcon className="w-3.5 h-3.5" /> Check Out
            </button>
          </div>
        </div>

        {/* Action Tiles */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mb-6">
          {tiles.map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.label}
                onClick={t.action}
                className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 text-left hover:shadow-md transition-all group"
              >
                <div className={`w-10 h-10 rounded-xl ${t.color} flex items-center justify-center mb-3 group-hover:scale-105 transition-transform`}>
                  <Icon className="w-5 h-5" />
                </div>
                <p className="text-sm font-bold text-slate-900 dark:text-white">{t.label}</p>
                <p className="text-xs text-slate-500 mt-0.5">{t.sub}</p>
              </button>
            );
          })}
        </div>

        {/* Upcoming Tasks & Recent Leaves */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold">Upcoming Tasks ({mySite})</h2>
              <button onClick={() => navigate(`${prefix}/tasks`)} className="text-xs text-blue-600 font-semibold">View All</button>
            </div>
            <div className="space-y-2.5">
              {myTasks.map((task) => (
                <div key={task.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{task.title}</p>
                    <p className="text-xs text-slate-500">Due: {task.endDate} • Priority: {task.priority}</p>
                  </div>
                  <StatusBadge status={task.status} />
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-bold">Recent Leaves ({mySite})</h2>
              <button onClick={() => navigate(`${prefix}/leave`)} className="text-xs text-blue-600 font-semibold">Manage</button>
            </div>
            <div className="space-y-2.5">
              {myLeaves.map((lv) => (
                <div key={lv.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold">{lv.applicantName} ({lv.leaveType})</p>
                    <p className="text-xs text-slate-500">{lv.fromDate} to {lv.toDate} ({lv.days}d)</p>
                  </div>
                  <StatusBadge status={lv.status} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Face Recognition Modal */}
        <FaceRecognitionModal
          open={faceModalOpen}
          onClose={() => setFaceModalOpen(false)}
          siteName={mySite}
          date={todayStr}
        />

        <CreateNewModal open={createOpen} onClose={() => setCreateOpen(false)} />
      </Layout>
    );
  }

  // Super Admin / Admin / Manager Dashboard
  return (
    <Layout
      title={`${user.role === 'superadmin' ? 'Super Admin' : user.role === 'admin' ? 'Admin' : 'Manager'} Dashboard`}
      subtitle="SK Facility Management Services • Live Operations & Workforce Overview"
      showFab
      onOpenCreateNew={() => setCreateOpen(true)}
    >
      {/* Admin & Manager Check-in Bar */}
      {(user.role === 'admin' || user.role === 'manager') && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 mb-5 flex flex-wrap items-center justify-between gap-3 shadow-sm">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-blue-50 dark:bg-blue-900/30 text-blue-600">
              <Clock className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2.5">
              <StatusBadge status={checkInState.status} />
              <span className="text-xs font-semibold text-slate-600 dark:text-slate-300">Hours: {checkInState.hours}</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => handleSelfCheckIn('checkin')} disabled={checkInState.status !== 'Not Started'} className="px-3.5 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold disabled:opacity-40">
              Check In
            </button>
            <button onClick={() => handleSelfCheckIn('breakin')} disabled={checkInState.status !== 'Checked In'} className="px-3.5 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold disabled:opacity-40">
              Break In
            </button>
            <button onClick={() => handleSelfCheckIn('breakout')} disabled={checkInState.status !== 'On Break'} className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold disabled:opacity-40">
              Break Out
            </button>
          </div>
        </div>
      )}

      {/* Historical 6-Day Section */}
      <section className="mb-6">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">
          Historical Attendance (Last 6 Days)
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[6, 5, 4, 3, 2, 1].map((daysAgo) => {
            const dStr = getPastDate(daysAgo);
            const st = getStatsForDate(dStr);
            const pct = st.total ? Math.round((st.present / st.total) * 100) : 0;
            return (
              <button
                key={dStr}
                onClick={() => navigate(`${prefix}/attendanceview?view=site&date=${dStr}`)}
                className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-3.5 text-center hover:shadow-md hover:border-blue-400 transition-all"
              >
                <p className="text-xs font-bold text-slate-800 dark:text-white">{getDayLabel(daysAgo)}</p>
                <p className="text-[11px] text-slate-400 mb-2">{dStr}</p>
                <DonutChart
                  size={68}
                  strokeWidth={8}
                  centerText={`${pct}%`}
                  segments={[
                    { value: st.present, color: '#10b981' },
                    { value: st.wo, color: '#f59e0b' },
                    { value: st.absent, color: '#ef4444' },
                  ]}
                />
                <div className="mt-2 flex justify-center gap-2 text-[11px] font-semibold">
                  <span className="text-emerald-600">{st.present}P</span>
                  <span className="text-amber-600">{st.wo}W</span>
                  <span className="text-red-600">{st.absent}A</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Today Section & Department Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-sm font-bold">Today — Day {todayOffset + 1}</h2>
              <p className="text-xs text-slate-500">{selectedDateStr}</p>
            </div>
            <div className="flex gap-1">
              <button onClick={() => setTodayOffset((o) => Math.min(6, o + 1))} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200">
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button onClick={() => setTodayOffset((o) => Math.max(0, o - 1))} className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200">
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-5">
            <DonutChart
              size={104}
              strokeWidth={12}
              centerText={`${todayStats.total ? Math.round((todayStats.present / todayStats.total) * 100) : 0}%`}
              segments={[
                { value: todayStats.present, color: '#10b981' },
                { value: todayStats.wo, color: '#f59e0b' },
                { value: todayStats.absent, color: '#ef4444' },
              ]}
            />
            <div className="space-y-1.5 text-xs flex-1">
              <div className="flex justify-between"><span className="text-emerald-600 font-semibold">Present</span><span className="font-bold">{todayStats.present}</span></div>
              <div className="flex justify-between"><span className="text-amber-600 font-semibold">Weekly Off</span><span className="font-bold">{todayStats.wo}</span></div>
              <div className="flex justify-between"><span className="text-red-600 font-semibold">Absent</span><span className="font-bold">{todayStats.absent}</span></div>
              <div className="pt-1 border-t border-gray-200 dark:border-slate-800 flex justify-between"><span className="text-slate-500">Deployment</span><span className="font-bold">{totalDeployment}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Actual Staff</span><span className="font-bold">{actualStaff}</span></div>
            </div>
          </div>
        </div>

        {/* Department Performance */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold">Department Performance</h2>
            <span className="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 text-xs font-bold">
              Total Staff: {actualStaff}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3">
            {(() => {
              const activeEmps = data.employees.filter((e) => e.status === 'Active');
              const namedDepts = new Set(
                DEPARTMENTS.filter((d) => d.name !== 'Other').map((d) => d.name.toLowerCase())
              );
              return DEPARTMENTS.map((dept) => {
                const DeptIcon = dept.icon;
                const isOther = dept.name === 'Other';
                const deptEmps = activeEmps.filter((e) => {
                  const d = String(e.department || '').trim().toLowerCase();
                  return isOther ? !namedDepts.has(d) : d === dept.name.toLowerCase();
                });
                const staffCount = deptEmps.length;
                const siteNames = new Set([
                  ...data.sites
                    .filter((s) =>
                      (s.services || []).some((sv) => {
                        const v = String(sv || '').trim().toLowerCase();
                        return isOther ? !namedDepts.has(v) : v === dept.name.toLowerCase();
                      })
                    )
                    .map((s) => s.name),
                  ...deptEmps.map((e) => e.siteName).filter(Boolean),
                ]);
                const siteCount = siteNames.size;
                return (
                  <button
                    key={dept.name}
                    onClick={() => navigate(`${prefix}/attendanceview?view=service&service=${encodeURIComponent(dept.name)}&date=${todayStr}`)}
                    className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 hover:border-blue-400 hover:shadow-sm text-left transition-all flex items-center gap-3 group"
                  >
                    <div className={`w-10 h-10 rounded-xl ${dept.color} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                      <DeptIcon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs sm:text-[13px] font-bold text-slate-800 dark:text-white leading-snug">{dept.name}</p>
                      <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-0.5">{siteCount} Sites • {staffCount} Staff</p>
                    </div>
                  </button>
                );
              });
            })()}
          </div>
        </div>
      </div>

      {/* Manager Quick Operational Summary Cards (Instead of Payroll) */}
      {user.role === 'manager' ? (
        <section>
          <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-3">Site Operations Overview</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {[
              { label: 'Machine Status', sub: `${data.machines.length} Total Machines`, path: `${prefix}/operations`, icon: Wrench },
              { label: 'Grooming', sub: `${data.groomingRecords.length} Checks Today`, path: `${prefix}/operations`, icon: Sparkles },
              { label: 'Incidents', sub: `${data.incidents.length} Reported`, path: `${prefix}/operations`, icon: AlertTriangle },
              { label: 'Cleaning Photos', sub: `${data.cleaningPhotos.length} Uploaded`, path: `${prefix}/operations`, icon: Image },
              { label: 'Shift Deployment', sub: `${scopedSitesCount(data.sites, user)} Assigned Sites`, path: `${prefix}/sites`, icon: Layers },
            ].map((tile) => {
              const Icon = tile.icon;
              return (
                <button
                  key={tile.label}
                  onClick={() => navigate(tile.path)}
                  className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 text-left hover:shadow-md hover:border-blue-400 transition-all"
                >
                  <Icon className="w-5 h-5 text-blue-600 mb-2" />
                  <p className="text-sm font-bold">{tile.label}</p>
                  <p className="text-xs text-slate-500 mt-0.5">{tile.sub}</p>
                </button>
              );
            })}
          </div>
        </section>
      ) : (
        /* Super Admin & Admin Payroll Management */
        <section className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h2 className="text-base font-bold">Payroll Management</h2>
              <p className="text-xs text-slate-500">Showing billing &amp; payout status for <strong>{payrollMonth}</strong></p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by Month"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="All Months">All Months</option>
                {availableMonths.map((m) => (
                  <option key={m} value={m}>{m}</option>
                ))}
              </select>
              <select
                aria-label="Filter by Status"
                value={payrollStatusFilter}
                onChange={(e) => setPayrollStatusFilter(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="All">All Status</option>
                <option value="Settled">Settled</option>
                <option value="Pending">Pending</option>
                <option value="No Billing">No Billing</option>
              </select>
              <div className="inline-flex rounded-lg border border-gray-200 dark:border-slate-700 overflow-hidden text-xs font-semibold">
                <button onClick={() => setPayrollView('list')} className={`px-3 py-1.5 ${payrollView === 'list' ? 'bg-blue-600 text-white' : ''}`}>List</button>
                <button onClick={() => setPayrollView('chart')} className={`px-3 py-1.5 ${payrollView === 'chart' ? 'bg-blue-600 text-white' : ''}`}>Chart</button>
              </div>
              <button
                onClick={() => exportCSV(`payroll_${payrollMonth.replace(/\s+/g, '_')}.csv`, filteredPayroll)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <Download className="w-3.5 h-3.5" /> Export
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
            <KpiCard title="Total Billing" value={formatINR(totalBilling)} color="blue" />
            <KpiCard title="Total Paid" value={formatINR(totalPaid)} color="green" />
            <KpiCard title="Hold Salary" value={formatINR(totalHold)} color="amber" />
            <KpiCard title="Difference" value={formatINR(totalDiff)} color="red" />
          </div>

          {payrollView === 'list' ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="relative flex-1 max-w-xs">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    value={payrollSearch}
                    onChange={(e) => { setPayrollSearch(e.target.value); setPayrollPage(1); }}
                    placeholder="Search site..."
                    className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                  />
                </div>
                <span className="text-[11px] text-slate-500">
                  Showing {filteredPayroll.length === 0 ? 0 : (Math.min(payrollPage, Math.max(1, Math.ceil(filteredPayroll.length / PAYROLL_PAGE_SIZE))) - 1) * PAYROLL_PAGE_SIZE + 1}–{Math.min(Math.min(payrollPage, Math.max(1, Math.ceil(filteredPayroll.length / PAYROLL_PAGE_SIZE))) * PAYROLL_PAGE_SIZE, filteredPayroll.length)} of {filteredPayroll.length} sites (10 per page)
                </span>
              </div>
              {(() => {
                const totalPages = Math.max(1, Math.ceil(filteredPayroll.length / PAYROLL_PAGE_SIZE));
                const safePage = Math.min(payrollPage, totalPages);
                const pageRows = filteredPayroll.slice((safePage - 1) * PAYROLL_PAGE_SIZE, safePage * PAYROLL_PAGE_SIZE);
                return (
                  <>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs text-left">
                        <thead className="bg-slate-50 dark:bg-slate-800 text-slate-500 uppercase">
                          <tr>
                            <th className="px-3 py-2.5">Site</th>
                            <th className="px-3 py-2.5">Billing</th>
                            <th className="px-3 py-2.5">Paid</th>
                            <th className="px-3 py-2.5">Hold</th>
                            <th className="px-3 py-2.5">Diff</th>
                            <th className="px-3 py-2.5">Status</th>
                            <th className="px-3 py-2.5">Remark</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                          {pageRows.map((r) => (
                            <tr key={r.site} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                              <td className="px-3 py-2.5 font-bold">{r.site} <span className="text-[10px] text-slate-400">({r.empCount} staff)</span></td>
                              <td className="px-3 py-2.5 font-semibold">{formatINR(r.billing)}</td>
                              <td className="px-3 py-2.5 text-emerald-600 font-semibold">{formatINR(r.paid)}</td>
                              <td className="px-3 py-2.5 text-amber-600 font-semibold">{formatINR(r.hold)}</td>
                              <td className="px-3 py-2.5 text-red-600 font-semibold">{formatINR(r.diff)}</td>
                              <td className="px-3 py-2.5"><StatusBadge status={r.status} /></td>
                              <td className="px-3 py-2.5 text-slate-500">{r.remark}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-3 border-t border-gray-100 dark:border-slate-800 text-xs">
                        <span className="text-slate-500">Page <strong>{safePage}</strong> of <strong>{totalPages}</strong></span>
                        <div className="flex items-center gap-1 flex-wrap">
                          <button
                            type="button"
                            disabled={safePage <= 1}
                            onClick={() => setPayrollPage((p) => Math.max(1, p - 1))}
                            className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Prev
                          </button>
                          {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                            <button
                              key={p}
                              type="button"
                              onClick={() => setPayrollPage(p)}
                              className={`px-2.5 py-1 rounded-lg font-semibold ${p === safePage ? 'bg-blue-600 text-white' : 'border border-gray-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}`}
                            >
                              {p}
                            </button>
                          ))}
                          <button
                            type="button"
                            disabled={safePage >= totalPages}
                            onClick={() => setPayrollPage((p) => Math.min(totalPages, p + 1))}
                            className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            Next
                          </button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </>
          ) : (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-gray-200 dark:border-slate-700">
              <div className="flex items-center justify-between mb-4">
                <span className="text-xs font-bold">Site Breakdown Chart</span>
                <select
                  value={selectedChartSite}
                  onChange={(e) => setSelectedChartSite(e.target.value)}
                  className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
                >
                  {payrollRows.map((r) => <option key={r.site}>{r.site}</option>)}
                </select>
              </div>
              {(() => {
                const row = payrollRows.find((r) => r.site === selectedChartSite) || payrollRows[0];
                if (!row) return null;
                const maxVal = Math.max(row.billing, 1);
                return (
                  <div className="space-y-3">
                    {[
                      { label: 'Billing', val: row.billing, color: 'bg-blue-500' },
                      { label: 'Paid', val: row.paid, color: 'bg-emerald-500' },
                      { label: 'Hold', val: row.hold, color: 'bg-amber-500' },
                      { label: 'Difference', val: row.diff, color: 'bg-red-500' },
                    ].map((b) => (
                      <div key={b.label}>
                        <div className="flex justify-between text-xs font-semibold mb-1">
                          <span>{b.label}</span>
                          <span>{formatINR(b.val)}</span>
                        </div>
                        <div className="h-3 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div className={`h-full ${b.color}`} style={{ width: `${Math.min(100, (b.val / maxVal) * 100)}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>
          )}
        </section>
      )}

      <CreateNewModal open={createOpen} onClose={() => setCreateOpen(false)} />
    </Layout>
  );
}
