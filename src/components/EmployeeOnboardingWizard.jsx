import React, { useState, useEffect } from 'react';
import { Camera, Upload, Download, CheckCircle2, AlertTriangle, Printer, Save, ChevronLeft, ChevronRight } from 'lucide-react';
import { useApp, exportCSV } from '../context/AppContext';
import PrintPreviewModal from './PrintPreviewModal';

const DEPARTMENTS = [
  'Housekeeping', 'Security', 'Parking Management', 'Waste Management',
  'STP Tank Cleaning', 'Consumables Management', 'Administration', 'HR',
  'Finance', 'IT', 'Operations', 'Maintenance', 'Other',
];

const BLOOD_GROUPS = ['A +ve', 'A -ve', 'B +ve', 'B -ve', 'O +ve', 'O -ve', 'AB +ve', 'AB -ve'];

const KYC_SLOTS = [
  { key: 'aadharCard', label: 'Aadhaar Card', required: true },
  { key: 'panCard', label: 'PAN Card', required: false },
  { key: 'bankPassbook', label: 'Bank Passbook', required: true },
  { key: 'policeVerification', label: 'Police Verification', required: false },
  { key: 'drivingLicense', label: 'Driving License', required: false },
  { key: 'electricityBill', label: 'Electricity Bill', required: false },
  { key: 'voterId', label: 'Voter ID', required: false },
  { key: 'passport', label: 'Passport', required: false },
  { key: 'otherDoc', label: 'Other Document', required: false },
];

export default function EmployeeOnboardingWizard({ onComplete, initialEmployee = null, defaultTab = 'onboarding' }) {
  const { data, apiCall, toast } = useApp();
  const [activeTab, setActiveTab] = useState(defaultTab); // 'onboarding' | 'epf'
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [createdEmp, setCreatedEmp] = useState(initialEmployee);
  const [previewMode, setPreviewMode] = useState(null);

  const [form, setForm] = useState({
    siteName: initialEmployee?.siteName || (data.sites[0]?.name || 'PERNE'),
    employeeId: initialEmployee?.employeeId || '3431',
    shift: initialEmployee?.shift || 'General (default)',
    name: initialEmployee?.name || '',
    dob: initialEmployee?.dob || '',
    gender: initialEmployee?.gender || 'Male',
    maritalStatus: initialEmployee?.maritalStatus || 'Single',
    dateOfJoining: initialEmployee?.dateOfJoining || new Date().toISOString().split('T')[0],
    bloodGroup: initialEmployee?.bloodGroup || 'O +ve',
    status: initialEmployee?.status || 'Active',
    phone: initialEmployee?.phone || '',
    email: initialEmployee?.email || '',
    aadharNumber: initialEmployee?.aadharNumber || '',
    panNumber: initialEmployee?.panNumber || '',
    esicNumber: initialEmployee?.esicNumber || '',
    uanNumber: initialEmployee?.uanNumber || '',
    address: initialEmployee?.address || '',
    localAddress: initialEmployee?.localAddress || '',
    department: initialEmployee?.department || 'Housekeeping',
    role: initialEmployee?.role || '',
    monthlySalary: initialEmployee?.monthlySalary || '',
    bankName: initialEmployee?.bankName || '',
    accountNumber: initialEmployee?.accountNumber || '',
    ifscCode: initialEmployee?.ifscCode || '',
    branchName: initialEmployee?.branchName || '',
    relativeName: initialEmployee?.relativeName || '',
    relation: initialEmployee?.relation || 'Father',
    childrenCount: initialEmployee?.childrenCount || 0,
    emergencyContactPhone: initialEmployee?.emergencyContactPhone || '',
    emergencyContact2: initialEmployee?.emergencyContact2 || '',
    nomineeName: initialEmployee?.nomineeName || '',
    nomineeRelation: initialEmployee?.nomineeRelation || '',
    pantSize: initialEmployee?.pantSize || '',
    shirtSize: initialEmployee?.shirtSize || '',
    capSize: initialEmployee?.capSize || '',
    idCardIssued: initialEmployee?.idCardIssued || false,
    westcoatIssued: initialEmployee?.westcoatIssued || false,
    apronIssued: initialEmployee?.apronIssued || false,
    photo: initialEmployee?.photo || '',
    documents: initialEmployee?.documents || {},
    signatures: initialEmployee?.signatures || { employee: '', authorized: '' },
  });

  const savedEpf = initialEmployee?.epfForm11 || (data.epfForms || []).find(
    (f) => initialEmployee && (String(f.employeeId) === String(initialEmployee.employeeId) || f.employeeId === initialEmployee.id)
  );

  const [epf, setEpf] = useState({
    memberName: savedEpf?.memberName || '',
    fatherOrSpouseName: savedEpf?.fatherOrSpouseName || '',
    relationType: savedEpf?.relationType || 'Father',
    dob: savedEpf?.dob || '',
    gender: savedEpf?.gender || 'Male',
    maritalStatus: savedEpf?.maritalStatus || 'Single',
    email: savedEpf?.email || '',
    mobile: savedEpf?.mobile || '',
    earlierEpf1952: savedEpf?.earlierEpf1952 || 'No',
    earlierEps1995: savedEpf?.earlierEps1995 || 'No',
    prevUan: savedEpf?.prevUan || '',
    prevPfNo: savedEpf?.prevPfNo || '',
    prevExitDate: savedEpf?.prevExitDate || '',
    schemeCertNo: savedEpf?.schemeCertNo || '',
    ppoNo: savedEpf?.ppoNo || '',
    internationalWorker: savedEpf?.internationalWorker || 'No',
    countryOfOrigin: savedEpf?.countryOfOrigin || '',
    passportNo: savedEpf?.passportNo || '',
    passportFrom: savedEpf?.passportFrom || '',
    passportTo: savedEpf?.passportTo || '',
    bankAccount: savedEpf?.bankAccount || '',
    ifscCode: savedEpf?.ifscCode || '',
    aadharNumber: savedEpf?.aadharNumber || '',
    panNumber: savedEpf?.panNumber || '',
    firstEpfMember: savedEpf?.firstEpfMember || 'Yes',
    enrolledDate: savedEpf?.enrolledDate || '',
    firstEpfWages: savedEpf?.firstEpfWages || '',
    epfBefore2014: savedEpf?.epfBefore2014 || 'No',
    epfWithdrawn: savedEpf?.epfWithdrawn || 'No',
    epsWithdrawn: savedEpf?.epsWithdrawn || 'No',
    epsWithdrawnAfter2014: savedEpf?.epsWithdrawnAfter2014 || 'No',
    place: savedEpf?.place || 'Pune',
    declarationDate: savedEpf?.declarationDate || new Date().toISOString().split('T')[0],
    employerBStatus: savedEpf?.employerBStatus || 'not_uploaded',
    employerCTransfer: savedEpf?.employerCTransfer || 'physical_claim',
  });

  useEffect(() => {
    if (!initialEmployee) {
      fetch('/api/employees/next-id')
        .then((r) => r.json())
        .then((d) => {
          if (d?.nextId) setForm((f) => ({ ...f, employeeId: d.nextId }));
        })
        .catch(() => {});
    }
  }, [initialEmployee]);

  // Auto-fill EPF Form 11 whenever createdEmp or form changes
  useEffect(() => {
    const src = createdEmp || form;
    setEpf((prev) => ({
      ...prev,
      memberName: src.name || '',
      fatherOrSpouseName: src.relativeName || '',
      dob: src.dob || '',
      gender: src.gender || 'Male',
      maritalStatus: src.maritalStatus || 'Single',
      email: src.email || '',
      mobile: src.phone || '',
      bankAccount: src.accountNumber || '',
      ifscCode: src.ifscCode || '',
      aadharNumber: src.aadharNumber || '',
      panNumber: src.panNumber || '',
      enrolledDate: src.dateOfJoining || '',
      firstEpfWages: src.monthlySalary || '',
    }));
  }, [createdEmp, form.name, form.relativeName, form.dob, form.gender, form.maritalStatus, form.email, form.phone, form.accountNumber, form.ifscCode, form.aadharNumber, form.panNumber, form.dateOfJoining, form.monthlySalary]);

  const selectedSite = data.sites.find((s) => s.name === form.siteName);
  const siteCapacity = selectedSite
    ? Object.values(selectedSite.deployment || {}).reduce((a, b) => a + Number(b || 0), 0)
    : 0;
  const siteOnboarded = data.employees.filter((e) => e.siteName === form.siteName && e.status === 'Active').length;
  const siteShifts = selectedSite?.shifts || [];

  const handleFile = (e, onLoad) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => onLoad(file.name, reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmitEmployee = async () => {
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        monthlySalary: Number(form.monthlySalary || 0),
        faceRegistered: initialEmployee ? Boolean(initialEmployee.faceRegistered) : false,
        employeeSignature: form.signatures?.employee || '',
        authorizedSignature: form.signatures?.authorized || '',
      };
      const saved = initialEmployee
        ? await apiCall(`/api/employees/${initialEmployee.id}`, 'PUT', payload)
        : await apiCall('/api/employees', 'POST', payload);

      setCreatedEmp(saved);
      toast('Employee created successfully!');
      const missing = [];
      if (!form.photo) missing.push('Photo');
      if (!form.documents?.aadharCard?.uploaded || !form.documents?.bankPassbook?.uploaded) {
        missing.push('KYC Documents');
      }
      if (missing.length > 0) {
        toast(`Employee created, but profile is incomplete. Missing: ${missing.join(', ')}`, 'info');
      }
      if (!initialEmployee) {
        toast('Please fill EPF Form 11.', 'info');
        setActiveTab('epf');
      } else if (onComplete) {
        onComplete(saved);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleSaveEpf = async () => {
    const empId = createdEmp?.id || initialEmployee?.id;
    if (!empId) {
      toast('Please create the employee first before saving EPF Form 11', 'error');
      return;
    }
    const empCode = createdEmp?.employeeId || initialEmployee?.employeeId || empId;
    await apiCall('/api/epf-forms', 'POST', { employeeId: empCode, ...epf });
    await apiCall(`/api/employees/${empId}`, 'PUT', { epfForm11: epf });
    toast('EPF Form saved successfully!');
    if (onComplete) onComplete(createdEmp || initialEmployee);
  };

  const inputCls =
    'w-full px-3 py-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500';
  const labelCls = 'block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1';

  return (
    <div className="space-y-4">
      {/* Top Sub-tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 dark:border-slate-800 pb-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('onboarding')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'onboarding'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            Employee Onboarding
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('epf')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition-colors ${
              activeTab === 'epf'
                ? 'bg-blue-600 text-white'
                : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
            }`}
          >
            EPF Form 11
          </button>
        </div>
        <button
          type="button"
          onClick={() =>
            exportCSV('employee_onboarding_template.csv', [
              {
                employeeId: '3432',
                name: 'Sample Employee',
                siteName: 'PERNE',
                department: 'Housekeeping',
                phone: '9876543210',
                aadharNumber: '123456789012',
                dob: '1995-01-15',
                gender: 'Male',
                dateOfJoining: new Date().toISOString().split('T')[0],
                bloodGroup: 'O +ve',
                monthlySalary: 15000,
              },
            ])
          }
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-gray-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <Download className="w-3.5 h-3.5" /> Download Template
        </button>
      </div>

      {activeTab === 'onboarding' ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-5">
          {/* Letterhead & Photo */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-slate-800">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Digital Onboarding &amp; Document Verification
              </p>
              <h3 className="text-base font-extrabold text-slate-900 dark:text-white mt-0.5">
                SK ENTERPRISES · Housekeeping • Parking • Waste Management
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Employee Joining Form · New Joining · Code No. / Ref No.: {form.employeeId || 'Auto-generated'} · {step} / 5
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="w-20 h-20 rounded-xl border-2 border-dashed border-gray-300 dark:border-slate-700 flex flex-col items-center justify-center cursor-pointer overflow-hidden bg-slate-50 dark:bg-slate-800 text-[10px] text-slate-500 text-center p-1">
                {form.photo ? (
                  <img src={form.photo} alt="Employee" className="w-full h-full object-cover rounded-lg" />
                ) : (
                  <>
                    <Upload className="w-4 h-4 mb-1" />
                    <span>Click to add photo</span>
                  </>
                )}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFile(e, (_n, url) => setForm({ ...form, photo: url }))}
                />
              </label>
              <button
                type="button"
                onClick={() => toast('Camera capture ready (use photo upload in browser)', 'info')}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold hover:bg-slate-200 dark:hover:bg-slate-700"
              >
                <Camera className="w-3.5 h-3.5" /> Take photo with camera
              </button>
            </div>
          </div>

          {/* 5-segment progress bar */}
          <div className="grid grid-cols-5 gap-2">
            {[
              '1. Personal Info',
              '2. Contact & Address',
              '3. Employment & Bank',
              '4. Family & Emergency',
              '5. Uniform & Docs',
            ].map((lbl, idx) => {
              const sNum = idx + 1;
              return (
                <button
                  key={lbl}
                  type="button"
                  onClick={() => setStep(sNum)}
                  className={`text-left p-2 rounded-lg border text-[11px] font-semibold transition-all ${
                    step === sNum
                      ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-300'
                      : step > sNum
                      ? 'border-emerald-500/40 bg-emerald-50/50 dark:bg-emerald-900/10 text-emerald-700 dark:text-emerald-300'
                      : 'border-gray-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  {lbl}
                </button>
              );
            })}
          </div>

          {/* Step 1: Personal Information */}
          {step === 1 && (
            <div className="space-y-4">
              {selectedSite && (
                <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-300 flex flex-wrap gap-3">
                  <span className="font-bold">Staff Status ({selectedSite.name}):</span>
                  <span>{siteOnboarded} / {siteCapacity} Staff</span>
                  <span>• Regular Staff Capacity: {siteCapacity}</span>
                  <span>• Currently Onboarded: {siteOnboarded}</span>
                  <span>• Available Positions: {Math.max(0, siteCapacity - siteOnboarded)}</span>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Site Name *</label>
                  <select className={inputCls} value={form.siteName} onChange={(e) => setForm({ ...form, siteName: e.target.value })}>
                    {data.sites.map((s) => (
                      <option key={s.id} value={s.name}>
                        {s.name} ({s.clientName})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Employee ID (auto-generated)</label>
                  <input className={inputCls} value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Shift</label>
                  <select
                    className={inputCls}
                    disabled={siteShifts.length === 0}
                    value={form.shift}
                    onChange={(e) => setForm({ ...form, shift: e.target.value })}
                  >
                    <option value="General (default)">General (default)</option>
                    {siteShifts.map((sh) => (
                      <option key={sh.name} value={sh.name}>
                        {sh.name} ({sh.start} - {sh.end})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Name *</label>
                  <input className={inputCls} placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Date of Birth * (Must be at least 18 years old)</label>
                  <input type="date" className={inputCls} value={form.dob} onChange={(e) => setForm({ ...form, dob: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Gender *</label>
                  <select className={inputCls} value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}>
                    <option>Male</option>
                    <option>Female</option>
                    <option>Transgender</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Marital Status</label>
                  <select className={inputCls} value={form.maritalStatus} onChange={(e) => setForm({ ...form, maritalStatus: e.target.value })}>
                    <option>Single</option>
                    <option>Married</option>
                    <option>Widow</option>
                    <option>Widower</option>
                    <option>Divorcee</option>
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Date of Joining *</label>
                  <input type="date" className={inputCls} value={form.dateOfJoining} onChange={(e) => setForm({ ...form, dateOfJoining: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Blood Group *</label>
                  <select className={inputCls} value={form.bloodGroup} onChange={(e) => setForm({ ...form, bloodGroup: e.target.value })}>
                    {BLOOD_GROUPS.map((b) => (
                      <option key={b}>{b}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Status *</label>
                  <select className={inputCls} value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                    <option>Active</option>
                    <option>Inactive</option>
                    <option>Left</option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Contact & Address */}
          {step === 2 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Contact No. *</label>
                <input maxLength={10} className={inputCls} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Email</label>
                <input type="email" className={inputCls} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Aadhar Number *</label>
                <input maxLength={12} className={inputCls} value={form.aadharNumber} onChange={(e) => setForm({ ...form, aadharNumber: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>PAN Number</label>
                <input maxLength={10} className={`${inputCls} uppercase`} value={form.panNumber} onChange={(e) => setForm({ ...form, panNumber: e.target.value.toUpperCase() })} />
              </div>
              <div>
                <label className={labelCls}>ESIC Number</label>
                <input className={inputCls} value={form.esicNumber} onChange={(e) => setForm({ ...form, esicNumber: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>PF / UAN Number</label>
                <input className={inputCls} value={form.uanNumber} onChange={(e) => setForm({ ...form, uanNumber: e.target.value })} />
              </div>
              <div className="sm:col-span-2 lg:col-span-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className={labelCls}>Permanent Address</label>
                  <textarea rows={2} className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
                </div>
                <div>
                  <label className={labelCls}>Local Address</label>
                  <textarea rows={2} className={inputCls} value={form.localAddress} onChange={(e) => setForm({ ...form, localAddress: e.target.value })} />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Employment & Bank Details */}
          {step === 3 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Department *</label>
                <select className={inputCls} value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })}>
                  {DEPARTMENTS.map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>Position</label>
                <input className={inputCls} placeholder="Optional - Enter position" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Monthly Salary (₹)</label>
                <input type="number" className={inputCls} value={form.monthlySalary} onChange={(e) => setForm({ ...form, monthlySalary: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Bank Name</label>
                <input className={inputCls} value={form.bankName} onChange={(e) => setForm({ ...form, bankName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Account Number</label>
                <input className={inputCls} value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>IFSC Code</label>
                <input className={`${inputCls} uppercase`} placeholder="e.g. HDFC0001791" value={form.ifscCode} onChange={(e) => setForm({ ...form, ifscCode: e.target.value.toUpperCase() })} />
              </div>
              <div>
                <label className={labelCls}>Branch Name</label>
                <input className={inputCls} value={form.branchName} onChange={(e) => setForm({ ...form, branchName: e.target.value })} />
              </div>
            </div>
          )}

          {/* Step 4: Family & Emergency Contact */}
          {step === 4 && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelCls}>Relative Name</label>
                <input className={inputCls} placeholder="Enter father/mother/spouse name" value={form.relativeName} onChange={(e) => setForm({ ...form, relativeName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Relation</label>
                <select className={inputCls} value={form.relation} onChange={(e) => setForm({ ...form, relation: e.target.value })}>
                  <option>Father</option>
                  <option>Mother</option>
                  <option>Spouse</option>
                  <option>Husband</option>
                  <option>Wife</option>
                </select>
              </div>
              <div>
                <label className={labelCls}>Number of Children</label>
                <input type="number" min={0} className={inputCls} value={form.childrenCount} onChange={(e) => setForm({ ...form, childrenCount: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Emergency Contact Phone</label>
                <input className={inputCls} value={form.emergencyContactPhone} onChange={(e) => setForm({ ...form, emergencyContactPhone: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Emergency Contact 2 (Phone Only)</label>
                <input className={inputCls} placeholder="Enter second emergency phone number" value={form.emergencyContact2} onChange={(e) => setForm({ ...form, emergencyContact2: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Nominee Name</label>
                <input className={inputCls} value={form.nomineeName} onChange={(e) => setForm({ ...form, nomineeName: e.target.value })} />
              </div>
              <div>
                <label className={labelCls}>Nominee Relation</label>
                <input className={inputCls} value={form.nomineeRelation} onChange={(e) => setForm({ ...form, nomineeRelation: e.target.value })} />
              </div>
            </div>
          )}

          {/* Step 5: Uniform & Documents */}
          {step === 5 && (
            <div className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className={labelCls}>Pant Size</label>
                  <select className={inputCls} value={form.pantSize} onChange={(e) => setForm({ ...form, pantSize: e.target.value })}>
                    <option value="">Select pant size</option>
                    {['28', '30', '32', '34', '36', '38', '40'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Shirt Size</label>
                  <select className={inputCls} value={form.shirtSize} onChange={(e) => setForm({ ...form, shirtSize: e.target.value })}>
                    <option value="">Select shirt size</option>
                    {['S', 'M', 'L', 'XL', 'XXL'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className={labelCls}>Cap Size</label>
                  <select className={inputCls} value={form.capSize} onChange={(e) => setForm({ ...form, capSize: e.target.value })}>
                    <option value="">Select cap size</option>
                    {['S', 'M', 'L', 'XL'].map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap gap-6">
                {[
                  { key: 'idCardIssued', label: 'ID Card Issued' },
                  { key: 'westcoatIssued', label: 'Westcoat Issued' },
                  { key: 'apronIssued', label: 'Apron Issued' },
                ].map((c) => (
                  <label key={c.key} className="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(form[c.key])}
                      onChange={(e) => setForm({ ...form, [c.key]: e.target.checked })}
                      className="rounded border-gray-300 text-blue-600"
                    />
                    <span>{c.label}</span>
                  </label>
                ))}
              </div>

              {/* Signatures */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-gray-200 dark:border-slate-800">
                {['employee', 'authorized'].map((sigKey) => (
                  <div key={sigKey} className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <p className="text-xs font-bold capitalize">{sigKey} Signature</p>
                      <p className="text-[11px] text-slate-500">
                        {form.signatures?.[sigKey] ? 'Signature uploaded' : 'Not uploaded'}
                      </p>
                    </div>
                    <label className="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold cursor-pointer hover:bg-slate-200 dark:hover:bg-slate-700">
                      Upload Signature
                      <input
                        type="file"
                        className="hidden"
                        onChange={(e) =>
                          handleFile(e, (name) =>
                            setForm({ ...form, signatures: { ...form.signatures, [sigKey]: name } })
                          )
                        }
                      />
                    </label>
                  </div>
                ))}
              </div>

              {/* 9 KYC Documents */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">KYC Documents</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {KYC_SLOTS.map((slot) => {
                    const uploaded = form.documents?.[slot.key]?.uploaded;
                    return (
                      <div
                        key={slot.key}
                        className="p-3 rounded-xl border border-gray-200 dark:border-slate-800 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">
                            {slot.label} {slot.required && <span className="text-red-500">*</span>}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {uploaded ? form.documents[slot.key].fileName : slot.required ? 'Required' : 'Optional'}
                          </p>
                        </div>
                        <label
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer shrink-0 ${
                            uploaded
                              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                              : 'bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-300'
                          }`}
                        >
                          {uploaded ? 'Uploaded' : 'Upload'}
                          <input
                            type="file"
                            className="hidden"
                            onChange={(e) =>
                              handleFile(e, (fileName) =>
                                setForm({
                                  ...form,
                                  documents: { ...form.documents, [slot.key]: { uploaded: true, fileName } },
                                })
                              )
                            }
                          />
                        </label>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* Footer Navigation */}
          <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-slate-800">
            <button
              type="button"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-sm font-semibold disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            {step < 5 ? (
              <button
                type="button"
                onClick={() => setStep((s) => Math.min(5, s + 1))}
                className="inline-flex items-center gap-1 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={handleSubmitEmployee}
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                <CheckCircle2 className="w-4 h-4" /> {initialEmployee ? 'Save Changes' : 'Create Employee'}
              </button>
            )}
          </div>
        </div>
      ) : (
        /* EPF Form 11 */
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-800 p-5 space-y-5">
          {(createdEmp || form.name) && (
            <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 text-xs text-blue-800 dark:text-blue-300 flex flex-wrap gap-3 items-center">
              <span className="font-bold">For Employee: {createdEmp?.name || form.name}</span>
              <span>| Employee ID: {createdEmp?.employeeId || form.employeeId}</span>
              <span>| Department: {createdEmp?.department || form.department}</span>
              <span className="ml-auto px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300 font-semibold">
                Auto-filled
              </span>
            </div>
          )}

          <div className="text-center border-b border-gray-200 dark:border-slate-800 pb-3">
            <h3 className="text-sm font-extrabold uppercase">New Form : 11 - Declaration Form</h3>
            <p className="text-xs text-slate-500">
              (To be retained by the employer for future reference) · EMPLOYEES&apos; PROVIDENT FUND ORGANISATION
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls}>1. Name of Member (Aadhar Name) *</label>
              <input className={inputCls} value={epf.memberName} onChange={(e) => setEpf({ ...epf, memberName: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>2. Father&apos;s / Spouse&apos;s Name</label>
              <div className="flex gap-2">
                <input className={inputCls} value={epf.fatherOrSpouseName} onChange={(e) => setEpf({ ...epf, fatherOrSpouseName: e.target.value })} />
                <select className="px-2 rounded-lg border border-gray-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs" value={epf.relationType} onChange={(e) => setEpf({ ...epf, relationType: e.target.value })}>
                  <option>Father</option>
                  <option>Spouse</option>
                </select>
              </div>
            </div>
            <div>
              <label className={labelCls}>3. Date of Birth</label>
              <input type="date" className={inputCls} value={epf.dob} onChange={(e) => setEpf({ ...epf, dob: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>4. Gender</label>
              <select className={inputCls} value={epf.gender} onChange={(e) => setEpf({ ...epf, gender: e.target.value })}>
                <option>Male</option>
                <option>Female</option>
                <option>Transgender</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>5. Marital Status</label>
              <select className={inputCls} value={epf.maritalStatus} onChange={(e) => setEpf({ ...epf, maritalStatus: e.target.value })}>
                <option>Single</option>
                <option>Married</option>
                <option>Widow</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>6. (a) Email ID</label>
              <input className={inputCls} value={epf.email} onChange={(e) => setEpf({ ...epf, email: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>6. (b) Mobile No (Aadhar Registered)</label>
              <input className={inputCls} value={epf.mobile} onChange={(e) => setEpf({ ...epf, mobile: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>7. Earlier member of EPF Scheme, 1952?</label>
              <select className={inputCls} value={epf.earlierEpf1952} onChange={(e) => setEpf({ ...epf, earlierEpf1952: e.target.value })}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>8. Earlier member of EPS Scheme, 1995?</label>
              <select className={inputCls} value={epf.earlierEps1995} onChange={(e) => setEpf({ ...epf, earlierEps1995: e.target.value })}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
          </div>

          {(epf.earlierEpf1952 === 'Yes' || epf.earlierEps1995 === 'Yes') && (
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700 space-y-3">
              <p className="text-xs font-bold">9. Previous Employment Details</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input className={inputCls} placeholder="a) Universal Account Number (UAN)" value={epf.prevUan} onChange={(e) => setEpf({ ...epf, prevUan: e.target.value })} />
                <input className={inputCls} placeholder="b) Previous PF Account Number" value={epf.prevPfNo} onChange={(e) => setEpf({ ...epf, prevPfNo: e.target.value })} />
                <input type="date" className={inputCls} value={epf.prevExitDate} onChange={(e) => setEpf({ ...epf, prevExitDate: e.target.value })} />
                <input className={inputCls} placeholder="d) Scheme Certificate No" value={epf.schemeCertNo} onChange={(e) => setEpf({ ...epf, schemeCertNo: e.target.value })} />
                <input className={inputCls} placeholder="e) Pension Payment Order (PPO)" value={epf.ppoNo} onChange={(e) => setEpf({ ...epf, ppoNo: e.target.value })} />
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label className={labelCls}>10. (a) International Worker</label>
              <select className={inputCls} value={epf.internationalWorker} onChange={(e) => setEpf({ ...epf, internationalWorker: e.target.value })}>
                <option>No</option>
                <option>Yes</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>11. (a) Bank Account No.</label>
              <input className={inputCls} value={epf.bankAccount} onChange={(e) => setEpf({ ...epf, bankAccount: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>IFSC Code</label>
              <input className={inputCls} value={epf.ifscCode} onChange={(e) => setEpf({ ...epf, ifscCode: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>11. (b) AADHAR Number *</label>
              <input className={inputCls} value={epf.aadharNumber} onChange={(e) => setEpf({ ...epf, aadharNumber: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>11. (c) PAN</label>
              <input className={inputCls} value={epf.panNumber} onChange={(e) => setEpf({ ...epf, panNumber: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>12. First EPF Member</label>
              <select className={inputCls} value={epf.firstEpfMember} onChange={(e) => setEpf({ ...epf, firstEpfMember: e.target.value })}>
                <option>Yes</option>
                <option>No</option>
              </select>
            </div>
            <div>
              <label className={labelCls}>Enrolled Date</label>
              <input type="date" className={inputCls} value={epf.enrolledDate} onChange={(e) => setEpf({ ...epf, enrolledDate: e.target.value })} />
            </div>
            <div>
              <label className={labelCls}>First Employment EPF Wages</label>
              <input className={inputCls} value={epf.firstEpfWages} onChange={(e) => setEpf({ ...epf, firstEpfWages: e.target.value })} />
            </div>
          </div>

          {epf.internationalWorker === 'Yes' && (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-gray-200 dark:border-slate-700">
              <input className={inputCls} placeholder="Country of Origin" value={epf.countryOfOrigin} onChange={(e) => setEpf({ ...epf, countryOfOrigin: e.target.value })} />
              <input className={inputCls} placeholder="Passport No." value={epf.passportNo} onChange={(e) => setEpf({ ...epf, passportNo: e.target.value })} />
              <input type="date" className={inputCls} value={epf.passportFrom} onChange={(e) => setEpf({ ...epf, passportFrom: e.target.value })} />
              <input type="date" className={inputCls} value={epf.passportTo} onChange={(e) => setEpf({ ...epf, passportTo: e.target.value })} />
            </div>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2 pt-3 border-t border-gray-200 dark:border-slate-800 no-print">
            <button
              type="button"
              onClick={() => setPreviewMode('epfForm')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-gray-300 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
            >
              <Printer className="w-4 h-4" /> Print Preview
            </button>
            <button
              type="button"
              onClick={handleSaveEpf}
              className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold"
            >
              <Save className="w-4 h-4" /> Save Form
            </button>
          </div>
        </div>
      )}

      <PrintPreviewModal
        open={Boolean(previewMode)}
        onClose={() => setPreviewMode(null)}
        mode={previewMode}
        employee={{ ...(createdEmp || initialEmployee || {}), ...form }}
        epfData={epf}
      />
    </div>
  );
}
