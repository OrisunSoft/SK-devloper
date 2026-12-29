-- SK PROJECT - Facility Management System (MySQL Schema)
CREATE DATABASE IF NOT EXISTS sk_facility;
USE sk_facility;

CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password VARCHAR(255) NOT NULL,
  role ENUM('superadmin', 'admin', 'manager', 'supervisor', 'employee') NOT NULL,
  department VARCHAR(100),
  assigned_sites JSON,
  join_date DATE,
  phone VARCHAR(30),
  status ENUM('Active', 'Inactive') DEFAULT 'Active',
  photo LONGTEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sites (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  client_id VARCHAR(64),
  client_name VARCHAR(150),
  location VARCHAR(255),
  area_sqft INT DEFAULT 0,
  contract_value DECIMAL(12,2) DEFAULT 0,
  contract_end_date DATE,
  lat VARCHAR(32),
  lng VARCHAR(32),
  radius VARCHAR(32),
  services JSON,
  shifts JSON,
  deployment JSON,
  manager_req INT DEFAULT 1,
  supervisor_req INT DEFAULT 1,
  status ENUM('Active', 'Inactive') DEFAULT 'Active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS employees (
  id VARCHAR(64) PRIMARY KEY,
  employee_id VARCHAR(32) NOT NULL UNIQUE,
  name VARCHAR(150) NOT NULL,
  site_name VARCHAR(150) NOT NULL,
  department VARCHAR(100) NOT NULL,
  role VARCHAR(100),
  shift VARCHAR(100) DEFAULT 'General (default)',
  dob DATE,
  gender VARCHAR(30),
  marital_status VARCHAR(30),
  date_of_joining DATE,
  blood_group VARCHAR(16),
  status ENUM('Active', 'Inactive', 'Left') DEFAULT 'Active',
  phone VARCHAR(20),
  email VARCHAR(150),
  aadhar_number VARCHAR(20),
  pan_number VARCHAR(20),
  esic_number VARCHAR(40),
  uan_number VARCHAR(40),
  address TEXT,
  local_address TEXT,
  monthly_salary DECIMAL(12,2) DEFAULT 0,
  bank_name VARCHAR(100),
  account_number VARCHAR(50),
  ifsc_code VARCHAR(20),
  branch_name VARCHAR(100),
  relative_name VARCHAR(150),
  relation VARCHAR(40),
  children_count INT DEFAULT 0,
  emergency_contact_phone VARCHAR(20),
  emergency_contact_2 VARCHAR(20),
  nominee_name VARCHAR(150),
  nominee_relation VARCHAR(40),
  pant_size VARCHAR(16),
  shirt_size VARCHAR(16),
  cap_size VARCHAR(16),
  id_card_issued BOOLEAN DEFAULT FALSE,
  westcoat_issued BOOLEAN DEFAULT FALSE,
  apron_issued BOOLEAN DEFAULT FALSE,
  photo LONGTEXT,
  face_registered BOOLEAN DEFAULT FALSE,
  documents JSON,
  signatures JSON,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS epf_forms (
  id VARCHAR(64) PRIMARY KEY,
  employee_id VARCHAR(64) NOT NULL,
  form_data JSON NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS attendance (
  id VARCHAR(64) PRIMARY KEY,
  att_date DATE NOT NULL,
  employee_id VARCHAR(64) NOT NULL,
  emp_code VARCHAR(32),
  employee_name VARCHAR(150),
  site_name VARCHAR(150),
  department VARCHAR(100),
  shift VARCHAR(100),
  status ENUM('Present', 'Absent', 'Weekly Off', 'Half Day') DEFAULT 'Present',
  check_in VARCHAR(20),
  check_out VARCHAR(20),
  hours VARCHAR(10),
  location VARCHAR(150),
  photo_captured BOOLEAN DEFAULT FALSE
);

CREATE TABLE IF NOT EXISTS tasks (
  id VARCHAR(64) PRIMARY KEY,
  title VARCHAR(200) NOT NULL,
  type VARCHAR(60),
  site_name VARCHAR(150),
  priority ENUM('Low', 'Medium', 'High', 'Urgent') DEFAULT 'Medium',
  status ENUM('Pending', 'In Progress', 'Completed', 'Cancelled') DEFAULT 'Pending',
  description TEXT,
  start_date DATE,
  end_date DATE,
  due_date_time VARCHAR(40),
  assigned_by VARCHAR(100),
  assigned_to_role VARCHAR(50),
  assigned_to_name VARCHAR(150),
  staff_count INT DEFAULT 1,
  progress INT DEFAULT 0
);

CREATE TABLE IF NOT EXISTS leaves (
  id VARCHAR(64) PRIMARY KEY,
  applicant_name VARCHAR(150) NOT NULL,
  applicant_role VARCHAR(40),
  site_name VARCHAR(150),
  leave_type VARCHAR(40),
  from_date DATE,
  to_date DATE,
  days INT DEFAULT 1,
  reason TEXT,
  contact_number VARCHAR(30),
  status ENUM('Pending', 'Approved', 'Rejected', 'Cancelled') DEFAULT 'Pending',
  applied_by VARCHAR(100),
  applied_date DATE
);

CREATE TABLE IF NOT EXISTS invoices (
  id VARCHAR(64) PRIMARY KEY,
  invoice_no VARCHAR(60) NOT NULL,
  invoice_type ENUM('Tax', 'Performance') DEFAULT 'Tax',
  site_name VARCHAR(150),
  client_name VARCHAR(150),
  service_period VARCHAR(60),
  sac_code VARCHAR(30) DEFAULT '999424',
  net_taxable_value DECIMAL(12,2) DEFAULT 0,
  sgst DECIMAL(12,2) DEFAULT 0,
  cgst DECIMAL(12,2) DEFAULT 0,
  total_amount DECIMAL(12,2) DEFAULT 0,
  status ENUM('Paid', 'Pending', 'Overdue') DEFAULT 'Pending',
  due_date DATE,
  paid_date VARCHAR(30),
  payment_method VARCHAR(60),
  items JSON
);

CREATE TABLE IF NOT EXISTS expenses (
  id VARCHAR(64) PRIMARY KEY,
  site_name VARCHAR(150),
  type VARCHAR(60),
  category VARCHAR(80),
  description TEXT,
  amount DECIMAL(12,2) DEFAULT 0,
  exp_date DATE,
  vendor VARCHAR(150),
  payment_method VARCHAR(60),
  approval_status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending'
);
