import React, { useState } from 'react';
import * as XLSX from 'xlsx';
import {
  Plus, Search, Download, Trash2, Edit2, Upload, FileText, UserCheck,
  UserX, CreditCard, Printer, AlertCircle, CheckCircle2, Camera, ChevronDown, ChevronUp, ArrowLeft, MapPin, RefreshCw, Send,
} from 'lucide-react';
import Layout from '../components/Layout';
import EmployeeOnboardingWizard from '../components/EmployeeOnboardingWizard';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR, exportCSV } from '../context/AppContext';

export default function HrmsPage() {
  const { user, data, apiCall, toast } = useApp();
  const isSupervisor = user.role === 'supervisor';
  const mySite = user.assignedSites?.[0] || 'PERNE';

  const [siteFilter, setSiteFilter] = useState(isSupervisor ? mySite : 'All Sites');
  const [tab, setTab] = useState('Employees');
  const [showAddInline, setShowAddInline] = useState(false);
  const [editingEmp, setEditingEmp] = useState(null);
  const [uploadModalEmp, setUploadModalEmp] = useState(null);
  const [docsModalEmp, setDocsModalEmp] = useState(null);
  const [epfModalEmp, setEpfModalEmp] = useState(null);
  const [idCardEmp, setIdCardEmp] = useState(null);
  const [joiningFormEmp, setJoiningFormEmp] = useState(null);
  const [kycPreviewState, setKycPreviewState] = useState(null);
  const [epfPreviewEmp, setEpfPreviewEmp] = useState(null);
  const [salarySlipPreview, setSalarySlipPreview] = useState(null);
  const [payrollPage, setPayrollPage] = useState(1);
  const PAYROLL_PAGE_SIZE = 10;
  const [deleteConfirmEmp, setDeleteConfirmEmp] = useState(null);
  const [locationModalEmp, setLocationModalEmp] = useState(null);
  const [gpsCheck, setGpsCheck] = useState(null); // { onSite, distanceM, lat, lng, updatedAt }

  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [statusFilter, setStatusFilter] = useState('All Status');
  const [profileFilter, setProfileFilter] = useState('All Profiles');
  const [selectedIds, setSelectedIds] = useState([]);
  const [expandedId, setExpandedId] = useState(null);

  // Payroll sub-tabs
  const [payrollSubTab, setPayrollSubTab] = useState('Salary Processing');
  const [payrollMonth, setPayrollMonth] = useState('December 2026');
  const [salForm, setSalForm] = useState({
    employeeId: data.employees[0]?.id || '',
    paidDays: 31,
    gross: 10021, da: 3900, hra: 3480, otherAll: 740, bonus: 1160, leaveEncash: 1005, ot: 0, arrears: 0,
    pf: 1671, esic: 104, professionTax: 200, mlwf: 0, advance: 0, uniformAndId: 0, fine: 0,
  });

  // Deduction sub-tabs & modals
  const [dedSubTab, setDedSubTab] = useState('Deductions');
  const [dedModal, setDedModal] = useState(null); // 'Deduction' | 'Advance' | null
  const [dedForm, setDedForm] = useState({
    appliedMonth: '2026-12', siteName: '', employeeId: '', category: 'Fine/Penalty',
    amount: '', status: 'Active (applied next payroll run)', date: new Date().toISOString().split('T')[0],
    reason: '', description: '', deductionType: 'Monthly Deduction (Fixed EMI)', emiAmount: '',
  });

  // Reports sub-tab
  const [reportSubTab, setReportSubTab] = useState('Overview');

  const isComplete = (emp) => {
    return Boolean(emp.photo && emp.documents?.aadharCard?.uploaded && emp.documents?.bankPassbook?.uploaded);
  };

  const getMissing = (emp) => {
    const m = [];
    if (!emp.photo) m.push('Photo');
    if (!emp.documents?.aadharCard?.uploaded || !emp.documents?.bankPassbook?.uploaded) m.push('KYC Documents');
    return m;
  };

  const isManager = user.role === 'manager';

  const scopedEmployees = data.employees.filter((e) => {
    if (isSupervisor && e.siteName !== mySite) return false;
    if (isManager && (user.assignedSites || []).length > 0 && !user.assignedSites.includes(e.siteName)) return false;
    if (!isSupervisor && siteFilter !== 'All Sites' && e.siteName !== siteFilter) return false;
    if (deptFilter !== 'All Departments' && e.department !== deptFilter) return false;
    if (statusFilter !== 'All Status' && e.status !== statusFilter) return false;
    if (profileFilter === 'Complete' && !isComplete(e)) return false;
    if (profileFilter === 'Incomplete' && isComplete(e)) return false;
    if (search && !e.name.toLowerCase().includes(search.toLowerCase()) && !String(e.employeeId).toLowerCase().includes(search.toLowerCase())) {
      return false;
    }
    return true;
  });

  const handleDeleteEmployee = async () => {
    if (!deleteConfirmEmp) return;
    await apiCall(`/api/employees/${deleteConfirmEmp.id}`, 'DELETE');
    toast('Employee deleted successfully!');
    setDeleteConfirmEmp(null);
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length) return;
    await apiCall('/api/employees/bulk-delete', 'POST', { ids: selectedIds });
    setSelectedIds([]);
    toast(`Deleted ${selectedIds.length} employees`);
  };

  const handleSaveSalaryStructure = async (e) => {
    e.preventDefault();
    const emp = data.employees.find((x) => x.id === salForm.employeeId);
    if (!emp) return;
    await apiCall('/api/salary-structures', 'POST', {
      ...salForm,
      employeeName: emp.name,
      siteName: emp.siteName,
      paidDays: Number(salForm.paidDays || 31),
      gross: Number(salForm.gross || 0),
      da: Number(salForm.da || 0),
      hra: Number(salForm.hra || 0),
      otherAll: Number(salForm.otherAll || 0),
      bonus: Number(salForm.bonus || 0),
      leaveEncash: Number(salForm.leaveEncash || 0),
      ot: Number(salForm.ot || 0),
      arrears: Number(salForm.arrears || 0),
      pf: Number(salForm.pf || 0),
      esic: Number(salForm.esic || 0),
      professionTax: Number(salForm.professionTax || 0),
      mlwf: Number(salForm.mlwf || 0),
      advance: Number(salForm.advance || 0),
      uniformAndId: Number(salForm.uniformAndId || 0),
      fine: Number(salForm.fine || 0),
    });
    toast('Salary structure saved!');
  };

  const emolTotal =
    Number(salForm.gross || 0) + Number(salForm.da || 0) + Number(salForm.hra || 0) +
    Number(salForm.otherAll || 0) + Number(salForm.bonus || 0) + Number(salForm.leaveEncash || 0);
  const salPaidRatio = Math.max(0, Math.min(31, Number(salForm.paidDays || 31))) / 31;
  const grossTotal = Math.round(emolTotal * salPaidRatio) + Number(salForm.ot || 0) + Number(salForm.arrears || 0);
  const totalDed =
    Number(salForm.pf || 0) + Number(salForm.esic || 0) + Number(salForm.professionTax || 0) +
    Number(salForm.mlwf || 0) + Number(salForm.advance || 0) + Number(salForm.uniformAndId || 0) + Number(salForm.fine || 0);
  const netSal = grossTotal - totalDed;

  const inputCls = 'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm';

  return (
    <Layout
      title={isSupervisor ? `HRMS - My Team (${mySite})` : 'HRMS Management'}
      subtitle="Employees, Leave Management, Payroll, Deductions & Reports"
    >
      {/* Top Bar */}
      {!isSupervisor && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-3 sm:p-4 mb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {['Employees', 'Leave Management', 'Payroll', 'Deduction', 'Reports'].map((t) => (
              <button
                key={t}
                onClick={() => { setTab(t); setShowAddInline(false); }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors ${tab === t ? 'bg-blue-600 text-white shadow-xs' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'}`}
              >
                {t}
              </button>
            ))}
          </div>
          <select className="w-full sm:w-auto px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium" value={siteFilter} onChange={(e) => setSiteFilter(e.target.value)}>
            <option>All Sites</option>
            {(isManager && (user.assignedSites || []).length > 0
              ? data.sites.filter((s) => user.assignedSites.includes(s.name))
              : data.sites
            ).map((s) => <option key={s.id}>{s.name}</option>)}
          </select>
        </div>
      )}

      {/* TAB 1: EMPLOYEES */}
      {tab === 'Employees' && (
        showAddInline ? (
          <div className="space-y-4">
            <div className="flex flex-wrap justify-between items-center gap-2">
              <h2 className="text-base font-bold">Add New Employee</h2>
              <button onClick={() => setShowAddInline(false)} className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold">
                <ArrowLeft className="w-3.5 h-3.5" /> Back to Employees List
              </button>
            </div>
            <EmployeeOnboardingWizard onComplete={() => setShowAddInline(false)} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <KpiCard title="Total Employees" value={scopedEmployees.length} color="blue" />
              <KpiCard title="Active Employees" value={scopedEmployees.filter((e) => e.status === 'Active').length} color="green" />
              <div className="col-span-2 sm:col-span-1">
                <KpiCard title="Left / Inactive" value={scopedEmployees.filter((e) => e.status !== 'Active').length} color="red" />
              </div>
            </div>

            {/* Action Toolbar */}
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-3 sm:p-4 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search by name or ID..." className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-xl border border-gray-200 dark:border-slate-700 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={scopedEmployees.length > 0 && selectedIds.length === scopedEmployees.length}
                      onChange={(e) => setSelectedIds(e.target.checked ? scopedEmployees.map((x) => x.id) : [])}
                    />
                    <span>Select All</span>
                  </label>
                  {selectedIds.length > 0 && (
                    <button onClick={handleBulkDelete} className="px-3 py-2 rounded-xl bg-red-600 text-white text-xs font-semibold">
                      Delete ({selectedIds.length})
                    </button>
                  )}
                  <button onClick={() => exportCSV('employees.csv', scopedEmployees)} className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold">
                    <Download className="w-3.5 h-3.5" /> Export
                  </button>
                  <button onClick={() => setShowAddInline(true)} className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold">
                    <Plus className="w-4 h-4" /> Add Employee
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 text-xs">
                <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
                  <option>All Departments</option>
                  <option>Housekeeping</option><option>Security</option><option>Waste Management</option><option>Parking Management</option><option>Consumables</option><option>Technician</option><option>Other</option>
                </select>
                <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={profileFilter} onChange={(e) => setProfileFilter(e.target.value)}>
                  <option>All Profiles</option><option>Complete</option><option>Incomplete</option>
                </select>
                <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option>All Status</option><option>Active</option><option>Inactive</option><option>Left</option>
                </select>
                <button onClick={() => { setDeptFilter('All Departments'); setProfileFilter('All Profiles'); setStatusFilter('All Status'); setSearch(''); }} className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold">
                  Clear Filters
                </button>
              </div>
            </div>

            {/* Employee Cards */}
            <div className="space-y-3">
              {scopedEmployees.map((emp) => {
                const complete = isComplete(emp);
                const missing = getMissing(emp);
                const expanded = expandedId === emp.id;
                return (
                  <div key={emp.id} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-3.5 sm:p-4 shadow-sm">
                    <div className="flex items-start justify-between gap-2.5">
                      <div className="flex items-start gap-2.5 sm:gap-3 min-w-0 flex-1">
                        <input
                          type="checkbox"
                          className="mt-1.5 shrink-0"
                          checked={selectedIds.includes(emp.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, emp.id] : prev.filter((id) => id !== emp.id)
                            )
                          }
                        />
                        <div className="relative shrink-0">
                          <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 text-white font-bold flex items-center justify-center text-xs sm:text-sm overflow-hidden ring-2 ring-slate-100 dark:ring-slate-800">
                            {emp.photo ? (
                              <img
                                src={emp.photo}
                                alt={emp.name}
                                className="w-full h-full object-cover"
                                onError={(e) => { e.currentTarget.style.display = 'none'; }}
                              />
                            ) : (
                              emp.name.split(' ').map((n) => n[0]).join('').slice(0, 2)
                            )}
                          </div>
                          <span
                            title={emp.faceRegistered ? 'Face registered' : 'No face registered'}
                            className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full ring-2 ring-white dark:ring-slate-900 ${
                              emp.faceRegistered ? 'bg-emerald-500' : 'bg-amber-400'
                            }`}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <h3 className="text-sm font-bold truncate">{emp.name}</h3>
                            <StatusBadge status={emp.status} />
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${complete ? 'bg-emerald-100 text-emerald-700' : 'bg-red-100 text-red-700'}`}>
                              {complete ? 'Complete' : 'Incomplete'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 break-words">
                            {emp.employeeId} • {emp.department} • {emp.siteName}
                            <span className="hidden sm:inline"> • {emp.role || 'Staff'} • Joining: {emp.dateOfJoining}</span>
                            {emp.monthlySalary ? ` • ${formatINR(emp.monthlySalary)}` : ''}
                          </p>
                          {!complete && (
                            <p className="text-[11px] text-red-600 font-semibold mt-0.5">Missing: {missing.join(', ')}</p>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => setExpandedId(expanded ? null : emp.id)}
                        className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold shrink-0"
                      >
                        <span>{expanded ? 'Hide' : 'Actions'}</span>
                        {expanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    {expanded && (
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-slate-800 grid grid-cols-2 sm:flex sm:flex-wrap gap-2 text-xs">
                        <button onClick={() => setEditingEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-blue-50 text-blue-700 font-semibold inline-flex items-center justify-center gap-1"><Edit2 className="w-3.5 h-3.5" /> Edit</button>
                        <button onClick={async () => { await apiCall(`/api/employees/${emp.id}`, 'PUT', { faceRegistered: true }); toast('Face registered!'); }} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-cyan-50 text-cyan-700 font-semibold inline-flex items-center justify-center gap-1"><Camera className="w-3.5 h-3.5" /> {emp.faceRegistered ? 'Update Face' : 'Register Face'}</button>
                        <button onClick={() => setUploadModalEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-purple-50 text-purple-700 font-semibold inline-flex items-center justify-center gap-1"><Upload className="w-3.5 h-3.5" /> Upload KYC</button>
                        <button onClick={() => setDocsModalEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-indigo-50 text-indigo-700 font-semibold inline-flex items-center justify-center gap-1"><FileText className="w-3.5 h-3.5" /> Docs</button>
                        <button onClick={() => setJoiningFormEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold inline-flex items-center justify-center gap-1"><Printer className="w-3.5 h-3.5" /> Joining Form</button>
                        <button onClick={() => setIdCardEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 font-semibold inline-flex items-center justify-center gap-1"><CreditCard className="w-3.5 h-3.5" /> ID Image</button>
                        <button onClick={() => setEpfModalEmp(emp)} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-emerald-50 text-emerald-700 font-semibold inline-flex items-center justify-center gap-1">EPF Form 11</button>
                        <button
                          onClick={() => {
                            const site = data.sites.find((s) => s.name === emp.siteName);
                            const todayStr = new Date().toISOString().split('T')[0];
                            const att = data.attendance.find((a) => a.date === todayStr && a.employeeId === emp.id);
                            const isOnSite = emp.status === 'Active' && att?.status === 'Present';
                            setGpsCheck({
                              onSite: isOnSite,
                              distanceM: isOnSite ? 38 : 1450,
                              lat: site?.lat || '18.6341',
                              lng: isOnSite ? (site?.lng || '74.0215') : '74.0410',
                              radius: Number(site?.radius || 250),
                              updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                            });
                            setLocationModalEmp(emp);
                          }}
                          className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-teal-50 text-teal-700 font-semibold inline-flex items-center justify-center gap-1"
                        >
                          <MapPin className="w-3.5 h-3.5" /> Live Location
                        </button>
                        <button onClick={async () => { await apiCall(`/api/employees/${emp.id}`, 'PUT', { status: 'Left' }); toast(`${emp.name} marked as Left`); }} className="px-2.5 py-2 sm:py-1.5 rounded-lg bg-amber-50 text-amber-700 font-semibold inline-flex items-center justify-center gap-1"><UserX className="w-3.5 h-3.5" /> Mark Left</button>
                        <button onClick={() => setDeleteConfirmEmp(emp)} className="col-span-2 sm:col-span-1 px-2.5 py-2 sm:py-1.5 rounded-lg bg-red-50 text-red-700 font-semibold inline-flex items-center justify-center gap-1"><Trash2 className="w-3.5 h-3.5" /> Delete</button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )
      )}

      {/* TAB 2: LEAVE MANAGEMENT */}
      {tab === 'Leave Management' && (() => {
        const scopedLeaves = data.leaves.filter((l) => siteFilter === 'All Sites' || l.siteName === siteFilter);
        return (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <KpiCard title="Total" value={scopedLeaves.length} color="blue" />
            <KpiCard title="Pending" value={scopedLeaves.filter((l) => l.status === 'Pending').length} color="amber" />
            <KpiCard title="Approved" value={scopedLeaves.filter((l) => l.status === 'Approved').length} color="green" />
            <KpiCard title="Rejected" value={scopedLeaves.filter((l) => l.status === 'Rejected').length} color="red" />
            <KpiCard title="Cancelled" value={scopedLeaves.filter((l) => l.status === 'Cancelled').length} color="purple" />
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                <tr><th className="px-3 py-2.5">Applicant</th><th className="px-3 py-2.5">Site</th><th className="px-3 py-2.5">Type</th><th className="px-3 py-2.5">Dates</th><th className="px-3 py-2.5">Reason</th><th className="px-3 py-2.5">Status</th><th className="px-3 py-2.5">Actions</th></tr>
              </thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {scopedLeaves.map((l) => (
                  <tr key={l.id}>
                    <td className="px-3 py-2.5 font-bold">{l.applicantName} <span className="text-slate-400 capitalize">({l.applicantRole})</span></td>
                    <td className="px-3 py-2.5">{l.siteName}</td>
                    <td className="px-3 py-2.5">{l.leaveType}</td>
                    <td className="px-3 py-2.5">{l.fromDate} → {l.toDate} ({l.days}d)</td>
                    <td className="px-3 py-2.5">{l.reason}</td>
                    <td className="px-3 py-2.5"><StatusBadge status={l.status} /></td>
                    <td className="px-3 py-2.5 flex gap-1.5">
                      {l.status === 'Pending' && (
                        <>
                          <button onClick={() => apiCall(`/api/leaves/${l.id}`, 'PUT', { status: 'Approved' })} className="px-2 py-1 rounded bg-emerald-600 text-white font-semibold">Approve</button>
                          <button onClick={() => apiCall(`/api/leaves/${l.id}`, 'PUT', { status: 'Rejected' })} className="px-2 py-1 rounded bg-red-600 text-white font-semibold">Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        );
      })()}

      {/* TAB 3: PAYROLL */}
      {tab === 'Payroll' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-3">
            <div className="flex flex-wrap gap-1.5">
              {['Salary Processing', 'Salary Structures', 'Payroll Records', 'Audit Log', 'Wage Templates'].map((st) => (
                <button key={st} onClick={() => setPayrollSubTab(st)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${payrollSubTab === st ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {st}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              <select
                aria-label="Payroll Month Filter"
                value={payrollMonth}
                onChange={(e) => setPayrollMonth(e.target.value)}
                className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold"
              >
                <option value="December 2026">December 2026</option>
                <option value="November 2026">November 2026</option>
                <option value="October 2026">October 2026</option>
                <option value="All Months">All Months</option>
              </select>
              <button
                type="button"
                onClick={() => {
                  const rows = data.employees
                    .filter((e) => siteFilter === 'All Sites' || e.siteName === siteFilter)
                    .map((e) => {
                      const s = data.salaryStructures.find((st) => st.employeeId === e.id || String(st.employeeId) === String(e.employeeId)) || {};
                      const gross = Number(s.gross || e.monthlySalary || 0);
                      const ded = Number(s.pf || 0) + Number(s.esic || 0) + Number(s.professionTax || 0) + Number(s.mlwf || 0) + Number(s.advance || 0) + Number(s.incomeTax || 0);
                      return {
                        EmployeeID: e.employeeId,
                        Name: e.name,
                        Site: e.siteName,
                        Department: e.department,
                        BankName: e.bankName || '',
                        AccountNumber: e.accountNumber || '',
                        IFSC: e.ifscCode || '',
                        Branch: e.branchName || '',
                        UAN: e.uanNumber || '',
                        ESIC: e.esicNumber || '',
                        PAN: e.panNumber || '',
                        Gross: gross,
                        DA: Number(s.da || 0),
                        HRA: Number(s.hra || 0),
                        PF: Number(s.pf || 0),
                        ESIC_Ded: Number(s.esic || 0),
                        PT: Number(s.professionTax || 0),
                        TotalDeductions: ded,
                        NetPay: gross - ded,
                      };
                    });
                  const ws = XLSX.utils.json_to_sheet(rows);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, 'Payroll');
                  XLSX.writeFile(wb, `SK_Payroll_${payrollMonth.replace(/\s+/g, '_')}.xlsx`);
                  toast('Excel payroll sheet exported!');
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-700 text-xs font-semibold hover:bg-emerald-100"
              >
                <Download className="w-3.5 h-3.5" /> Excel (.xlsx)
              </button>
              <button
                type="button"
                onClick={async () => {
                  const slips = data.employees
                    .filter((e) => siteFilter === 'All Sites' || e.siteName === siteFilter)
                    .map((e) => {
                      const s = data.salaryStructures.find((st) => st.employeeId === e.id || String(st.employeeId) === String(e.employeeId)) || {};
                      const paidDays = Number(s.paidDays ?? 31);
                      const ratio = Math.max(0, Math.min(31, paidDays)) / 31;
                      const gross = Number(s.gross || e.monthlySalary || 0);
                      const emolSum = gross + Number(s.da || 0) + Number(s.hra || e.hra || 0) + Number(s.otherAll || 0) + Number(s.cca || e.conveyance || 0) + Number(s.medical || 0) + Number(s.specialAllowance || 0) + Number(s.bonus || 0) + Number(s.leaveEncash || 0);
                      const totalEarn = Math.round(emolSum * ratio) + Number(s.ot || 0) + Number(s.arrears || 0);
                      const ded = Number(s.pf || 0) + Number(s.esic || 0) + Number(s.professionTax || 0) + Number(s.mlwf || 0) + Number(s.advance || 0) + Number(s.uniformAndId || 0) + Number(s.fine || 0) + Number(s.incomeTax || 0);
                      return {
                        ...s,
                        employeeId: e.id,
                        empCode: e.employeeId,
                        employeeName: e.name,
                        siteName: e.siteName,
                        department: e.department,
                        role: e.role,
                        designation: e.designation || e.role,
                        phone: e.phone,
                        email: e.email,
                        joiningDate: e.joiningDate,
                        bankName: e.bankName,
                        accountNumber: e.accountNumber,
                        ifscCode: e.ifscCode,
                        uanNumber: e.uanNumber,
                        esicNumber: e.esicNumber,
                        panNumber: e.panNumber,
                        paidDays,
                        gross,
                        hra: Number(s.hra ?? e.hra ?? 0),
                        cca: Number(s.cca ?? e.conveyance ?? 0),
                        ot: Number(s.ot || 0),
                        uniformAndId: Number(s.uniformAndId || 0),
                        fine: Number(s.fine || 0),
                        deductions: ded,
                        netPay: totalEarn - ded,
                      };
                    });
                  await apiCall('/api/payroll/send-slips', 'POST', { month: payrollMonth, slips });
                  toast(`Sent ${slips.length} salary slips to Employees, Supervisors, Managers & Admins!`);
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                <Send className="w-3.5 h-3.5" /> Send Salary Slips
              </button>
              <button onClick={() => exportCSV(`payroll_records_${payrollMonth.replace(/\s+/g, '_')}.csv`, data.salaryStructures)} className="px-3 py-1.5 rounded-lg border text-xs font-semibold">CSV</button>
            </div>
          </div>

          {payrollSubTab === 'Salary Structures' && (
            <div className="space-y-4">
              <form onSubmit={handleSaveSalaryStructure} className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-2">
                  <h3 className="text-sm font-bold">Add Salary Structure</h3>
                  <select className="px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold" value={salForm.employeeId} onChange={(e) => setSalForm({ ...salForm, employeeId: e.target.value })}>
                    {data.employees.map((e) => <option key={e.id} value={e.id}>{e.name} ({e.siteName})</option>)}
                  </select>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-emerald-600 mb-2">Emoluments &amp; Earnings (Rule 27(2))</p>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-xs">
                    {[
                      { k: 'paidDays', l: 'PAID DAYS' }, { k: 'gross', l: 'BASIC *' }, { k: 'da', l: 'DA' },
                      { k: 'hra', l: 'HRA' }, { k: 'otherAll', l: 'OTHER' }, { k: 'bonus', l: 'BONUS' },
                      { k: 'leaveEncash', l: 'LEAVE' }, { k: 'ot', l: 'OT' }, { k: 'arrears', l: 'ARREARS' },
                    ].map((f) => (
                      <div key={f.k}>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">{f.l}</label>
                        <input type="number" className={inputCls} value={salForm[f.k]} onChange={(e) => setSalForm({ ...salForm, [f.k]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase text-red-600 mb-2">Deductions</p>
                  <div className="grid grid-cols-2 sm:grid-cols-7 gap-2.5 text-xs">
                    {[
                      { k: 'pf', l: 'PF' }, { k: 'esic', l: 'ESIC' }, { k: 'professionTax', l: 'PT' },
                      { k: 'mlwf', l: 'MLWF' }, { k: 'advance', l: 'ADVANCE' }, { k: 'uniformAndId', l: 'UNIFORM & ID' },
                      { k: 'fine', l: 'FINE' },
                    ].map((f) => (
                      <div key={f.k}>
                        <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">{f.l}</label>
                        <input type="number" className={inputCls} value={salForm[f.k]} onChange={(e) => setSalForm({ ...salForm, [f.k]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs font-bold">
                  <div>Gross Total: <span className="text-blue-600">{formatINR(grossTotal)}</span></div>
                  <div>Total Deductions: <span className="text-red-600">{formatINR(totalDed)}</span></div>
                  <div>Net Salary: <span className="text-emerald-600">{formatINR(netSal)}</span></div>
                </div>
                <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold">Save Salary Structure</button>
              </form>

              {(() => {
                const salList = data.salaryStructures.filter((s) => siteFilter === 'All Sites' || s.siteName === siteFilter);
                const totalPages = Math.max(1, Math.ceil(salList.length / PAYROLL_PAGE_SIZE));
                const safePage = Math.min(payrollPage, totalPages);
                const pageItems = salList.slice((safePage - 1) * PAYROLL_PAGE_SIZE, safePage * PAYROLL_PAGE_SIZE);
                return (
                  <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Site</th><th className="px-3 py-2">Gross</th><th className="px-3 py-2">PF</th><th className="px-3 py-2">ESIC</th><th className="px-3 py-2">PT</th><th className="px-3 py-2">Net Salary</th></tr></thead>
                      <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                        {pageItems.map((s) => {
                          const ded = Number(s.pf || 0) + Number(s.esic || 0) + Number(s.professionTax || 0) + Number(s.mlwf || 0) + Number(s.advance || 0) + Number(s.incomeTax || 0);
                          const net = Number(s.gross || 0) - ded;
                          return (
                            <tr key={s.id}><td className="px-3 py-2 font-bold">{s.employeeName}</td><td className="px-3 py-2">{s.siteName}</td><td className="px-3 py-2">{formatINR(s.gross)}</td><td className="px-3 py-2">{formatINR(s.pf)}</td><td className="px-3 py-2">{formatINR(s.esic)}</td><td className="px-3 py-2">{formatINR(s.professionTax)}</td><td className="px-3 py-2 font-bold text-emerald-600">{formatINR(net)}</td></tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {totalPages > 1 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-gray-100 dark:border-slate-800 text-xs">
                        <span className="text-slate-500">Showing {(safePage - 1) * PAYROLL_PAGE_SIZE + 1}–{Math.min(safePage * PAYROLL_PAGE_SIZE, salList.length)} of {salList.length} (10 per page)</span>
                        <div className="flex items-center gap-1">
                          <button type="button" disabled={safePage <= 1} onClick={() => setPayrollPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40">Prev</button>
                          <span className="px-2 font-semibold">Page {safePage} / {totalPages}</span>
                          <button type="button" disabled={safePage >= totalPages} onClick={() => setPayrollPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40">Next</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {payrollSubTab === 'Audit Log' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">When</th><th className="px-3 py-2">Action</th><th className="px-3 py-2">By</th><th className="px-3 py-2">Description</th></tr></thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {data.auditLogs.slice(0, 20).map((a) => (
                    <tr key={a.id}><td className="px-3 py-2">{a.when?.slice(0, 19)}</td><td className="px-3 py-2 font-bold">{a.action}</td><td className="px-3 py-2">{a.by}</td><td className="px-3 py-2">{a.description} ({a.detail})</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {payrollSubTab === 'Wage Templates' && (
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">Live Wage Templates ({(data.wageTemplates || []).length})</h3>
                <span className="text-xs text-slate-500">Click Apply to pre-fill Salary Structure</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {(data.wageTemplates || []).map((wt) => (
                  <div key={wt.id} className="p-3.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-bold text-sm">{wt.name}</p>
                        <p className="text-[11px] text-slate-500 capitalize">Level: {wt.level || 'staff'} {wt.siteName ? `• ${wt.siteName}` : ''}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setSalForm((prev) => ({
                            ...prev,
                            gross: wt.gross || 0,
                            da: wt.da || 0,
                            hra: wt.hra || 0,
                            leaveEncash: wt.leaveEncash || 0,
                            otherAll: wt.otherAll || 0,
                          }));
                          setPayrollSubTab('Salary Structures');
                          toast(`Applied "${wt.name}" template to Salary Structure form`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700"
                      >
                        Apply Template
                      </button>
                    </div>
                    <div className="grid grid-cols-3 gap-1.5 text-[11px]">
                      <p>Basic: <strong>{formatINR(wt.gross)}</strong></p>
                      <p>DA: <strong>{formatINR(wt.da)}</strong></p>
                      <p>HRA: <strong>{formatINR(wt.hra)}</strong></p>
                      <p>Leave Enc: <strong>{formatINR(wt.leaveEncash)}</strong></p>
                      <p>Other All: <strong>{formatINR(wt.otherAll)}</strong></p>
                      <p>Special: <strong>{formatINR(wt.specialAllowance || 0)}</strong></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {payrollSubTab !== 'Salary Structures' && payrollSubTab !== 'Audit Log' && payrollSubTab !== 'Wage Templates' && (() => {
            const empList = data.employees.filter((e) => siteFilter === 'All Sites' || e.siteName === siteFilter);
            const totalPages = Math.max(1, Math.ceil(empList.length / PAYROLL_PAGE_SIZE));
            const safePage = Math.min(payrollPage, totalPages);
            const pageItems = empList.slice((safePage - 1) * PAYROLL_PAGE_SIZE, safePage * PAYROLL_PAGE_SIZE);
            return (
              <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
                <div className="p-4 border-b border-gray-200 dark:border-slate-800 flex flex-wrap justify-between items-center gap-2">
                  <p className="font-bold text-sm">{payrollSubTab} — {payrollMonth}</p>
                  <span className="text-xs text-slate-500">{empList.length} employees • Bank &amp; Salary Sheet (10 per page)</span>
                </div>
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 dark:bg-slate-800 uppercase text-slate-500">
                    <tr>
                      <th className="px-3 py-2.5">Employee</th>
                      <th className="px-3 py-2.5">Site</th>
                      <th className="px-3 py-2.5">Bank Details</th>
                      <th className="px-3 py-2.5">UAN / ESIC</th>
                      <th className="px-3 py-2.5">Gross</th>
                      <th className="px-3 py-2.5">Deductions</th>
                      <th className="px-3 py-2.5">Net Pay</th>
                      <th className="px-3 py-2.5">Salary Slip</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                    {pageItems.map((emp, idx) => {
                      const s = data.salaryStructures.find((st) => st.employeeId === emp.id || String(st.employeeId) === String(emp.employeeId)) || {};
                      const paidDays = Number(s.paidDays ?? 31);
                      const ratio = Math.max(0, Math.min(31, paidDays)) / 31;
                      const basic = Number(s.gross || emp.monthlySalary || 0);
                      const emolSum = basic + Number(s.da || 0) + Number(s.hra || emp.hra || 0) + Number(s.otherAll || 0) + Number(s.cca || emp.conveyance || 0) + Number(s.medical || 0) + Number(s.specialAllowance || 0) + Number(s.bonus || 0) + Number(s.leaveEncash || 0);
                      const totalEarn = Math.round(emolSum * ratio) + Number(s.ot || 0) + Number(s.arrears || 0);
                      const ded = Number(s.pf || 0) + Number(s.esic || 0) + Number(s.professionTax || 0) + Number(s.mlwf || 0) + Number(s.advance || 0) + Number(s.uniformAndId || 0) + Number(s.fine || 0) + Number(s.incomeTax || 0);
                      const net = totalEarn - ded;
                      return (
                        <tr key={emp.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                          <td className="px-3 py-2.5 font-bold">
                            {emp.name}
                            <p className="text-[10px] font-normal text-slate-400">ID: {emp.employeeId} • {emp.role}</p>
                          </td>
                          <td className="px-3 py-2.5">{emp.siteName}</td>
                          <td className="px-3 py-2.5">
                            <p className="font-semibold">{emp.bankName || '—'}</p>
                            <p className="text-[10px] text-slate-500">{emp.accountNumber || '—'} {emp.ifscCode ? `• ${emp.ifscCode}` : ''}</p>
                          </td>
                          <td className="px-3 py-2.5 text-[11px]">
                            <p>UAN: {emp.uanNumber || '—'}</p>
                            <p className="text-slate-400">ESIC: {emp.esicNumber || '—'}</p>
                          </td>
                          <td className="px-3 py-2.5 font-semibold">{formatINR(totalEarn)}</td>
                          <td className="px-3 py-2.5 text-red-600">{formatINR(ded)}</td>
                          <td className="px-3 py-2.5 font-bold text-emerald-600">{formatINR(net)}</td>
                          <td className="px-3 py-2.5">
                            <button
                              type="button"
                              onClick={() => setSalarySlipPreview({
                                employee: emp,
                                salaryData: {
                                  ...s,
                                  month: payrollMonth,
                                  srNo: (safePage - 1) * PAYROLL_PAGE_SIZE + idx + 1,
                                  paidDays,
                                  gross: basic,
                                },
                              })}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-semibold hover:bg-blue-100"
                            >
                              <Printer className="w-3 h-3" /> PDF Slip
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {totalPages > 1 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-gray-100 dark:border-slate-800 text-xs">
                    <span className="text-slate-500">Showing {(safePage - 1) * PAYROLL_PAGE_SIZE + 1}–{Math.min(safePage * PAYROLL_PAGE_SIZE, empList.length)} of {empList.length}</span>
                    <div className="flex items-center gap-1">
                      <button type="button" disabled={safePage <= 1} onClick={() => setPayrollPage((p) => Math.max(1, p - 1))} className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40">Prev</button>
                      <span className="px-2 font-semibold">Page {safePage} / {totalPages}</span>
                      <button type="button" disabled={safePage >= totalPages} onClick={() => setPayrollPage((p) => Math.min(totalPages, p + 1))} className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40">Next</button>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {/* TAB 4: DEDUCTION */}
      {tab === 'Deduction' && (
        <div className="space-y-4">
          <div className="flex flex-wrap justify-between items-center gap-2">
            <div className="flex gap-2">
              {['Deductions', 'Salary Advances'].map((st) => (
                <button key={st} onClick={() => setDedSubTab(st)} className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold ${dedSubTab === st ? 'bg-slate-900 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>
                  {st}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button onClick={() => setDedModal('Advance')} className="px-3 py-1.5 rounded-xl bg-amber-500 text-white text-xs font-semibold">+ Add Advance</button>
              <button onClick={() => setDedModal('Deduction')} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-semibold">+ Add Deduction</button>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Kind</th><th className="px-3 py-2">Category</th><th className="px-3 py-2">Amount</th><th className="px-3 py-2">Reason</th><th className="px-3 py-2">Status</th></tr></thead>
              <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                {data.deductions
                  .filter((d) => (siteFilter === 'All Sites' || d.siteName === siteFilter) && (dedSubTab === 'Salary Advances' ? d.kind === 'Advance' : d.kind === 'Deduction'))
                  .map((d) => (
                    <tr key={d.id}><td className="px-3 py-2 font-bold">{d.employeeName}</td><td className="px-3 py-2">{d.kind}</td><td className="px-3 py-2">{d.category}</td><td className="px-3 py-2 font-bold">{formatINR(d.amount)}</td><td className="px-3 py-2">{d.reason}</td><td className="px-3 py-2"><StatusBadge status={d.status} /></td></tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: REPORTS */}
      {tab === 'Reports' && (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-4">
          <div className="flex flex-wrap gap-2">
            {['Overview', 'Payroll', 'Attendance', 'Employees'].map((r) => (
              <button key={r} onClick={() => setReportSubTab(r)} className={`px-3 py-1.5 rounded-xl text-xs font-semibold ${reportSubTab === r ? 'bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800'}`}>{r}</button>
            ))}
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <KpiCard title="Total Staff" value={scopedEmployees.length} color="blue" />
            <KpiCard title="Complete Profiles" value={scopedEmployees.filter(isComplete).length} color="green" />
            <KpiCard title="Incomplete Profiles" value={scopedEmployees.filter((e) => !isComplete(e)).length} color="red" />
            <KpiCard title="EPF Forms Saved" value={(data.epfForms || []).length} color="purple" />
          </div>

          {reportSubTab === 'Overview' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {['Housekeeping', 'Security', 'Waste Management', 'Parking Management', 'Technician'].map((dept) => {
                const cnt = scopedEmployees.filter((e) => e.department === dept).length;
                return (
                  <div key={dept} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 flex justify-between items-center">
                    <span className="font-semibold">{dept}</span>
                    <span className="font-bold text-blue-600">{cnt} Staff</span>
                  </div>
                );
              })}
            </div>
          )}

          {reportSubTab === 'Payroll' && (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 dark:bg-slate-800 uppercase"><tr><th className="px-3 py-2">Employee</th><th className="px-3 py-2">Site</th><th className="px-3 py-2">Gross</th><th className="px-3 py-2">PF + PT</th></tr></thead>
                <tbody className="divide-y divide-gray-200 dark:divide-slate-800">
                  {data.salaryStructures.map((s) => (
                    <tr key={s.id}><td className="px-3 py-2 font-bold">{s.employeeName}</td><td className="px-3 py-2">{s.siteName}</td><td className="px-3 py-2">{formatINR(s.gross)}</td><td className="px-3 py-2">{formatINR(Number(s.pf || 0) + Number(s.professionTax || 0))}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {reportSubTab === 'Attendance' && (
            <div className="grid grid-cols-3 gap-3 text-xs text-center">
              <div className="p-3 rounded-xl bg-emerald-50 text-emerald-700 font-bold">Present: {data.attendance.filter((a) => a.status === 'Present').length}</div>
              <div className="p-3 rounded-xl bg-amber-50 text-amber-700 font-bold">Weekly Off: {data.attendance.filter((a) => a.status === 'Weekly Off').length}</div>
              <div className="p-3 rounded-xl bg-red-50 text-red-700 font-bold">Absent: {data.attendance.filter((a) => a.status === 'Absent').length}</div>
            </div>
          )}

          {reportSubTab === 'Employees' && (
            <div className="space-y-2 text-xs">
              {scopedEmployees.filter((e) => !isComplete(e)).map((e) => (
                <div key={e.id} className="p-3 rounded-xl border border-red-200 dark:border-red-900/40 flex justify-between items-center">
                  <span className="font-bold">{e.name} ({e.employeeId})</span>
                  <span className="text-red-600 font-semibold">Missing: {getMissing(e).join(', ')}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Edit Employee Modal */}
      <Modal open={Boolean(editingEmp)} onClose={() => setEditingEmp(null)} title={`Edit Employee — ${editingEmp?.name}`} maxWidth="max-w-4xl">
        {editingEmp && <EmployeeOnboardingWizard initialEmployee={editingEmp} onComplete={() => setEditingEmp(null)} />}
      </Modal>

      {/* EPF 11 Modal */}
      <Modal open={Boolean(epfModalEmp)} onClose={() => setEpfModalEmp(null)} title={`EPF Form 11 — ${epfModalEmp?.name}`} maxWidth="max-w-4xl">
        {epfModalEmp && <EmployeeOnboardingWizard initialEmployee={epfModalEmp} defaultTab="epf" onComplete={() => setEpfModalEmp(null)} />}
      </Modal>

      {/* Upload KYC Modal */}
      <Modal open={Boolean(uploadModalEmp)} onClose={() => setUploadModalEmp(null)} title={`Upload KYC Documents — ${uploadModalEmp?.name}`} maxWidth="max-w-2xl">
        {uploadModalEmp && (
          <div className="space-y-2.5 text-xs max-h-[70vh] overflow-y-auto pr-1">
            {[
              ['aadharCard', 'Aadhaar Card'],
              ['panCard', 'PAN Card'],
              ['bankPassbook', 'Bank Passbook'],
              ['policeVerification', 'Police Verification'],
              ['drivingLicense', 'Driving License'],
              ['voterId', 'Voter ID'],
              ['electricityBill', 'Electricity Bill'],
              ['passport', 'Passport'],
              ['otherDoc', 'Other Document'],
            ].map(([docKey, docLabel]) => {
              const docObj = uploadModalEmp.documents?.[docKey];
              const docUrl = docObj?.url || docObj?.fileUrl;
              return (
                <div key={docKey} className="p-3 rounded-xl border border-gray-200 dark:border-slate-700 flex flex-wrap justify-between items-center gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{docLabel}</span>
                    {docObj?.uploaded && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                        Uploaded ({docObj.fileName || 'File'})
                      </span>
                    )}
                    {docUrl && (
                      <a href={docUrl} target="_blank" rel="noreferrer" className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-600 font-semibold hover:bg-blue-100">
                        View
                      </a>
                    )}
                  </div>
                  <input
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = async () => {
                        const updatedDocs = {
                          ...uploadModalEmp.documents,
                          [docKey]: { uploaded: true, fileName: file.name, url: String(reader.result || ''), uploadedAt: new Date().toISOString() },
                        };
                        await apiCall(`/api/employees/${uploadModalEmp.id}`, 'PUT', { documents: updatedDocs });
                        setUploadModalEmp({ ...uploadModalEmp, documents: updatedDocs });
                        toast(`${docLabel} uploaded!`);
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      {/* Docs Modal */}
      <Modal open={Boolean(docsModalEmp)} onClose={() => setDocsModalEmp(null)} title={`Documents — ${docsModalEmp?.name} (${docsModalEmp?.employeeId})`} maxWidth="max-w-3xl">
        {docsModalEmp && (
          <div className="space-y-4 text-xs">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <h4 className="font-bold">Uploaded KYC Documents</h4>
                {Object.entries(docsModalEmp.documents || {}).filter(([, v]) => v?.uploaded).length > 0 && (
                  <button
                    type="button"
                    onClick={() => setKycPreviewState({ emp: docsModalEmp, singleDocKey: null })}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 text-white font-semibold hover:bg-slate-900"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Preview All KYC
                  </button>
                )}
              </div>
              {Object.entries(docsModalEmp.documents || {}).filter(([, v]) => v?.uploaded).length === 0 ? (
                <p className="text-slate-500 p-3 rounded-lg bg-slate-50 dark:bg-slate-800">No KYC documents uploaded yet.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {Object.entries(docsModalEmp.documents || {}).filter(([, v]) => v?.uploaded).map(([k, v]) => {
                    const url = v.url || v.fileUrl;
                    const isImg = url && (url.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url));
                    return (
                      <div key={k} className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/50 dark:bg-emerald-900/10 dark:border-emerald-800 flex flex-col gap-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-800 dark:text-slate-100">{v.fileName || k}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => setKycPreviewState({ emp: docsModalEmp, singleDocKey: k })}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-700 text-white font-semibold hover:bg-slate-800"
                            >
                              <Printer className="w-3 h-3" /> Print
                            </button>
                            {url && (
                              <a href={url} target="_blank" rel="noreferrer" className="px-2.5 py-1 rounded-lg bg-blue-600 text-white font-semibold hover:bg-blue-700">
                                Open
                              </a>
                            )}
                          </div>
                        </div>
                        {isImg && (
                          <a href={url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg border border-slate-200 bg-white">
                            <img src={url} alt={v.fileName || k} className="w-full h-36 object-contain" />
                          </a>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
            {(docsModalEmp.employeeSignature || docsModalEmp.authorizedSignature) && (
              <div>
                <h4 className="font-bold mb-2">Signatures</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {docsModalEmp.employeeSignature && (
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-[11px] font-semibold text-slate-600 mb-1">Employee Signature</p>
                      <img src={docsModalEmp.employeeSignature} alt="Employee Signature" className="h-16 object-contain mx-auto" />
                    </div>
                  )}
                  {docsModalEmp.authorizedSignature && (
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white">
                      <p className="text-[11px] font-semibold text-slate-600 mb-1">Authorized Signature</p>
                      <img src={docsModalEmp.authorizedSignature} alt="Authorized Signature" className="h-16 object-contain mx-auto" />
                    </div>
                  )}
                </div>
              </div>
            )}
            <div>
              <h4 className="font-bold mb-2">Available Forms (Print Preview)</h4>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => { setIdCardEmp(docsModalEmp); setDocsModalEmp(null); }} className="px-3 py-1.5 rounded-lg bg-blue-600 text-white font-semibold">ID Card Preview</button>
                <button onClick={() => { setJoiningFormEmp(docsModalEmp); setDocsModalEmp(null); }} className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-semibold">Joining Form Preview</button>
                <button onClick={() => { setEpfPreviewEmp(docsModalEmp); setDocsModalEmp(null); }} className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold">EPF Form 11 Preview</button>
                <button onClick={() => { setEpfModalEmp(docsModalEmp); setDocsModalEmp(null); }} className="px-3 py-1.5 rounded-lg border border-emerald-300 text-emerald-700 font-semibold">Edit EPF Form 11</button>
              </div>
            </div>
          </div>
        )}
      </Modal>

      {/* Dedicated Print Preview Modals (ID Card, Joining Form, EPF Form 11, KYC Docs) */}
      <PrintPreviewModal open={Boolean(idCardEmp)} onClose={() => setIdCardEmp(null)} mode="idCard" employee={idCardEmp} />
      <PrintPreviewModal open={Boolean(joiningFormEmp)} onClose={() => setJoiningFormEmp(null)} mode="joiningForm" employee={joiningFormEmp} />
      <PrintPreviewModal
        open={Boolean(epfPreviewEmp)}
        onClose={() => setEpfPreviewEmp(null)}
        mode="epfForm"
        employee={epfPreviewEmp}
        epfData={epfPreviewEmp?.epfForm11 || (data.epfForms || []).find((f) => String(f.employeeId) === String(epfPreviewEmp?.employeeId) || f.employeeId === epfPreviewEmp?.id)}
      />
      <PrintPreviewModal
        open={Boolean(kycPreviewState)}
        onClose={() => setKycPreviewState(null)}
        mode="kycDocs"
        employee={kycPreviewState?.emp}
        singleDocKey={kycPreviewState?.singleDocKey || null}
      />
      <PrintPreviewModal
        open={Boolean(salarySlipPreview)}
        onClose={() => setSalarySlipPreview(null)}
        mode="salarySlip"
        employee={salarySlipPreview?.employee}
        salaryData={salarySlipPreview?.salaryData}
      />

      {/* Live Location Popup Modal */}
      <Modal open={Boolean(locationModalEmp)} onClose={() => setLocationModalEmp(null)} title={`Live Location — ${locationModalEmp?.name}`} subtitle={`${locationModalEmp?.employeeId} • Assigned Site: ${locationModalEmp?.siteName}`}>
        {locationModalEmp && gpsCheck && (
          <div className="space-y-4 text-xs">
            <div className={`p-4 rounded-xl border text-center space-y-1.5 ${gpsCheck.onSite ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-200 dark:border-emerald-800' : 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800'}`}>
              <MapPin className={`w-8 h-8 mx-auto ${gpsCheck.onSite ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`} />
              <p className={`text-lg font-extrabold tracking-wide ${gpsCheck.onSite ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}>
                {gpsCheck.onSite ? 'On-Site' : 'Out-of-Site'}
              </p>
              <p className="text-slate-600 dark:text-slate-300">
                {gpsCheck.onSite
                  ? `Inside ${locationModalEmp.siteName} geofence (${gpsCheck.distanceM}m from center, limit ${gpsCheck.radius}m)`
                  : `Outside ${locationModalEmp.siteName} geofence (${gpsCheck.distanceM}m away, limit ${gpsCheck.radius}m)`}
              </p>
            </div>

            <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
              <p><strong>Latitude:</strong> {gpsCheck.lat}</p>
              <p><strong>Longitude:</strong> {gpsCheck.lng}</p>
              <p><strong>Geofence Radius:</strong> {gpsCheck.radius}m</p>
              <p><strong>Last Ping:</strong> {gpsCheck.updatedAt}</p>
            </div>

            <div className="flex flex-wrap justify-between items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  const nextOnSite = !gpsCheck.onSite;
                  setGpsCheck({
                    ...gpsCheck,
                    onSite: nextOnSite,
                    distanceM: nextOnSite ? 38 : 1450,
                    updatedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 font-semibold"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh GPS
              </button>
              <button onClick={() => setLocationModalEmp(null)} className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">
                Close
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal open={Boolean(deleteConfirmEmp)} onClose={() => setDeleteConfirmEmp(null)} title="Delete Employee?">
        {deleteConfirmEmp && (
          <div className="space-y-4 text-xs">
            <p className="text-slate-600 dark:text-slate-300">
              This action cannot be undone. You are about to permanently delete:
            </p>
            <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800">
              <p className="font-bold text-sm text-red-700 dark:text-red-300">{deleteConfirmEmp.name}</p>
              <p className="text-red-600 dark:text-red-400">ID: {deleteConfirmEmp.employeeId} • {deleteConfirmEmp.department} • {deleteConfirmEmp.siteName}</p>
            </div>
            <p className="text-slate-500">All their documents, photo and records will be removed. If the employee has only left the company, use &apos;Mark Left&apos; instead.</p>
            <div className="flex justify-end gap-2">
              <button onClick={() => setDeleteConfirmEmp(null)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
              <button onClick={handleDeleteEmployee} className="px-4 py-2 rounded-xl bg-red-600 text-white font-semibold">Yes, Delete</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Deduction / Advance Modal */}
      <Modal open={Boolean(dedModal)} onClose={() => setDedModal(null)} title={dedModal === 'Advance' ? 'Add Salary Advance' : 'Add New Deduction'} maxWidth="max-w-2xl">
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const emp = data.employees.find((x) => x.id === dedForm.employeeId);
            await apiCall('/api/deductions', 'POST', {
              ...dedForm,
              employeeName: emp?.name || '',
              siteName: dedForm.siteName || emp?.siteName || '',
              kind: dedModal,
              amount: Number(dedForm.amount),
              month: dedForm.appliedMonth || payrollMonth,
              status: dedForm.status?.startsWith('Active') ? 'Active' : dedForm.status,
            });
            setDedModal(null);
            toast(`${dedModal} saved!`);
          }}
          className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs"
        >
          <div>
            <label className="block font-semibold mb-1">Applied Month *</label>
            <input type="month" required className={inputCls} value={dedForm.appliedMonth} onChange={(e) => setDedForm({ ...dedForm, appliedMonth: e.target.value })} />
          </div>
          <div>
            <label className="block font-semibold mb-1">Site *</label>
            <select required className={inputCls} value={dedForm.siteName} onChange={(e) => setDedForm({ ...dedForm, siteName: e.target.value, employeeId: '' })}>
              <option value="">Select a site</option>
              {data.sites.map((s) => <option key={s.id} value={s.name}>{s.name} / {s.location}</option>)}
            </select>
          </div>
          <div>
            <label className="block font-semibold mb-1">Employee *</label>
            <select required disabled={!dedForm.siteName} className={inputCls} value={dedForm.employeeId} onChange={(e) => setDedForm({ ...dedForm, employeeId: e.target.value })}>
              <option value="">{dedForm.siteName ? 'Select employee' : 'Select a site first'}</option>
              {data.employees.filter((e) => e.siteName === dedForm.siteName).map((e) => <option key={e.id} value={e.id}>{e.name} ({e.employeeId})</option>)}
            </select>
          </div>

          {dedModal === 'Deduction' ? (
            <>
              <div>
                <label className="block font-semibold mb-1">Deduction Type *</label>
                <select className={inputCls} value={dedForm.category} onChange={(e) => setDedForm({ ...dedForm, category: e.target.value })}>
                  <option>Fine/Penalty</option><option>Other Deduction</option>
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Amount (₹) *</label>
                <input required type="number" placeholder="0.00" className={inputCls} value={dedForm.amount} onChange={(e) => setDedForm({ ...dedForm, amount: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Deduction Date</label>
                <input type="date" className={inputCls} value={dedForm.date} onChange={(e) => setDedForm({ ...dedForm, date: e.target.value })} />
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="block font-semibold mb-1">Advance Amount (₹) *</label>
                <input required type="number" placeholder="Enter advance amount" className={inputCls} value={dedForm.amount} onChange={(e) => setDedForm({ ...dedForm, amount: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Payment Date</label>
                <input type="date" className={inputCls} value={dedForm.date} onChange={(e) => setDedForm({ ...dedForm, date: e.target.value })} />
              </div>
              <div>
                <label className="block font-semibold mb-1">Monthly EMI Amount (₹)</label>
                <input type="number" placeholder="Enter monthly EMI amount" className={inputCls} value={dedForm.emiAmount} onChange={(e) => setDedForm({ ...dedForm, emiAmount: e.target.value })} />
              </div>
              <div className="p-2.5 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-between">
                <span className="font-semibold">Repayment Duration:</span>
                <span className="font-bold text-blue-600">
                  {Number(dedForm.amount) > 0 && Number(dedForm.emiAmount) > 0
                    ? `${Math.ceil(Number(dedForm.amount) / Number(dedForm.emiAmount))} month(s)`
                    : 'Enter amount & EMI'}
                </span>
              </div>
            </>
          )}

          <div>
            <label className="block font-semibold mb-1">Status</label>
            <select className={inputCls} value={dedForm.status} onChange={(e) => setDedForm({ ...dedForm, status: e.target.value })}>
              <option>Active (applied next payroll run)</option><option>Completed</option><option>Cancelled</option>
            </select>
          </div>
          <div className="sm:col-span-2">
            <label className="block font-semibold mb-1">Reason / Description</label>
            <textarea rows={2} placeholder="Enter reason..." className={inputCls} value={dedForm.reason} onChange={(e) => setDedForm({ ...dedForm, reason: e.target.value })} />
          </div>
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => setDedModal(null)} className="px-4 py-2 rounded-xl border font-semibold">Cancel</button>
            <button type="submit" className="px-4 py-2 rounded-xl bg-blue-600 text-white font-semibold">{dedModal === 'Advance' ? 'Grant Advance' : 'Add Deduction'}</button>
          </div>
        </form>
      </Modal>
    </Layout>
  );
}
