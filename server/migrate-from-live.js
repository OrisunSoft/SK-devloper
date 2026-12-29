const fs = require('fs');
const path = require('path');

const BASE = 'https://sk-backend-868y.onrender.com/api';
const DB_FILE = path.join(__dirname, 'data', 'db.json');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function apiGet(ep, headers) {
  await sleep(220);
  const res = await fetch(`${BASE}${ep}`, { headers });
  if (!res.ok) {
    return null;
  }
  return res.json();
}

function extractArray(json) {
  if (!json) return [];
  if (Array.isArray(json)) return json;
  if (Array.isArray(json.data)) return json.data;
  const firstArr = Object.values(json).find(Array.isArray);
  return firstArr || [];
}

function mapStatus(s) {
  const v = String(s || 'Active').toLowerCase();
  if (v === 'active') return 'Active';
  if (v === 'inactive') return 'Inactive';
  if (v === 'left') return 'Left';
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Active';
}

function mapKycDocs(kycDocuments) {
  const out = {};
  if (!kycDocuments) return out;
  const keyMap = {
    aadhar: 'aadharCard',
    aadharCard: 'aadharCard',
    aadhaarCard: 'aadharCard',
    pan: 'panCard',
    panCard: 'panCard',
    passbook: 'bankPassbook',
    bankPassbook: 'bankPassbook',
    police: 'policeVerification',
    policeVerification: 'policeVerification',
    driving: 'drivingLicense',
    drivingLicense: 'drivingLicense',
    electricity: 'electricityBill',
    electricityBill: 'electricityBill',
    voter: 'voterId',
    voterId: 'voterId',
    passport: 'passport',
    other: 'otherDoc',
    otherDocument: 'otherDoc',
    otherDoc: 'otherDoc',
  };

  if (Array.isArray(kycDocuments)) {
    for (const item of kycDocuments) {
      if (!item || typeof item !== 'object') continue;
      const rawType = item.documentType || item.type || item.key || 'other';
      const target = keyMap[rawType] || rawType;
      const url = item.fileUrl || item.url || '';
      if (url || item.fileName || item.documentName) {
        out[target] = {
          uploaded: true,
          fileName: item.documentName || item.fileName || item.originalName || `${rawType}.jpg`,
          url,
          uploadedAt: item.uploadedAt || '',
          verified: Boolean(item.verified),
        };
      }
    }
    return out;
  }

  if (typeof kycDocuments !== 'object') return out;
  for (const [k, v] of Object.entries(kycDocuments)) {
    const target = keyMap[k] || k;
    if (v && (v.fileUrl || v.url || v.fileName || v.uploaded)) {
      out[target] = {
        uploaded: true,
        fileName: v.documentName || v.fileName || v.originalName || `${k}.pdf`,
        url: v.fileUrl || v.url || '',
        uploadedAt: v.uploadedAt || '',
        verified: Boolean(v.verified),
      };
    }
  }
  return out;
}

async function fetchAllPages(epBase, headers, maxPages = 30) {
  let all = [];
  let page = 1;
  while (page <= maxPages) {
    const sep = epBase.includes('?') ? '&' : '?';
    const json = await apiGet(`${epBase}${sep}limit=100&page=${page}`, headers);
    const arr = extractArray(json);
    if (!arr.length) break;
    all = all.concat(arr);
    const totalPages = json?.pagination?.pages || json?.pagination?.totalPages;
    const hasMore = json?.pagination?.hasMore;
    if (totalPages && page >= totalPages) break;
    if (hasMore === false) break;
    if (!totalPages && hasMore === undefined && arr.length < 100) break;
    page++;
  }
  return all;
}

async function run() {
  console.log('1. Logging into live backend as Super Admin...');
  const loginRes = await fetch(`${BASE}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: 's.k.enterprises7583@gmail.com',
      password: 'Sanit@7583',
      role: 'superadmin',
    }),
  });
  const loginJson = await loginRes.json();
  if (!loginJson?.token) throw new Error('Failed to authenticate with live backend');
  const headers = { Authorization: `Bearer ${loginJson.token}` };
  console.log('   Authenticated as:', loginJson.user?.name);

  // 2. Sites
  console.log('2. Fetching Sites...');
  const sitesRaw = extractArray(await apiGet('/sites?limit=200', headers));
  const sites = sitesRaw.map((s) => {
    const depObj = {};
    if (Array.isArray(s.staffDeployment)) {
      s.staffDeployment.forEach((d) => {
        if (d.role) depObj[d.role] = Number(d.count || 0);
      });
    } else if (s.staffDeployment && typeof s.staffDeployment === 'object') {
      Object.assign(depObj, s.staffDeployment);
    }
    return {
      id: s._id || s.id,
      name: s.name,
      clientId: '',
      clientName: s.clientName || 'No Client',
      location: s.location || '',
      areaSqft: Number(s.areaSqft || 0),
      contractValue: Number(s.contractValue || 0),
      contractEndDate: s.contractEndDate ? String(s.contractEndDate).slice(0, 10) : '',
      lat: String(s.latitude || '18.5204'),
      lng: String(s.longitude || '73.8567'),
      radius: String(s.geofenceRadius || '250'),
      services: Array.isArray(s.services) ? s.services : ['Housekeeping'],
      shifts: Array.isArray(s.shifts) && s.shifts.length ? s.shifts : [{ name: 'General Shift', start: '09:00', end: '18:00' }],
      deployment: depObj,
      managerReq: Number(s.managerCount || 1),
      supervisorReq: Number(s.supervisorCount || 1),
      status: mapStatus(s.status),
    };
  });
  console.log(`   Sites: ${sites.length}`);

  // 3. Employees (all pages)
  console.log('3. Fetching All Employees...');
  const employeesRaw = await fetchAllPages('/employees', headers, 20);
  const employees = employeesRaw.map((e) => ({
    id: e._id || e.id,
    employeeId: String(e.employeeId || ''),
    name: e.name || '',
    siteName: e.siteName || '',
    department: e.department || 'Housekeeping',
    role: e.position || e.role || 'Staff',
    shift: e.shift || 'General (default)',
    dob: e.dateOfBirth ? String(e.dateOfBirth).slice(0, 10) : '',
    gender: e.gender || 'Male',
    maritalStatus: e.maritalStatus || 'Single',
    dateOfJoining: e.dateOfJoining ? String(e.dateOfJoining).slice(0, 10) : '',
    dateOfExit: e.dateOfExit ? String(e.dateOfExit).slice(0, 10) : '',
    bloodGroup: e.bloodGroup || 'O +ve',
    status: mapStatus(e.status),
    phone: e.phone || '',
    email: e.email || '',
    address: e.permanentAddress || '',
    localAddress: e.localAddress || '',
    relativeName: e.relativeName || '',
    relation: e.relation || 'Father',
    childrenCount: Number(e.numberOfChildren || 0),
    emergencyContactName: e.relativeName || '',
    emergencyContactPhone: e.emergencyContactPhone || '',
    emergencyContact2: e.emergencyPhone2 || '',
    emergencyContactRelation: e.emergencyContactRelation || '',
    nomineeName: e.nomineeName || '',
    nomineeRelation: e.nomineeRelation || '',
    bankName: e.bankName || '',
    accountNumber: e.accountNumber || '',
    ifscCode: e.ifscCode || '',
    branchName: e.branchName || e.bankBranch || '',
    uanNumber: e.uanNumber || '',
    esicNumber: e.esicNumber || '',
    panNumber: e.panNumber || '',
    aadharNumber: e.aadharNumber || '',
    monthlySalary: Number(e.salary || 0),
    pantSize: e.pantSize || '',
    shirtSize: e.shirtSize || '',
    capSize: e.capSize || '',
    idCardIssued: Boolean(e.idCardIssued),
    westcoatIssued: Boolean(e.westcoatIssued),
    apronIssued: Boolean(e.apronIssued),
    photo: e.photo || '',
    employeeSignature: e.employeeSignature || '',
    authorizedSignature: e.authorizedSignature || '',
    signatures: {
      employee: e.employeeSignature || '',
      authorized: e.authorizedSignature || '',
    },
    faceRegistered: Boolean(e.hasFace || (Array.isArray(e.faceDescriptor) && e.faceDescriptor.length > 0)),
    documents: mapKycDocs(e.kycDocuments || e.documents),
    kycCompletionPercentage: Number(e.kycCompletionPercentage || 0),
    epfForm11: null,
  }));
  const withDocsCount = employees.filter((e) => Object.keys(e.documents || {}).length > 0).length;
  console.log(`   Employees: ${employees.length} (${employees.filter((e) => e.photo).length} with photos, ${withDocsCount} with KYC docs)`);

  // 4. Users
  console.log('4. Fetching Users...');
  const usersRaw = extractArray(await apiGet('/users?limit=200', headers));
  const knownPasswords = {
    's.k.enterprises7583@gmail.com': 'Sanit@7583',
    'someshrachchewar820@gmail.com': 'Somesh@1904',
    'dipalipote@gmail.com': 'Dipali@2026',
    'kunalrshendage@gmail.com': 'Nk@9093',
    'demoadmin@gmail.com': 'demo@123',
    'demomanager@gmail.com': 'demo@123',
    'demosuper@gmail.com': 'demo@123',
  };
  const users = usersRaw.map((u) => {
    const emailLower = String(u.email || '').toLowerCase();
    const sitesArr = Array.isArray(u.assignedSites)
      ? u.assignedSites.map((s) => (typeof s === 'string' ? s : s?.name || s?.siteName)).filter(Boolean)
      : u.siteName ? [u.siteName] : [];
    return {
      id: u._id || u.id,
      name: u.name || u.username || 'User',
      email: u.email,
      password: knownPasswords[emailLower] || 'demo@123',
      role: String(u.role || 'supervisor').toLowerCase().replace(/\s+/g, ''),
      department: u.department || 'Operations',
      assignedSites: sitesArr,
      joinDate: u.joinDate ? String(u.joinDate).slice(0, 10) : '2024-01-01',
      phone: u.phone || '',
      status: u.isActive === false ? 'Inactive' : 'Active',
      photo: u.avatar || '',
    };
  });
  const demoUsers = [
    { id: 'usr-admin', name: 'Demo Admin', email: 'demoadmin@gmail.com', password: 'demo@123', role: 'admin', department: 'Administration', assignedSites: [], joinDate: '2024-01-01', phone: '', status: 'Active', photo: '' },
    { id: 'usr-manager', name: 'Demo Manager', email: 'demomanager@gmail.com', password: 'demo@123', role: 'manager', department: 'Operations', assignedSites: ['PERNE', 'GLOBAL INSPERIA', 'Elpro Mall HK'], joinDate: '2024-01-01', phone: '', status: 'Active', photo: '' },
    { id: 'usr-supervisor', name: 'Demo Supervisor', email: 'demosuper@gmail.com', password: 'demo@123', role: 'supervisor', department: 'Housekeeping', assignedSites: ['PERNE'], joinDate: '2024-01-01', phone: '', status: 'Active', photo: '' },
  ];
  demoUsers.forEach((du) => {
    if (!users.some((u) => u.email.toLowerCase() === du.email.toLowerCase())) users.push(du);
  });
  console.log(`   Users: ${users.length}`);

  // 5. Attendance (fetch up to 25 pages = 2,500 most recent records!)
  console.log('5. Fetching Attendance (up to 25 pages)...');
  const attRaw = await fetchAllPages('/attendance', headers, 25);
  const attendance = attRaw.map((a) => ({
    id: a._id || a.id,
    date: a.date ? String(a.date).slice(0, 10) : new Date().toISOString().split('T')[0],
    employeeId: a.employeeId?._id || a.employeeId || '',
    empCode: a.employeeId?.employeeId || a.empCode || '',
    employeeName: a.employeeName || a.employeeId?.name || '',
    siteName: a.siteName || a.site || '',
    department: a.department || 'Housekeeping',
    shift: a.shift || 'General Shift',
    status: a.status === 'present' ? 'Present' : a.status === 'absent' ? 'Absent' : a.status === 'weekly_off' ? 'Weekly Off' : (a.status || 'Present'),
    checkIn: a.checkInTime || '',
    checkOut: a.checkOutTime || '',
    hours: String(a.totalHours || a.hours || (a.checkOutTime ? '8.0' : '0')),
    location: a.location || `${a.siteName || 'Site'} Gate`,
    photoCaptured: Boolean(a.checkInPhoto),
  }));
  console.log(`   Attendance: ${attendance.length}`);

  // 6. Salary Structures (all 4 pages = 360)
  console.log('6. Fetching Salary Structures...');
  const salRaw = await fetchAllPages('/salary-structures', headers, 10);
  const salaryStructures = salRaw.map((s) => {
    const emp = employees.find((e) => e.id === (s.employeeId?._id || s.employeeId));
    return {
      id: s._id || s.id,
      employeeId: s.employeeId?._id || s.employeeId || '',
      employeeName: emp?.name || s.employeeName || 'Employee',
      siteName: emp?.siteName || s.siteName || 'PERNE',
      gross: Number(s.basicSalary || s.gross || 0),
      da: Number(s.da || 0),
      hra: Number(s.hra || 0),
      cca: Number(s.conveyance || s.cca || 0),
      medical: Number(s.medical || 0),
      otherAll: Number(s.otherAllowances || 0),
      bonus: Number(s.bonus || 0),
      leaveEncash: Number(s.leave || 0),
      arrears: Number(s.arrears || 0),
      pf: Number(s.pf || 0),
      esic: Number(s.esic || 0),
      advance: Number(s.advance || 0),
      mlwf: Number(s.mlwf || 0),
      professionTax: Number(s.professionTax || 0),
      incomeTax: Number(s.incomeTax || 0),
    };
  });
  console.log(`   Salary Structures: ${salaryStructures.length}`);

  // 7. EPF Forms, Machines, Leaves, CRM Clients, Incidents, Cleaning Photos, Work Queries
  console.log('7. Fetching EPF, Machines, Leaves, CRM, Incidents, Cleaning Photos & Work Queries...');
  const epfRaw = extractArray(await apiGet('/epf-forms?limit=500', headers));
  const epfForms = epfRaw.map((f) => ({
    id: f._id || f.id,
    employeeId: f.employeeId || f.employee?._id || '',
    memberName: f.memberName || '',
    fatherOrSpouseName: f.fatherOrSpouseName || '',
    relationType: f.relationshipType || 'Father',
    dob: f.dateOfBirth ? String(f.dateOfBirth).slice(0, 10) : '',
    gender: f.gender || 'Male',
    maritalStatus: f.maritalStatus || 'Single',
    email: f.email || '',
    mobile: f.mobile || '',
    earlierEpf1952: f.earlierEpfMember ? 'Yes' : 'No',
    earlierEps1995: f.earlierEpsMember ? 'Yes' : 'No',
    prevUan: f.previousUan || f.uanNumber || '',
    prevPfNo: f.previousPfNumber || '',
    internationalWorker: f.internationalWorker ? 'Yes' : 'No',
    countryOfOrigin: f.countryOfOrigin || '',
    passportNo: f.passportNumber || '',
    aadharNumber: f.aadharNumber || '',
    panNumber: f.panNumber || '',
    bankAccount: f.bankAccountNumber || '',
    ifscCode: f.ifscCode || '',
    place: f.place || 'Pune',
    declarationDate: f.declarationDate ? String(f.declarationDate).slice(0, 10) : (f.createdAt ? String(f.createdAt).slice(0, 10) : ''),
  }));
  // Link EPF Form 11 onto matching employees
  const epfByEmpCode = new Map(epfForms.map((f) => [String(f.employeeId), f]));
  for (const emp of employees) {
    const match = epfByEmpCode.get(String(emp.employeeId)) || epfByEmpCode.get(String(emp.id));
    if (match) emp.epfForm11 = match;
  }

  const machinesRaw = extractArray(await apiGet('/machines?limit=200', headers));
  const machines = machinesRaw.map((m) => ({
    id: m._id || m.id,
    name: m.name || '',
    model: m.model || '',
    manufacturer: m.manufacturer || '',
    serialNumber: m.serialNumber || '',
    siteName: m.location || m.siteName || 'PERNE',
    department: m.department || 'Housekeeping',
    assignedTo: m.assignedTo || '',
    status: mapStatus(m.status),
    cost: Number(m.cost || 0),
    quantity: Number(m.quantity || 1),
    purchaseDate: m.purchaseDate ? String(m.purchaseDate).slice(0, 10) : '',
    description: m.description || '',
  }));

  const leavesRaw = extractArray(await apiGet('/leaves?limit=200', headers));
  const leaves = leavesRaw.map((l) => ({
    id: l._id || l.id,
    applicantName: l.employeeName || l.applicantName || 'Employee',
    applicantRole: l.applicantRole || 'employee',
    siteName: l.siteName || 'PERNE',
    leaveType: l.leaveType || 'Annual',
    fromDate: l.fromDate ? String(l.fromDate).slice(0, 10) : '',
    toDate: l.toDate ? String(l.toDate).slice(0, 10) : '',
    days: Number(l.totalDays || 1),
    reason: l.reason || '',
    contactNumber: l.contactNumber || '',
    status: mapStatus(l.status),
    appliedBy: l.appliedBy || l.employeeName || '',
    appliedDate: l.createdAt ? String(l.createdAt).slice(0, 10) : '',
  }));

  const clientsRaw = extractArray(await apiGet('/crm/clients?limit=200', headers));
  const crmClients = clientsRaw.map((c) => ({
    id: c._id || c.id,
    name: c.name || '',
    company: c.company || c.name || '',
    email: c.email || '',
    phone: c.phone || '',
    city: c.city || '',
    expectedValue: Number(c.expectedValue || 0),
    industry: c.industry || 'Facility Management',
    address: c.address || '',
    contactPerson: c.contactPerson || c.name || '',
    status: mapStatus(c.status || 'Active'),
  }));

  const incRaw = extractArray(await apiGet('/incidents?limit=200', headers));
  const incidents = incRaw.map((i) => ({
    id: i._id || i.id,
    date: i.date ? String(i.date).slice(0, 10) : (i.createdAt ? String(i.createdAt).slice(0, 10) : ''),
    siteName: i.site || i.siteId?.name || 'PERNE',
    category: i.type || 'Incident',
    description: i.description || '',
    reportedBy: i.reportedBy?.name || i.reportedBy || 'Supervisor',
    status: 'Open',
    photo: i.photoUrl || '',
  }));

  const cpRaw = extractArray(await apiGet('/cleaning-photos?limit=200', headers));
  const cleaningPhotos = cpRaw.map((c) => ({
    id: c._id || c.id,
    date: c.createdAt ? String(c.createdAt).slice(0, 10) : '',
    siteName: c.site || c.siteId?.name || 'PERNE',
    area: c.remark || 'Site Area',
    uploadedBy: c.uploadedBy?.name || c.uploadedBy || 'Supervisor',
    caption: c.remark || 'Cleaning Photo',
    photoData: c.photoUrl || '',
  }));

  // Fetch Work Queries across supervisors (sample active supervisors)
  const supUsers = users.filter((u) => u.role === 'supervisor' && u.id && !u.id.startsWith('usr-'));
  let workQueries = [];
  for (const sup of supUsers.slice(0, 10)) {
    const wqRes = await apiGet(`/work-queries?supervisorId=${sup.id}`, headers);
    const wqArr = extractArray(wqRes);
    wqArr.forEach((q) => {
      if (!workQueries.some((x) => x.id === (q._id || q.id))) {
        workQueries.push({
          id: q._id || q.id,
          title: q.title || q.queryTitle || 'Work Query',
          description: q.description || '',
          serviceId: q.serviceId || 'SRV-001',
          category: q.category || 'General',
          serviceType: q.serviceType || 'Maintenance',
          priority: mapStatus(q.priority || 'Medium'),
          status: mapStatus(q.status || 'Pending'),
          siteName: q.siteName || sup.assignedSites[0] || 'PERNE',
          reportedBy: sup.name,
          createdAt: q.createdAt ? String(q.createdAt).slice(0, 10) : '',
          photos: q.photos || [],
        });
      }
    });
  }

  const tasksRaw = extractArray(await apiGet('/tasks?limit=200', headers));
  const invoicesRaw = extractArray(await apiGet('/invoices?limit=200', headers));
  const expensesRaw = extractArray(await apiGet('/expenses?limit=200', headers));
  const invRaw = extractArray(await apiGet('/inventory?limit=200', headers));
  const leadsRaw = extractArray(await apiGet('/crm/leads?limit=200', headers));
  const commsRaw = extractArray(await apiGet('/crm/communications?limit=200', headers));

  // 8. Truncate & write local DB
  const newDb = {
    sites,
    users,
    employees,
    epfForms,
    attendance,
    tasks: tasksRaw,
    trainings: [],
    workQueries,
    inventory: invRaw,
    machines,
    machineUpdates: [],
    invoices: invoicesRaw,
    expenses: expensesRaw,
    siteVisits: [],
    crmClients,
    crmLeads: leadsRaw,
    crmComms: commsRaw,
    leaves,
    salaryStructures,
    deductions: [],
    groomingRecords: [],
    incidents,
    cleaningPhotos,
    auditLogs: [
      {
        id: `aud-${Date.now()}`,
        when: new Date().toISOString(),
        action: 'LIVE_MIGRATION_FULL',
        by: 'System',
        entity: 'Database',
        description: `Full live migration: ${sites.length} sites, ${employees.length} employees, ${attendance.length} attendance, ${salaryStructures.length} salary structures, ${incidents.length} incidents, ${cleaningPhotos.length} cleaning photos`,
        detail: 'Extracted from sk-backend-868y.onrender.com',
      },
    ],
    checkInLogs: {},
    shiftDeployments: {},
  };

  fs.mkdirSync(path.dirname(DB_FILE), { recursive: true });
  fs.writeFileSync(DB_FILE, JSON.stringify(newDb, null, 2), 'utf-8');
  console.log('COMPLETE! Summary:', {
    sites: sites.length,
    employees: employees.length,
    employeesWithPhotos: employees.filter((e) => e.photo).length,
    users: users.length,
    attendance: attendance.length,
    salaryStructures: salaryStructures.length,
    epfForms: epfForms.length,
    machines: machines.length,
    leaves: leaves.length,
    incidents: incidents.length,
    cleaningPhotos: cleaningPhotos.length,
    workQueries: workQueries.length,
    crmClients: crmClients.length,
  });
}

run().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
