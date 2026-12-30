import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider, useApp, ROLE_PREFIX } from './context/AppContext';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import ResetPasswordPage from './pages/ResetPasswordPage';
import DashboardPage from './pages/DashboardPage';
import AttendanceViewPage from './pages/AttendanceViewPage';
import OperationsPage from './pages/OperationsPage';
import ErpPage from './pages/ErpPage';
import BillingPage from './pages/BillingPage';
import SiteVisitsPage from './pages/SiteVisitsPage';
import UsersPage from './pages/UsersPage';
import CrmPage from './pages/CrmPage';
import HrmsPage from './pages/HrmsPage';
import EmployeeDirectoryPage from './pages/EmployeeDirectoryPage';
import InvoiceSettlementPage from './pages/InvoiceSettlementPage';
import RecycleBinPage from './pages/RecycleBinPage';
import ChatPage from './pages/ChatPage';
import LeavePage from './pages/LeavePage';
import ProfilePage from './pages/ProfilePage';
import {
  MachineStatusPage,
  GroomingPage,
  IncidentsPage,
  CleaningPhotosPage,
  ShiftDeploymentPage,
  SalarySlipPage,
  WorkQueryPage,
  SupervisorTasksPage,
} from './pages/SupervisorOpsPages';

function Protected({ children }) {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return children;
}

function HomeRedirect() {
  const { user } = useApp();
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={`${ROLE_PREFIX[user.role] || '/superadmin'}/dashboard`} replace />;
}

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          <Route path="/" element={<HomeRedirect />} />

          {/* Super Admin */}
          <Route path="/superadmin/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/superadmin/attendanceview" element={<Protected><AttendanceViewPage /></Protected>} />
          <Route path="/superadmin/operations" element={<Protected><OperationsPage /></Protected>} />
          <Route path="/superadmin/erp" element={<Protected><ErpPage /></Protected>} />
          <Route path="/superadmin/billing" element={<Protected><BillingPage /></Protected>} />
          <Route path="/superadmin/invoice-settlement" element={<Protected><InvoiceSettlementPage /></Protected>} />
          <Route path="/superadmin/site-visits" element={<Protected><SiteVisitsPage /></Protected>} />
          <Route path="/superadmin/users" element={<Protected><UsersPage /></Protected>} />
          <Route path="/superadmin/crm" element={<Protected><CrmPage /></Protected>} />
          <Route path="/superadmin/hrms" element={<Protected><HrmsPage /></Protected>} />
          <Route path="/superadmin/directory" element={<Protected><EmployeeDirectoryPage /></Protected>} />
          <Route path="/superadmin/chat" element={<Protected><ChatPage /></Protected>} />
          <Route path="/superadmin/recycle-bin" element={<Protected><RecycleBinPage /></Protected>} />
          <Route path="/superadmin/profile" element={<Protected><ProfilePage /></Protected>} />

          {/* Admin */}
          <Route path="/admin/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/admin/attendance" element={<Protected><AttendanceViewPage /></Protected>} />
          <Route path="/admin/attendanceview" element={<Protected><AttendanceViewPage /></Protected>} />
          <Route path="/admin/operations" element={<Protected><OperationsPage /></Protected>} />
          <Route path="/admin/erp" element={<Protected><ErpPage /></Protected>} />
          <Route path="/admin/billing" element={<Protected><BillingPage /></Protected>} />
          <Route path="/admin/invoice-settlement" element={<Protected><InvoiceSettlementPage /></Protected>} />
          <Route path="/admin/crm" element={<Protected><CrmPage /></Protected>} />
          <Route path="/admin/hrms" element={<Protected><HrmsPage /></Protected>} />
          <Route path="/admin/directory" element={<Protected><EmployeeDirectoryPage /></Protected>} />
          <Route path="/admin/chat" element={<Protected><ChatPage /></Protected>} />
          <Route path="/admin/recycle-bin" element={<Protected><RecycleBinPage /></Protected>} />
          <Route path="/admin/leave" element={<Protected><LeavePage /></Protected>} />
          <Route path="/admin/profile" element={<Protected><ProfilePage /></Protected>} />

          {/* Manager */}
          <Route path="/manager/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/manager/attendanceview" element={<Protected><AttendanceViewPage /></Protected>} />
          <Route path="/manager/operations" element={<Protected><OperationsPage /></Protected>} />
          <Route path="/manager/assigntask" element={<Protected><OperationsPage managerAssignOnly /></Protected>} />
          <Route path="/manager/sites" element={<Protected><SiteVisitsPage managerMode /></Protected>} />
          <Route path="/manager/hrms" element={<Protected><HrmsPage /></Protected>} />
          <Route path="/manager/directory" element={<Protected><EmployeeDirectoryPage /></Protected>} />
          <Route path="/manager/chat" element={<Protected><ChatPage /></Protected>} />
          <Route path="/manager/leave" element={<Protected><LeavePage /></Protected>} />
          <Route path="/manager/profile" element={<Protected><ProfilePage /></Protected>} />

          {/* Supervisor */}
          <Route path="/supervisor/dashboard" element={<Protected><DashboardPage /></Protected>} />
          <Route path="/supervisor/attendance" element={<Protected><AttendanceViewPage /></Protected>} />
          <Route path="/supervisor/tasks" element={<Protected><SupervisorTasksPage mode="my" /></Protected>} />
          <Route path="/supervisor/assigntask" element={<Protected><SupervisorTasksPage mode="assigned" /></Protected>} />
          <Route path="/supervisor/inventory" element={<Protected><ErpPage /></Protected>} />
          <Route path="/supervisor/machine-status" element={<Protected><MachineStatusPage /></Protected>} />
          <Route path="/supervisor/grooming" element={<Protected><GroomingPage /></Protected>} />
          <Route path="/supervisor/incidents" element={<Protected><IncidentsPage /></Protected>} />
          <Route path="/supervisor/cleaning-photos" element={<Protected><CleaningPhotosPage /></Protected>} />
          <Route path="/supervisor/shift-deployment" element={<Protected><ShiftDeploymentPage /></Protected>} />
          <Route path="/supervisor/salary-slip" element={<Protected><SalarySlipPage /></Protected>} />
          <Route path="/supervisor/hrms" element={<Protected><HrmsPage /></Protected>} />
          <Route path="/supervisor/directory" element={<Protected><EmployeeDirectoryPage /></Protected>} />
          <Route path="/supervisor/chat" element={<Protected><ChatPage /></Protected>} />
          <Route path="/supervisor/leave" element={<Protected><LeavePage /></Protected>} />
          <Route path="/supervisor/query" element={<Protected><WorkQueryPage /></Protected>} />
          <Route path="/supervisor/supervisorroster" element={<Protected><OperationsPage initialTab="Roster" /></Protected>} />
          <Route path="/supervisor/supervisortraining" element={<Protected><OperationsPage initialTab="Training & Briefing" /></Protected>} />
          <Route path="/supervisor/profile" element={<Protected><ProfilePage /></Protected>} />

          <Route path="*" element={<HomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
