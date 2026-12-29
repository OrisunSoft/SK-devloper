import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Search, Users, UserCheck, UserX, FileCheck2, Camera, Download,
  Printer, Phone, Mail, MapPin, Building2, CreditCard, Shield, Shirt, ExternalLink, CheckCircle2, XCircle,
  LayoutGrid, List, ChevronLeft, ChevronRight,
} from 'lucide-react';
import Layout from '../components/Layout';
import PrintPreviewModal from '../components/PrintPreviewModal';
import { KpiCard, StatusBadge, Modal } from '../components/UI';
import { useApp, formatINR, exportCSV } from '../context/AppContext';

const KYC_SLOTS = [
  ['aadharCard', 'Aadhaar Card'],
  ['panCard', 'PAN Card'],
  ['bankPassbook', 'Bank Passbook'],
  ['policeVerification', 'Police Verification'],
  ['drivingLicense', 'Driving License'],
  ['voterId', 'Voter ID'],
  ['electricityBill', 'Electricity Bill'],
  ['passport', 'Passport'],
  ['otherDoc', 'Other Document'],
];

export default function EmployeeDirectoryPage() {
  const { user, data } = useApp();
  const [searchParams, setSearchParams] = useSearchParams();

  const isScoped = (user.role === 'manager' || user.role === 'supervisor') && (user.assignedSites || []).length > 0;
  const allowedSitesLower = useMemo(
    () => new Set((user.assignedSites || []).map((s) => String(s).toLowerCase())),
    [user.assignedSites]
  );

  const scopedEmployees = useMemo(() => {
    const all = data.employees || [];
    if (!isScoped) return all;
    return all.filter((e) => allowedSitesLower.has(String(e.siteName || '').toLowerCase()));
  }, [data.employees, isScoped, allowedSitesLower]);

  const scopedSites = useMemo(() => {
    const all = data.sites || [];
    if (!isScoped) return all;
    return all.filter((s) => allowedSitesLower.has(String(s.name || '').toLowerCase()));
  }, [data.sites, isScoped, allowedSitesLower]);

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [siteFilter, setSiteFilter] = useState('All Sites');
  const [deptFilter, setDeptFilter] = useState('All Departments');
  const [statusFilter, setStatusFilter] = useState('All');
  const [kycFilter, setKycFilter] = useState('All');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' | 'list'
  const [currentPage, setCurrentPage] = useState(1);
  const PAGE_SIZE = 20;
  const [selectedEmp, setSelectedEmp] = useState(null);
  const [previewState, setPreviewState] = useState(null); // { mode, emp, singleDocKey }

  useEffect(() => {
    const qParam = searchParams.get('q');
    if (qParam !== null) setQuery(qParam);
    const empIdParam = searchParams.get('emp');
    if (empIdParam) {
      const found = scopedEmployees.find(
        (e) => String(e.id) === String(empIdParam) || String(e.employeeId) === String(empIdParam)
      );
      if (found) setSelectedEmp(found);
    }
  }, [searchParams, scopedEmployees]);

  const departments = useMemo(() => {
    const set = new Set(scopedEmployees.map((e) => e.department).filter(Boolean));
    return ['All Departments', ...Array.from(set).sort()];
  }, [scopedEmployees]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return scopedEmployees.filter((e) => {
      if (siteFilter !== 'All Sites' && String(e.siteName || '').toLowerCase() !== siteFilter.toLowerCase()) return false;
      if (deptFilter !== 'All Departments' && e.department !== deptFilter) return false;
      if (statusFilter !== 'All' && e.status !== statusFilter) return false;
      const docCount = Object.values(e.documents || {}).filter((d) => d?.uploaded).length;
      if (kycFilter === 'With KYC' && docCount === 0) return false;
      if (kycFilter === 'Missing KYC' && docCount > 0) return false;
      if (!q) return true;
      return (
        String(e.name || '').toLowerCase().includes(q) ||
        String(e.employeeId || '').toLowerCase().includes(q) ||
        String(e.phone || '').toLowerCase().includes(q) ||
        String(e.email || '').toLowerCase().includes(q) ||
        String(e.siteName || '').toLowerCase().includes(q) ||
        String(e.aadharNumber || '').toLowerCase().includes(q) ||
        String(e.panNumber || '').toLowerCase().includes(q) ||
        String(e.uanNumber || '').toLowerCase().includes(q)
      );
    });
  }, [scopedEmployees, query, siteFilter, deptFilter, statusFilter, kycFilter]);

  const activeCount = scopedEmployees.filter((e) => e.status === 'Active').length;
  const leftCount = scopedEmployees.filter((e) => e.status !== 'Active').length;
  const kycUploadedCount = scopedEmployees.filter((e) => Object.values(e.documents || {}).some((d) => d?.uploaded)).length;
  const faceCount = scopedEmployees.filter((e) => e.faceRegistered).length;

  const openProfile = (emp) => {
    setSelectedEmp(emp);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('emp', emp.id);
      return next;
    });
  };

  const closeProfile = () => {
    setSelectedEmp(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete('emp');
      return next;
    });
  };

  const empSig = selectedEmp?.signatures?.employee || selectedEmp?.employeeSignature || '';
  const authSig = selectedEmp?.signatures?.authorized || selectedEmp?.authorizedSignature || '';
  const matchedEpf = selectedEmp
    ? selectedEmp.epfForm11 || (data.epfForms || []).find((f) => String(f.employeeId) === String(selectedEmp.employeeId) || f.employeeId === selectedEmp.id)
    : null;

  return (
    <Layout
      title="Employee Directory"
      subtitle={`Complete staff profiles, contact, statutory, uniform & KYC records (${scopedEmployees.length} employees)`}
    >
      <div className="space-y-5">
        {/* KPI Row */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          <KpiCard title="Total Staff" value={scopedEmployees.length} icon={Users} color="blue" />
          <KpiCard title="Active Staff" value={activeCount} icon={UserCheck} color="emerald" />
          <KpiCard title="Left / Inactive" value={leftCount} icon={UserX} color="rose" />
          <KpiCard title="With KYC Docs" value={kycUploadedCount} icon={FileCheck2} color="indigo" />
          <KpiCard title="Face Registered" value={faceCount} icon={Camera} color="amber" />
        </div>

        {/* Filter Bar */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => { setQuery(e.target.value); setCurrentPage(1); }}
                placeholder="Search by Name, Employee ID, Phone, Aadhaar, PAN, UAN or Site..."
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <select
              value={siteFilter}
              onChange={(e) => { setSiteFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="All Sites">All Sites ({scopedSites.length})</option>
              {scopedSites.map((s) => (
                <option key={s.id} value={s.name}>{s.name}</option>
              ))}
            </select>
            <select
              value={deptFilter}
              onChange={(e) => { setDeptFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => { setStatusFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Left">Left</option>
              <option value="Inactive">Inactive</option>
            </select>
            <select
              value={kycFilter}
              onChange={(e) => { setKycFilter(e.target.value); setCurrentPage(1); }}
              className="px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-medium"
            >
              <option value="All">All KYC</option>
              <option value="With KYC">With KYC Docs</option>
              <option value="Missing KYC">Missing KYC Docs</option>
            </select>
            <button
              type="button"
              onClick={() => exportCSV(
                filtered.map((e) => ({
                  EmployeeID: e.employeeId,
                  Name: e.name,
                  Site: e.siteName,
                  Department: e.department,
                  Role: e.role,
                  Status: e.status,
                  Phone: e.phone,
                  Email: e.email,
                  DOJ: e.dateOfJoining,
                  DOB: e.dob,
                  Gender: e.gender,
                  BloodGroup: e.bloodGroup,
                  Aadhaar: e.aadharNumber,
                  PAN: e.panNumber,
                  UAN: e.uanNumber,
                  ESIC: e.esicNumber,
                  Bank: e.bankName,
                  AccountNo: e.accountNumber,
                  IFSC: e.ifscCode,
                  MonthlySalary: e.monthlySalary,
                })),
                'employee-directory.csv'
              )}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500">
              Showing <strong>{filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1}–{Math.min(currentPage * PAGE_SIZE, filtered.length)}</strong> of <strong>{filtered.length}</strong> employees (20 per page)
            </p>
            <div className="inline-flex rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden bg-slate-50 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold ${viewMode === 'grid' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
              >
                <LayoutGrid className="w-3.5 h-3.5" /> Grid
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
              >
                <List className="w-3.5 h-3.5" /> List
              </button>
            </div>
          </div>
        </div>

        {/* Directory Grid / List View (20 per page) */}
        {(() => {
          const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
          const safePage = Math.min(currentPage, totalPages);
          const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

          if (filtered.length === 0) {
            return (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-10 text-center text-sm text-slate-500">
                No employees match your search or filter criteria.
              </div>
            );
          }

          return (
            <>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {pageItems.map((emp) => {
                    const docCount = Object.values(emp.documents || {}).filter((d) => d?.uploaded).length;
                    return (
                      <div
                        key={emp.id}
                        onClick={() => openProfile(emp)}
                        className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 p-4 shadow-sm hover:shadow-md hover:border-blue-300 dark:hover:border-blue-700 transition-all cursor-pointer flex flex-col justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative shrink-0">
                            <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center font-bold text-blue-700 text-base border border-slate-200 dark:border-slate-700">
                              {emp.photo ? (
                                <img src={emp.photo} alt={emp.name} className="w-full h-full object-cover" />
                              ) : (
                                (emp.name || 'SK').slice(0, 2).toUpperCase()
                              )}
                            </div>
                            <span
                              className={`absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 ${
                                emp.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'
                              }`}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">{emp.name}</h3>
                              <StatusBadge status={emp.status} />
                            </div>
                            <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold">
                              ID: {emp.employeeId || 'N/A'} • {emp.role || 'Staff'}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {emp.department} • {emp.siteName || 'Unassigned'}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5 text-[11px] text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5">
                          <p className="truncate"><span className="text-slate-400">Phone:</span> {emp.phone || '—'}</p>
                          <p className="truncate"><span className="text-slate-400">DOJ:</span> {emp.dateOfJoining || '—'}</p>
                          <p className="truncate"><span className="text-slate-400">Aadhaar:</span> {emp.aadharNumber || '—'}</p>
                          <p className="truncate"><span className="text-slate-400">Salary:</span> {formatINR(emp.monthlySalary || 0)}</p>
                        </div>

                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-gray-100 dark:border-slate-800 text-[11px]">
                          <div className="flex items-center gap-1.5">
                            <span className={`px-2 py-0.5 rounded-full font-semibold ${docCount > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                              KYC: {docCount} doc(s)
                            </span>
                            {emp.faceRegistered && (
                              <span className="px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 font-semibold">Face ID</span>
                            )}
                          </div>
                          <span className="font-semibold text-blue-600 hover:underline">View Full Profile →</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 shadow-sm overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/80 text-slate-600 dark:text-slate-300 border-b border-gray-200 dark:border-slate-700">
                      <tr>
                        <th className="px-2.5 py-2.5 font-semibold">Employee</th>
                        <th className="px-2.5 py-2.5 font-semibold">ID &amp; Role</th>
                        <th className="px-2.5 py-2.5 font-semibold">Site &amp; Dept</th>
                        <th className="px-2.5 py-2.5 font-semibold">Phone</th>
                        <th className="px-2.5 py-2.5 font-semibold">Salary</th>
                        <th className="px-2.5 py-2.5 font-semibold">KYC / Face</th>
                        <th className="px-2.5 py-2.5 font-semibold">Status</th>
                        <th className="px-2.5 py-2.5 font-semibold text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                      {pageItems.map((emp) => {
                        const docCount = Object.values(emp.documents || {}).filter((d) => d?.uploaded).length;
                        return (
                          <tr
                            key={emp.id}
                            onClick={() => openProfile(emp)}
                            className="hover:bg-blue-50/50 dark:hover:bg-slate-800/50 cursor-pointer transition-colors"
                          >
                            <td className="px-2.5 py-2">
                              <div className="flex items-center gap-2">
                                <div className="relative shrink-0">
                                  <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center font-bold text-[10px] text-blue-700">
                                    {emp.photo ? <img src={emp.photo} alt={emp.name} className="w-full h-full object-cover" /> : (emp.name || 'SK').slice(0, 2).toUpperCase()}
                                  </div>
                                  <span className={`absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border-2 border-white dark:border-slate-900 ${emp.status === 'Active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                </div>
                                <span className="font-bold text-slate-900 dark:text-white max-w-[150px] truncate">{emp.name}</span>
                              </div>
                            </td>
                            <td className="px-2.5 py-2">
                              <p className="font-semibold text-blue-600">{emp.employeeId || 'N/A'}</p>
                              <p className="text-[11px] text-slate-500 max-w-[110px] truncate">{emp.role || 'Staff'}</p>
                            </td>
                            <td className="px-2.5 py-2">
                              <p className="font-medium max-w-[140px] truncate">{emp.siteName || '—'}</p>
                              <p className="text-[11px] text-slate-500">{emp.department}</p>
                            </td>
                            <td className="px-2.5 py-2 whitespace-nowrap">{emp.phone || '—'}</td>
                            <td className="px-2.5 py-2 font-semibold whitespace-nowrap">{formatINR(emp.monthlySalary || 0)}</td>
                            <td className="px-2.5 py-2">
                              <div className="flex flex-wrap gap-1">
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${docCount > 0 ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                                  {docCount} KYC
                                </span>
                                {emp.faceRegistered && (
                                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-100 text-blue-700">Face</span>
                                )}
                              </div>
                            </td>
                            <td className="px-2.5 py-2"><StatusBadge status={emp.status} /></td>
                            <td className="px-2.5 py-2 text-right whitespace-nowrap">
                              <button type="button" className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700">
                                View
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Pagination Controls */}
              {totalPages > 1 && (
                <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-gray-200 dark:border-slate-800 px-4 py-3 text-xs">
                  <span className="text-slate-500">
                    Page <strong>{safePage}</strong> of <strong>{totalPages}</strong>
                  </span>
                  <div className="flex items-center gap-1 flex-wrap">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" /> Prev
                    </button>
                    {Array.from({ length: totalPages }, (_, i) => i + 1)
                      .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
                      .map((p, idx, arr) => (
                        <React.Fragment key={p}>
                          {idx > 0 && p - arr[idx - 1] > 1 && <span className="px-1 text-slate-400">...</span>}
                          <button
                            type="button"
                            onClick={() => setCurrentPage(p)}
                            className={`px-2.5 py-1.5 rounded-lg font-semibold ${
                              p === safePage
                                ? 'bg-blue-600 text-white'
                                : 'border border-gray-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                            }`}
                          >
                            {p}
                          </button>
                        </React.Fragment>
                      ))}
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gray-200 dark:border-slate-700 font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      Next <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          );
        })()}
      </div>

      {/* Full Employee Profile Modal */}
      <Modal
        open={Boolean(selectedEmp)}
        onClose={closeProfile}
        title={selectedEmp ? `${selectedEmp.name} — Full Employee Profile` : ''}
        subtitle={selectedEmp ? `Employee ID: ${selectedEmp.employeeId} • ${selectedEmp.siteName} • ${selectedEmp.department}` : ''}
        maxWidth="max-w-4xl"
      >
        {selectedEmp && (
          <div className="space-y-5 text-xs">
            {/* Profile Banner */}
            <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-gradient-to-r from-blue-50 to-slate-50 dark:from-slate-800 dark:to-slate-800/60 border border-blue-100 dark:border-slate-700">
              <div className="flex items-center gap-4">
                <div className="w-20 h-20 rounded-2xl bg-white dark:bg-slate-900 border-2 border-blue-500 overflow-hidden flex items-center justify-center font-bold text-xl text-blue-700 shrink-0">
                  {selectedEmp.photo ? (
                    <img src={selectedEmp.photo} alt={selectedEmp.name} className="w-full h-full object-cover" />
                  ) : (
                    (selectedEmp.name || 'SK').slice(0, 2).toUpperCase()
                  )}
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-base font-extrabold text-slate-900 dark:text-white">{selectedEmp.name}</h3>
                    <StatusBadge status={selectedEmp.status} />
                  </div>
                  <p className="font-semibold text-blue-700 dark:text-blue-400">
                    ID: {selectedEmp.employeeId || 'N/A'} • {selectedEmp.role || 'Staff'} ({selectedEmp.department})
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 flex items-center gap-3 flex-wrap">
                    <span className="inline-flex items-center gap-1"><Building2 className="w-3.5 h-3.5" /> {selectedEmp.siteName}</span>
                    <span className="inline-flex items-center gap-1"><Phone className="w-3.5 h-3.5" /> {selectedEmp.phone || '—'}</span>
                    <span className="inline-flex items-center gap-1"><Mail className="w-3.5 h-3.5" /> {selectedEmp.email || '—'}</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setPreviewState({ mode: 'idCard', emp: selectedEmp })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-blue-600 text-white font-semibold hover:bg-blue-700"
                >
                  <Printer className="w-3.5 h-3.5" /> ID Card Preview
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewState({ mode: 'joiningForm', emp: selectedEmp })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700"
                >
                  <Printer className="w-3.5 h-3.5" /> Joining Form
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewState({ mode: 'epfForm', emp: selectedEmp })}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                >
                  <Printer className="w-3.5 h-3.5" /> EPF Form 11
                </button>
              </div>
            </div>

            {/* Info Sections */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Personal & Employment */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-gray-100 dark:border-slate-800 pb-1.5">
                  <Users className="w-4 h-4 text-blue-600" /> Personal &amp; Employment
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  <p><span className="text-slate-500">Date of Birth:</span> <strong>{selectedEmp.dob || '—'}</strong></p>
                  <p><span className="text-slate-500">Date of Joining:</span> <strong>{selectedEmp.dateOfJoining || '—'}</strong></p>
                  <p><span className="text-slate-500">Gender:</span> <strong>{selectedEmp.gender || '—'}</strong></p>
                  <p><span className="text-slate-500">Marital Status:</span> <strong>{selectedEmp.maritalStatus || '—'}</strong></p>
                  <p><span className="text-slate-500">Blood Group:</span> <strong>{selectedEmp.bloodGroup || '—'}</strong></p>
                  <p><span className="text-slate-500">Shift:</span> <strong>{selectedEmp.shift || 'General'}</strong></p>
                  <p><span className="text-slate-500">Monthly Salary:</span> <strong>{formatINR(selectedEmp.monthlySalary || 0)}</strong></p>
                  <p><span className="text-slate-500">Date of Exit:</span> <strong>{selectedEmp.dateOfExit || '—'}</strong></p>
                </div>
              </div>

              {/* Address & Family / Nominee */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-gray-100 dark:border-slate-800 pb-1.5">
                  <MapPin className="w-4 h-4 text-indigo-600" /> Address, Family &amp; Nominee
                </h4>
                <div className="space-y-1">
                  <p><span className="text-slate-500">Permanent Address:</span> <strong>{selectedEmp.address || '—'}</strong></p>
                  <p><span className="text-slate-500">Local Address:</span> <strong>{selectedEmp.localAddress || '—'}</strong></p>
                  <div className="grid grid-cols-2 gap-1.5 pt-1">
                    <p><span className="text-slate-500">Father/Spouse:</span> <strong>{selectedEmp.relativeName || selectedEmp.emergencyContactName || '—'} ({selectedEmp.relation || '—'})</strong></p>
                    <p><span className="text-slate-500">Children:</span> <strong>{selectedEmp.childrenCount ?? 0}</strong></p>
                    <p><span className="text-slate-500">Emergency 1:</span> <strong>{selectedEmp.emergencyContactPhone || '—'}</strong></p>
                    <p><span className="text-slate-500">Emergency 2:</span> <strong>{selectedEmp.emergencyContact2 || '—'}</strong></p>
                    <p className="col-span-2"><span className="text-slate-500">Nominee:</span> <strong>{selectedEmp.nomineeName || '—'} ({selectedEmp.nomineeRelation || '—'})</strong></p>
                  </div>
                </div>
              </div>

              {/* Statutory & Bank */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-gray-100 dark:border-slate-800 pb-1.5">
                  <CreditCard className="w-4 h-4 text-emerald-600" /> Statutory &amp; Bank Details
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  <p><span className="text-slate-500">Aadhaar No.:</span> <strong>{selectedEmp.aadharNumber || '—'}</strong></p>
                  <p><span className="text-slate-500">PAN No.:</span> <strong>{selectedEmp.panNumber || '—'}</strong></p>
                  <p><span className="text-slate-500">UAN No.:</span> <strong>{selectedEmp.uanNumber || '—'}</strong></p>
                  <p><span className="text-slate-500">ESIC No.:</span> <strong>{selectedEmp.esicNumber || '—'}</strong></p>
                  <p><span className="text-slate-500">Bank Name:</span> <strong>{selectedEmp.bankName || '—'}</strong></p>
                  <p><span className="text-slate-500">Account No.:</span> <strong>{selectedEmp.accountNumber || '—'}</strong></p>
                  <p><span className="text-slate-500">IFSC Code:</span> <strong>{selectedEmp.ifscCode || '—'}</strong></p>
                  <p><span className="text-slate-500">Branch:</span> <strong>{selectedEmp.branchName || '—'}</strong></p>
                </div>
              </div>

              {/* Uniform & Kit */}
              <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 border-b border-gray-100 dark:border-slate-800 pb-1.5">
                  <Shirt className="w-4 h-4 text-amber-600" /> Uniform, Kit &amp; Verification
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  <p><span className="text-slate-500">Pant Size:</span> <strong>{selectedEmp.pantSize || '—'}</strong></p>
                  <p><span className="text-slate-500">Shirt Size:</span> <strong>{selectedEmp.shirtSize || '—'}</strong></p>
                  <p><span className="text-slate-500">Cap Size:</span> <strong>{selectedEmp.capSize || '—'}</strong></p>
                  <p><span className="text-slate-500">Face ID:</span> <strong>{selectedEmp.faceRegistered ? 'Registered' : 'Pending'}</strong></p>
                  <p><span className="text-slate-500">ID Card Issued:</span> <strong>{selectedEmp.idCardIssued ? 'Yes' : 'No'}</strong></p>
                  <p><span className="text-slate-500">Waistcoat / Apron:</span> <strong>{selectedEmp.westcoatIssued ? 'Yes' : 'No'} / {selectedEmp.apronIssued ? 'Yes' : 'No'}</strong></p>
                  <p className="col-span-2"><span className="text-slate-500">EPF Form 11:</span> <strong>{matchedEpf ? `Saved (${matchedEpf.memberName || selectedEmp.name})` : 'Not Saved'}</strong></p>
                </div>
              </div>
            </div>

            {/* KYC Documents Section */}
            <div className="p-4 rounded-xl border border-gray-200 dark:border-slate-700 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-2">
                <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Shield className="w-4 h-4 text-blue-600" /> KYC Documents &amp; Signatures
                </h4>
                {Object.values(selectedEmp.documents || {}).some((d) => d?.uploaded) && (
                  <button
                    type="button"
                    onClick={() => setPreviewState({ mode: 'kycDocs', emp: selectedEmp, singleDocKey: null })}
                    className="inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-slate-800 text-white font-semibold hover:bg-slate-900"
                  >
                    <Printer className="w-3.5 h-3.5" /> Print Preview All KYC
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {KYC_SLOTS.map(([k, label]) => {
                  const doc = selectedEmp.documents?.[k];
                  const url = doc?.url || doc?.fileUrl || '';
                  const isImg = url && (url.startsWith('data:image') || /\.(jpg|jpeg|png|webp|gif)(\?|$)/i.test(url));
                  return (
                    <div
                      key={k}
                      className={`p-2.5 rounded-xl border flex flex-col gap-2 ${
                        doc?.uploaded
                          ? 'border-emerald-200 bg-emerald-50/40 dark:bg-emerald-900/10 dark:border-emerald-800'
                          : 'border-slate-200 bg-slate-50/50 dark:bg-slate-800/40 dark:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="inline-flex items-center gap-1 font-semibold">
                          {doc?.uploaded ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                          ) : (
                            <XCircle className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          )}
                          {label}
                        </span>
                        {doc?.uploaded ? (
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => setPreviewState({ mode: 'kycDocs', emp: selectedEmp, singleDocKey: k })}
                              className="px-2 py-0.5 rounded bg-slate-700 text-white text-[10px] font-semibold"
                            >
                              Print
                            </button>
                            {url && (
                              <a href={url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-semibold">
                                <ExternalLink className="w-2.5 h-2.5" /> Open
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400">Missing</span>
                        )}
                      </div>
                      {isImg && (
                        <a href={url} target="_blank" rel="noreferrer" className="block bg-white rounded-lg border border-slate-200 overflow-hidden">
                          <img src={url} alt={label} className="w-full h-24 object-contain" />
                        </a>
                      )}
                    </div>
                  );
                })}
              </div>

              {(empSig || authSig) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {empSig && (
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white text-center">
                      <p className="text-[11px] font-semibold text-slate-600 mb-1">Employee Signature</p>
                      <img src={empSig} alt="Employee Signature" className="h-14 object-contain mx-auto" />
                    </div>
                  )}
                  {authSig && (
                    <div className="p-2.5 rounded-xl border border-slate-200 bg-white text-center">
                      <p className="text-[11px] font-semibold text-slate-600 mb-1">Authorized Signature</p>
                      <img src={authSig} alt="Authorized Signature" className="h-14 object-contain mx-auto" />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <PrintPreviewModal
        open={Boolean(previewState)}
        onClose={() => setPreviewState(null)}
        mode={previewState?.mode}
        employee={previewState?.emp}
        epfData={matchedEpf}
        singleDocKey={previewState?.singleDocKey || null}
      />
    </Layout>
  );
}
