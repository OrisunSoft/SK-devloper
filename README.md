# S K Enterprises — Facility Management System (SK PROJECT)

Full-stack role-based Facility Management System built with **React + Vite + Tailwind CSS**, **Node.js + Express**, **MySQL** (with automatic `server/data/db.json` fallback), and **on-device Face Recognition (`@vladmandic/face-api`)**.

---

## 1. Prerequisites
- **Node.js** `v18+` (includes `npm`)
- **MySQL** `8.0+` *(optional — if MySQL is not connected, the server automatically uses `server/data/db.json`)*

---

## 2. Quick Setup & Run (Local / New Laptop)

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables (`.env` in project root, optional):**
   ```env
   PORT=5000
   JWT_SECRET=your_strong_secret_key

   # MySQL (optional - falls back to server/data/db.json if omitted or unreachable)
   MYSQL_HOST=localhost
   MYSQL_PORT=3306
   MYSQL_USER=root
   MYSQL_PASSWORD=your_mysql_password
   MYSQL_DATABASE=sk_facility

   # SMTP for Super Admin Forgot Password emails
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your_email@gmail.com
   SMTP_PASS=your_app_password
   SMTP_FROM="SK Facility Management <your_email@gmail.com>"
   ```

3. **Restore the MySQL Database Backup *(if using MySQL)*:**
   ```bash
   mysql -u root -p < server/data/sk_facility_backup.sql
   ```
   *(All employees, sites, salary structures, sent salary slips, attendance, tasks, machines, invoices, KYC/documents, and image paths are also included in `server/data/db.json` and `server/uploads/`.)*

4. **Build frontend & start the server:**
   ```bash
   npm run build
   npm start
   ```
   Or run development mode (frontend + backend concurrently):
   ```bash
   npm run dev
   ```

5. **Open in browser:**
   `http://localhost:5000`

---

## 3. Database Backup & Media Assets Included
- **SQL Full Backup:** `server/data/sk_facility_backup.sql` (regenerated via `node server/export-sql-backup.js`)
- **MySQL Schema:** `server/schema.sql`
- **JSON Data Store:** `server/data/db.json`
- **Uploaded Images & Assets:** `server/uploads/` (employee photos, face captures, chat attachments) and `public/` (`sk-logo.jpg`, `models/` for Face AI)
- **System & Deployment Guide:** `SK_Facility_System_Changes_and_Deployment_Guide.pdf`

---

## 4. Login Credentials

| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `s.k.enterprises7583@gmail.com` | `Sanit@7583` |
| **Admin** | `demoadmin@gmail.com` | `demo@123` |
| **Manager** | `demomanager@gmail.com` | `demo@123` |
| **Supervisor (PERNE)** | `demosuper@gmail.com` | `demo@123` |

---

## 5. Key Implemented Modules
- **Wages Slip (Rule 27(2) Maharashtra Minimum Wages Rules, 1963):** Exact S K Enterprises payslip layout with `Paid Days`, `ESIC NO`, `UAN`, `EMOLUMENTS`, pro-rated `EARNINGS` (`BASIC`, `DA`, `HRA`, `OTHER`, `BONUS`, `LEAVE`, `OT`, `ARREARS`), `DEDUCTIONS` (`PF`, `ESIC`, `PT`, `MLWF`, `ADVANCE`, `UNIFORM & ID`, `FINE`), and `NET PAYABLE` PDF preview/download.
- **Face Recognition Attendance:** Live auto-detect with animated SVG verification success overlay, first-time face registration + auto check-in, and returning face matching.
- **Manual Attendance:** Native `<input type="time">` pickers with automatic hours calculation and one-click Quick Shift presets for both supervisors and management.
- **HRMS, Payroll, Operations, ERP/Machines, Billing & Invoice Settlement, CRM, Internal Chat, Recycle Bin, and Audit Logs.**
