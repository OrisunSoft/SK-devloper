const fs = require('fs');
const path = require('path');

const DB_FILE = path.join(__dirname, 'data', 'db.json');
const SCHEMA_FILE = path.join(__dirname, 'schema.sql');
const OUT_FILE = path.join(__dirname, 'data', 'sk_facility_backup.sql');

function sqlStr(val) {
  if (val === null || val === undefined || val === '') return 'NULL';
  const s = String(val)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/\r/g, '\\r')
    .replace(/\n/g, '\\n');
  return `'${s}'`;
}

function sqlDate(val) {
  if (!val) return 'NULL';
  const s = String(val).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return 'NULL';
  return `'${s}'`;
}

function sqlJson(val) {
  return sqlStr(JSON.stringify(val ?? null));
}

function sqlNum(val, fallback = 0) {
  const n = Number(val);
  return Number.isFinite(n) ? String(n) : String(fallback);
}

function sqlBool(val) {
  return val ? 'TRUE' : 'FALSE';
}

const db = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const schema = fs.readFileSync(SCHEMA_FILE, 'utf8');

const lines = [];
lines.push('-- ============================================================');
lines.push('-- SK PROJECT - Full MySQL Database Backup');
lines.push(`-- Generated: ${new Date().toISOString()}`);
lines.push('-- Usage on another laptop: mysql -u root -p < server/data/sk_facility_backup.sql');
lines.push('-- ============================================================');
lines.push('');
lines.push(schema);
lines.push('');
lines.push('-- Additional tables for complete backup');
lines.push(`CREATE TABLE IF NOT EXISTS salary_structures (
  id VARCHAR(64) PRIMARY KEY,
  employee_id VARCHAR(64),
  employee_name VARCHAR(150),
  site_name VARCHAR(150),
  gross DECIMAL(12,2) DEFAULT 0,
  da DECIMAL(12,2) DEFAULT 0,
  hra DECIMAL(12,2) DEFAULT 0,
  cca DECIMAL(12,2) DEFAULT 0,
  medical DECIMAL(12,2) DEFAULT 0,
  other_all DECIMAL(12,2) DEFAULT 0,
  bonus DECIMAL(12,2) DEFAULT 0,
  leave_encash DECIMAL(12,2) DEFAULT 0,
  arrears DECIMAL(12,2) DEFAULT 0,
  pf DECIMAL(12,2) DEFAULT 0,
  esic DECIMAL(12,2) DEFAULT 0,
  advance DECIMAL(12,2) DEFAULT 0,
  mlwf DECIMAL(12,2) DEFAULT 0,
  profession_tax DECIMAL(12,2) DEFAULT 0,
  income_tax DECIMAL(12,2) DEFAULT 0
);`);
lines.push(`CREATE TABLE IF NOT EXISTS machines (id VARCHAR(64) PRIMARY KEY, payload JSON);`);
lines.push(`CREATE TABLE IF NOT EXISTS incidents (id VARCHAR(64) PRIMARY KEY, payload JSON);`);
lines.push(`CREATE TABLE IF NOT EXISTS cleaning_photos (id VARCHAR(64) PRIMARY KEY, payload JSON);`);
lines.push(`CREATE TABLE IF NOT EXISTS crm_clients (id VARCHAR(64) PRIMARY KEY, payload JSON);`);
lines.push(`CREATE TABLE IF NOT EXISTS audit_logs (id VARCHAR(64) PRIMARY KEY, payload JSON);`);
lines.push('');
lines.push('SET FOREIGN_KEY_CHECKS = 0;');
lines.push('');

// Users
for (const u of db.users || []) {
  const role = ['superadmin', 'admin', 'manager', 'supervisor', 'employee'].includes(u.role) ? u.role : 'employee';
  const status = u.status === 'Inactive' ? 'Inactive' : 'Active';
  lines.push(
    `REPLACE INTO users (id, name, email, password, role, department, assigned_sites, join_date, phone, status, photo) VALUES (${sqlStr(u.id)}, ${sqlStr(u.name || 'User')}, ${sqlStr(u.email)}, ${sqlStr(u.password || 'demo@123')}, '${role}', ${sqlStr(u.department)}, ${sqlJson(u.assignedSites || [])}, ${sqlDate(u.joinDate)}, ${sqlStr(u.phone)}, '${status}', ${sqlStr(u.photo)});`
  );
}
lines.push('');

// Sites
for (const s of db.sites || []) {
  const status = s.status === 'Inactive' ? 'Inactive' : 'Active';
  lines.push(
    `REPLACE INTO sites (id, name, client_id, client_name, location, area_sqft, contract_value, contract_end_date, lat, lng, radius, services, shifts, deployment, manager_req, supervisor_req, status) VALUES (${sqlStr(s.id)}, ${sqlStr(s.name)}, ${sqlStr(s.clientId)}, ${sqlStr(s.clientName)}, ${sqlStr(s.location)}, ${sqlNum(s.areaSqft)}, ${sqlNum(s.contractValue)}, ${sqlDate(s.contractEndDate)}, ${sqlStr(s.lat)}, ${sqlStr(s.lng)}, ${sqlStr(s.radius)}, ${sqlJson(s.services || [])}, ${sqlJson(s.shifts || [])}, ${sqlJson(s.deployment || {})}, ${sqlNum(s.managerReq, 1)}, ${sqlNum(s.supervisorReq, 1)}, '${status}');`
  );
}
lines.push('');

// Employees
for (const e of db.employees || []) {
  const status = ['Active', 'Inactive', 'Left'].includes(e.status) ? e.status : 'Active';
  lines.push(
    `REPLACE INTO employees (id, employee_id, name, site_name, department, role, shift, dob, gender, marital_status, date_of_joining, blood_group, status, phone, email, aadhar_number, pan_number, esic_number, uan_number, address, local_address, monthly_salary, bank_name, account_number, ifsc_code, branch_name, relative_name, relation, children_count, emergency_contact_phone, emergency_contact_2, nominee_name, nominee_relation, pant_size, shirt_size, cap_size, id_card_issued, westcoat_issued, apron_issued, photo, face_registered, documents, signatures) VALUES (${sqlStr(e.id)}, ${sqlStr(e.employeeId || e.id)}, ${sqlStr(e.name)}, ${sqlStr(e.siteName || 'PERNE')}, ${sqlStr(e.department || 'Housekeeping')}, ${sqlStr(e.role)}, ${sqlStr(e.shift || 'General (default)')}, ${sqlDate(e.dob)}, ${sqlStr(e.gender)}, ${sqlStr(e.maritalStatus)}, ${sqlDate(e.dateOfJoining)}, ${sqlStr(e.bloodGroup)}, '${status}', ${sqlStr(e.phone)}, ${sqlStr(e.email)}, ${sqlStr(e.aadharNumber)}, ${sqlStr(e.panNumber)}, ${sqlStr(e.esicNumber)}, ${sqlStr(e.uanNumber)}, ${sqlStr(e.address)}, ${sqlStr(e.localAddress)}, ${sqlNum(e.monthlySalary)}, ${sqlStr(e.bankName)}, ${sqlStr(e.accountNumber)}, ${sqlStr(e.ifscCode)}, ${sqlStr(e.branchName)}, ${sqlStr(e.relativeName)}, ${sqlStr(e.relation)}, ${sqlNum(e.childrenCount)}, ${sqlStr(e.emergencyContactPhone)}, ${sqlStr(e.emergencyContact2)}, ${sqlStr(e.nomineeName)}, ${sqlStr(e.nomineeRelation)}, ${sqlStr(e.pantSize)}, ${sqlStr(e.shirtSize)}, ${sqlStr(e.capSize)}, ${sqlBool(e.idCardIssued)}, ${sqlBool(e.westcoatIssued)}, ${sqlBool(e.apronIssued)}, ${sqlStr(e.photo)}, ${sqlBool(e.faceRegistered)}, ${sqlJson(e.documents || {})}, ${sqlJson(e.signatures || {})});`
  );
}
lines.push('');

// EPF Forms
for (const f of db.epfForms || []) {
  lines.push(
    `REPLACE INTO epf_forms (id, employee_id, form_data) VALUES (${sqlStr(f.id)}, ${sqlStr(f.employeeId)}, ${sqlJson(f)});`
  );
}
lines.push('');

// Attendance
for (const a of db.attendance || []) {
  const status = ['Present', 'Absent', 'Weekly Off', 'Half Day'].includes(a.status) ? a.status : 'Present';
  lines.push(
    `REPLACE INTO attendance (id, att_date, employee_id, emp_code, employee_name, site_name, department, shift, status, check_in, check_out, hours, location, photo_captured) VALUES (${sqlStr(a.id)}, ${sqlDate(a.date) === 'NULL' ? "'2026-12-29'" : sqlDate(a.date)}, ${sqlStr(a.employeeId)}, ${sqlStr(a.empCode)}, ${sqlStr(a.employeeName)}, ${sqlStr(a.siteName)}, ${sqlStr(a.department)}, ${sqlStr(a.shift)}, '${status}', ${sqlStr(a.checkIn)}, ${sqlStr(a.checkOut)}, ${sqlStr(a.hours)}, ${sqlStr(a.location)}, ${sqlBool(a.photoCaptured)});`
  );
}
lines.push('');

// Salary Structures
for (const s of db.salaryStructures || []) {
  lines.push(
    `REPLACE INTO salary_structures (id, employee_id, employee_name, site_name, gross, da, hra, cca, medical, other_all, bonus, leave_encash, arrears, pf, esic, advance, mlwf, profession_tax, income_tax) VALUES (${sqlStr(s.id)}, ${sqlStr(s.employeeId)}, ${sqlStr(s.employeeName)}, ${sqlStr(s.siteName)}, ${sqlNum(s.gross)}, ${sqlNum(s.da)}, ${sqlNum(s.hra)}, ${sqlNum(s.cca)}, ${sqlNum(s.medical)}, ${sqlNum(s.otherAll)}, ${sqlNum(s.bonus)}, ${sqlNum(s.leaveEncash)}, ${sqlNum(s.arrears)}, ${sqlNum(s.pf)}, ${sqlNum(s.esic)}, ${sqlNum(s.advance)}, ${sqlNum(s.mlwf)}, ${sqlNum(s.professionTax)}, ${sqlNum(s.incomeTax)});`
  );
}
lines.push('');

// Leaves
for (const l of db.leaves || []) {
  const status = ['Pending', 'Approved', 'Rejected', 'Cancelled'].includes(l.status) ? l.status : 'Pending';
  lines.push(
    `REPLACE INTO leaves (id, applicant_name, applicant_role, site_name, leave_type, from_date, to_date, days, reason, contact_number, status, applied_by, applied_date) VALUES (${sqlStr(l.id)}, ${sqlStr(l.applicantName || 'Staff')}, ${sqlStr(l.applicantRole)}, ${sqlStr(l.siteName)}, ${sqlStr(l.leaveType)}, ${sqlDate(l.fromDate)}, ${sqlDate(l.toDate)}, ${sqlNum(l.days, 1)}, ${sqlStr(l.reason)}, ${sqlStr(l.contactNumber)}, '${status}', ${sqlStr(l.appliedBy)}, ${sqlDate(l.appliedDate)});`
  );
}

// JSON payload tables
for (const m of db.machines || []) lines.push(`REPLACE INTO machines (id, payload) VALUES (${sqlStr(m.id)}, ${sqlJson(m)});`);
for (const i of db.incidents || []) lines.push(`REPLACE INTO incidents (id, payload) VALUES (${sqlStr(i.id)}, ${sqlJson(i)});`);
for (const c of db.cleaningPhotos || []) lines.push(`REPLACE INTO cleaning_photos (id, payload) VALUES (${sqlStr(c.id)}, ${sqlJson(c)});`);
for (const c of db.crmClients || []) lines.push(`REPLACE INTO crm_clients (id, payload) VALUES (${sqlStr(c.id)}, ${sqlJson(c)});`);
for (const a of db.auditLogs || []) lines.push(`REPLACE INTO audit_logs (id, payload) VALUES (${sqlStr(a.id)}, ${sqlJson(a)});`);

lines.push('');
lines.push('SET FOREIGN_KEY_CHECKS = 1;');

fs.writeFileSync(OUT_FILE, lines.join('\n'), 'utf8');
console.log('SQL backup generated:', OUT_FILE, 'size bytes:', fs.statSync(OUT_FILE).size);
