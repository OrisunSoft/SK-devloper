import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Menu,
  Bell,
  Sun,
  Moon,
  LogOut,
  UserPlus,
  LayoutDashboard,
  Briefcase,
  Cpu,
  Receipt,
  MapPin,
  Users,
  HeartHandshake,
  UserCheck,
  CalendarOff,
  ClipboardList,
  Wrench,
  CalendarDays,
  GraduationCap,
  HelpCircle,
  FileSpreadsheet,
  X,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Contact,
  ArrowLeft,
  CheckCheck,
  MessageSquare,
  Trash2,
  FileCheck2,
  UserPlus as UserAddedIcon,
} from 'lucide-react';
import { useApp, ROLE_LABELS, ROLE_PREFIX } from '../context/AppContext';

export function getNavForRole(role) {
  const prefix = ROLE_PREFIX[role] || '/superadmin';
  if (role === 'superadmin') {
    return [
      { label: 'Dashboard', path: `${prefix}/dashboard`, icon: LayoutDashboard },
      { label: 'Attendance', path: `${prefix}/attendanceview`, icon: UserCheck },
      { label: 'Operations', path: `${prefix}/operations`, icon: Briefcase },
      { label: 'Inventory / ERP', path: `${prefix}/erp`, icon: Cpu },
      { label: 'Billing & Finance', path: `${prefix}/billing`, icon: Receipt },
      { label: 'Invoice & Settlement', path: `${prefix}/invoice-settlement`, icon: FileCheck2 },
      { label: 'Site Visits', path: `${prefix}/site-visits`, icon: MapPin },
      { label: 'Users & Roles', path: `${prefix}/users`, icon: Users },
      { label: 'CRM', path: `${prefix}/crm`, icon: HeartHandshake },
      { label: 'HRMS', path: `${prefix}/hrms`, icon: FileSpreadsheet },
      { label: 'Employee Directory', path: `${prefix}/directory`, icon: Contact },
      { label: 'Team Chat', path: `${prefix}/chat`, icon: MessageSquare },
      { label: 'Recycle Bin', path: `${prefix}/recycle-bin`, icon: Trash2 },
    ];
  }
  if (role === 'admin') {
    return [
      { label: 'Dashboard', path: `${prefix}/dashboard`, icon: LayoutDashboard },
      { label: 'Attendance', path: `${prefix}/attendanceview`, icon: UserCheck },
      { label: 'Operations', path: `${prefix}/operations`, icon: Briefcase },
      { label: 'Inventory / ERP', path: `${prefix}/erp`, icon: Cpu },
      { label: 'Billing & Finance', path: `${prefix}/billing`, icon: Receipt },
      { label: 'Invoice & Settlement', path: `${prefix}/invoice-settlement`, icon: FileCheck2 },
      { label: 'CRM', path: `${prefix}/crm`, icon: HeartHandshake },
      { label: 'HRMS', path: `${prefix}/hrms`, icon: FileSpreadsheet },
      { label: 'Employee Directory', path: `${prefix}/directory`, icon: Contact },
      { label: 'Team Chat', path: `${prefix}/chat`, icon: MessageSquare },
      { label: 'Recycle Bin', path: `${prefix}/recycle-bin`, icon: Trash2 },
      { label: 'My Leave', path: `${prefix}/leave`, icon: CalendarOff },
    ];
  }
  if (role === 'manager') {
    return [
      { label: 'Dashboard', path: `${prefix}/dashboard`, icon: LayoutDashboard },
      { label: 'Operations', path: `${prefix}/operations`, icon: Briefcase },
      { label: 'Assign Task', path: `${prefix}/assigntask`, icon: ClipboardList },
      { label: 'Assigned Sites', path: `${prefix}/sites`, icon: MapPin },
      { label: 'HRMS', path: `${prefix}/hrms`, icon: FileSpreadsheet },
      { label: 'Employee Directory', path: `${prefix}/directory`, icon: Contact },
      { label: 'Team Chat', path: `${prefix}/chat`, icon: MessageSquare },
      { label: 'Leave', path: `${prefix}/leave`, icon: CalendarOff },
      { label: 'Attendance', path: `${prefix}/attendanceview`, icon: UserCheck },
    ];
  }
  return [
    { label: 'Dashboard', path: `${prefix}/dashboard`, icon: LayoutDashboard },
    { label: 'Attendance', path: `${prefix}/attendance`, icon: UserCheck },
    { label: 'My Tasks', path: `${prefix}/tasks`, icon: ClipboardList },
    { label: 'Assigned Task', path: `${prefix}/assigntask`, icon: Briefcase },
    { label: 'Inventory', path: `${prefix}/inventory`, icon: Cpu },
    { label: 'Machines', path: `${prefix}/machine-status`, icon: Wrench },
    { label: 'My Team', path: `${prefix}/hrms`, icon: Users },
    { label: 'Employee Directory', path: `${prefix}/directory`, icon: Contact },
    { label: 'Team Chat', path: `${prefix}/chat`, icon: MessageSquare },
    { label: 'Leave', path: `${prefix}/leave`, icon: CalendarOff },
    { label: 'Work Query', path: `${prefix}/query`, icon: HelpCircle },
    { label: 'Roster', path: `${prefix}/supervisorroster`, icon: CalendarDays },
    { label: 'Training', path: `${prefix}/supervisortraining`, icon: GraduationCap },
    { label: 'Salary Slip', path: `${prefix}/salary-slip`, icon: Receipt },
  ];
}

export default function Layout({ title, subtitle, children, onOpenCreateNew, showFab = false }) {
  const { user, darkMode, setDarkMode, logout, data } = useApp();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifRead, setNotifRead] = useState(() => sessionStorage.getItem('sk_notif_read') === '1');
  const [globalQuery, setGlobalQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  if (!user) return null;

  const navItems = getNavForRole(user.role);
  const prefix = ROLE_PREFIX[user.role] || '/superadmin';

  const isScopedRole = (user.role === 'manager' || user.role === 'supervisor') && (user.assignedSites || []).length > 0;
  const allowedSitesSet = new Set((user.assignedSites || []).map((s) => String(s).toLowerCase()));
  const searchableEmployees = (data.employees || []).filter(
    (e) => !isScopedRole || allowedSitesSet.has(String(e.siteName || '').toLowerCase())
  );
  const trimmedGlobal = globalQuery.trim().toLowerCase();
  const globalMatches = trimmedGlobal
    ? searchableEmployees.filter((e) =>
        String(e.name || '').toLowerCase().includes(trimmedGlobal) ||
        String(e.employeeId || '').toLowerCase().includes(trimmedGlobal) ||
        String(e.phone || '').toLowerCase().includes(trimmedGlobal) ||
        String(e.siteName || '').toLowerCase().includes(trimmedGlobal)
      ).slice(0, 8)
    : [];

  const handleSelectGlobalEmp = (emp) => {
    setGlobalQuery('');
    setSearchFocused(false);
    setMobileSearchOpen(false);
    navigate(`${prefix}/directory?emp=${emp.id}`);
  };

  const pendingLeavesCount = data.leaves.filter((l) => l.status === 'Pending').length;
  const openQueriesCount = data.workQueries.filter((q) => q.status === 'Pending').length;
  const lowStockCount = data.inventory.filter((i) => i.quantity <= i.reorderLevel).length;
  const crmAlerts = (user.role === 'superadmin' || user.role === 'admin')
    ? (data.crmLeads || []).filter((l) => l.alertEnabled || l.followUpDate)
    : [];
  const empAddedAlerts = (data.notifications || []).filter(
    (n) => (!n.targetRoles || n.targetRoles.includes(user.role)) && !(n.readBy || []).includes(user.id)
  );
  const totalNotifs = pendingLeavesCount + openQueriesCount + lowStockCount + crmAlerts.length + empAddedAlerts.length;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const SidebarContent = ({ isMobile = false }) => (
    <div className="flex flex-col h-full bg-[#111827] text-white">
      {/* Brand Block */}
      <div className={`p-4 border-b border-gray-800 flex items-center ${collapsed && !isMobile ? 'justify-center' : 'justify-between'}`}>
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex items-center justify-center shrink-0">
            <img src="/sk-icon.png" alt="SK" className="h-9 w-auto object-contain drop-shadow-[0_2px_6px_rgba(56,189,248,0.25)]" />
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-bold text-sm tracking-wide truncate">SK PROJECT</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" />
              </div>
              <p className="text-[11px] text-gray-400 font-medium truncate">{ROLE_LABELS[user.role] || user.role}</p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button onClick={() => setDrawerOpen(false)} className="p-1 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800">
            <X className="w-5 h-5" />
          </button>
        ) : (
          !collapsed && (
            <button
              onClick={() => setCollapsed(true)}
              className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
              title="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )
        )}
      </div>

      {!isMobile && collapsed && (
        <div className="flex justify-center pt-2">
          <button
            onClick={() => setCollapsed(false)}
            className="p-1.5 rounded-lg text-gray-400 hover:text-white hover:bg-gray-800"
            title="Expand sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Navigation Links with clean short SVGs */}
      <nav className="flex-1 overflow-y-auto p-2.5 space-y-1">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.path;
          return (
            <button
              key={item.path}
              title={collapsed && !isMobile ? item.label : undefined}
              onClick={() => {
                navigate(item.path);
                if (isMobile) setDrawerOpen(false);
              }}
              className={`w-full flex items-center ${collapsed && !isMobile ? 'justify-center px-2' : 'gap-3 px-3'} py-2.5 rounded-xl text-xs font-medium transition-all ${
                active
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-300 hover:bg-gray-800/80 hover:text-white'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" strokeWidth={2} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      {/* Bottom Profile Card & Logout */}
      <div className="p-2.5 border-t border-gray-800 space-y-1.5">
        <button
          onClick={() => {
            navigate(`${prefix}/profile`);
            if (isMobile) setDrawerOpen(false);
          }}
          title={user.name}
          className={`w-full flex items-center ${collapsed && !isMobile ? 'justify-center p-2' : 'gap-2.5 p-2'} rounded-xl bg-gray-800/70 hover:bg-gray-800 transition-colors text-left`}
        >
          <div className="w-8 h-8 rounded-full bg-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
            {user.name?.charAt(0)?.toUpperCase() || 'U'}
          </div>
          {(!collapsed || isMobile) && (
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">{user.name}</p>
              <p className="text-[11px] text-gray-400 truncate">{user.email}</p>
            </div>
          )}
        </button>
        <button
          onClick={handleLogout}
          title="Logout"
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold text-red-400 hover:bg-red-500/10 hover:text-red-300 transition-colors"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {(!collapsed || isMobile) && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      {/* Persistent Desktop Sidebar (hidden on mobile/tablet) */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 sticky top-0 h-screen border-r border-gray-800 transition-all duration-200 no-print ${
          collapsed ? 'w-18' : 'w-60'
        }`}
      >
        <SidebarContent isMobile={false} />
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden no-print">
          <div className="fixed inset-0 bg-black/60 backdrop-blur-xs" onClick={() => setDrawerOpen(false)} />
          <aside className="relative w-72 max-w-[82vw] h-full shadow-2xl z-10 flex flex-col">
            <SidebarContent isMobile={true} />
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Header Bar */}
        <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200/80 dark:border-slate-800 shadow-xs px-3 sm:px-6 py-2.5 sm:py-3 no-print">
          <div className="max-w-7xl mx-auto flex items-center justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              {/* Mobile-only Hamburger */}
              <button
                onClick={() => setDrawerOpen(true)}
                className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-slate-900 dark:text-white truncate">{title}</h1>
                {subtitle && <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 truncate">{subtitle}</p>}
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {/* Desktop Global Employee Search */}
              <div className="relative hidden md:block w-64 lg:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={globalQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setTimeout(() => setSearchFocused(false), 180)}
                  onChange={(e) => { setGlobalQuery(e.target.value); setSearchFocused(true); }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && trimmedGlobal) {
                      setSearchFocused(false);
                      navigate(`${prefix}/directory?q=${encodeURIComponent(globalQuery.trim())}`);
                    }
                  }}
                  placeholder="Search employee by name or ID..."
                  className="w-full pl-9 pr-7 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {globalQuery && (
                  <button
                    type="button"
                    onClick={() => setGlobalQuery('')}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
                {searchFocused && trimmedGlobal && (
                  <div className="absolute left-0 right-0 top-full mt-1.5 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden z-50">
                    {globalMatches.length === 0 ? (
                      <div className="p-3 text-xs text-slate-500 text-center">No matching employees found</div>
                    ) : (
                      <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
                        {globalMatches.map((emp) => (
                          <button
                            key={emp.id}
                            type="button"
                            onMouseDown={() => handleSelectGlobalEmp(emp)}
                            className="w-full px-3 py-2 flex items-center gap-2.5 text-left hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className="w-8 h-8 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden flex items-center justify-center text-[11px] font-bold text-blue-700 shrink-0">
                              {emp.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : (emp.name || 'SK').slice(0, 2).toUpperCase()}
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-xs font-bold text-slate-900 dark:text-white truncate">{emp.name}</p>
                              <p className="text-[10px] text-slate-500 truncate">ID: {emp.employeeId} • {emp.siteName} • {emp.role}</p>
                            </div>
                          </button>
                        ))}
                        <button
                          type="button"
                          onMouseDown={() => { setSearchFocused(false); navigate(`${prefix}/directory?q=${encodeURIComponent(globalQuery.trim())}`); }}
                          className="w-full px-3 py-2 text-center text-[11px] font-semibold text-blue-600 bg-slate-50 dark:bg-slate-800/70 hover:bg-blue-50"
                        >
                          View all matches in Employee Directory →
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Mobile Search Toggle */}
              <button
                type="button"
                onClick={() => setMobileSearchOpen((v) => !v)}
                className="md:hidden p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label="Search employees"
              >
                <Search className="w-5 h-5" />
              </button>

              {showFab && onOpenCreateNew && (
                <button
                  onClick={onOpenCreateNew}
                  title={user.role === 'superadmin' || user.role === 'admin' ? 'Create User / Add' : 'Add Employee'}
                  aria-label={user.role === 'superadmin' || user.role === 'admin' ? 'Create User / Add' : 'Add Employee'}
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-sm transition-colors whitespace-nowrap"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span className="hidden xs:inline sm:inline">
                    {user.role === 'superadmin' || user.role === 'admin' ? 'Create User' : 'Add Employee'}
                  </span>
                </button>
              )}

              {/* Notification Bell */}
              <div className="relative">
                <button
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  title="Notifications"
                  aria-label="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {!notifRead && totalNotifs > 0 && (
                    <span className="absolute top-1 right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-slate-900">
                      {totalNotifs > 9 ? '9+' : totalNotifs}
                    </span>
                  )}
                </button>
                {notifOpen && (
                  <>
                    <div className="fixed inset-0 z-40 sm:hidden bg-slate-900/20 backdrop-blur-[1px]" onClick={() => setNotifOpen(false)} />
                    <div className="fixed inset-x-3 top-14 sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-slate-700 overflow-hidden z-50">
                      <div className="flex items-center justify-between px-4 py-3 bg-slate-50 dark:bg-slate-800/80 border-b border-gray-200 dark:border-slate-800">
                        <div className="flex items-center gap-2">
                          <Bell className="w-4 h-4 text-blue-600" />
                          <span className="text-xs font-bold text-slate-900 dark:text-white">Notifications</span>
                          {!notifRead && totalNotifs > 0 && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-700 dark:bg-rose-900/40 dark:text-rose-300 text-[10px] font-bold">
                              {totalNotifs} New
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1">
                          {totalNotifs > 0 && !notifRead && (
                            <button
                              type="button"
                              onClick={() => { setNotifRead(true); sessionStorage.setItem('sk_notif_read', '1'); }}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold text-blue-600 hover:bg-blue-50 dark:hover:bg-slate-700"
                            >
                              <CheckCheck className="w-3.5 h-3.5" /> Mark read
                            </button>
                          )}
                          <button onClick={() => setNotifOpen(false)} className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-700" aria-label="Close notifications">
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="p-3 space-y-2 text-xs max-h-80 overflow-y-auto">
                        {empAddedAlerts.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 px-1">
                              New Employee Alerts ({empAddedAlerts.length})
                            </p>
                            {empAddedAlerts.slice(0, 5).map((n) => (
                              <button
                                key={n.id}
                                type="button"
                                onClick={() => { setNotifOpen(false); navigate(`${prefix}/directory`); }}
                                className="w-full text-left p-2.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/80 dark:bg-emerald-900/20 border border-emerald-200/70 flex items-start gap-2.5 transition-colors"
                              >
                                <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                                  <UserAddedIcon className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-slate-900 dark:text-white truncate">{n.title}</p>
                                  <p className="text-[11px] text-emerald-700 dark:text-emerald-300 mt-0.5">{n.message}</p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}
                        {crmAlerts.length > 0 && (
                          <div className="space-y-1.5">
                            <p className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 px-1">
                              CRM Reschedule Alerts ({crmAlerts.length})
                            </p>
                            {crmAlerts.map((lead) => (
                              <button
                                key={lead.id}
                                type="button"
                                onClick={() => { setNotifOpen(false); navigate(`${prefix}/crm`); }}
                                className="w-full text-left p-2.5 rounded-xl bg-amber-50/70 hover:bg-amber-100/80 dark:bg-amber-900/20 dark:hover:bg-amber-900/30 border border-amber-200/70 dark:border-amber-800/40 flex items-start gap-2.5 transition-colors"
                              >
                                <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-700 flex items-center justify-center shrink-0">
                                  <HeartHandshake className="w-4 h-4" />
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="font-bold text-slate-900 dark:text-white truncate">{lead.company} — {lead.name}</p>
                                  <p className="text-[11px] text-amber-700 dark:text-amber-300 mt-0.5">
                                    Follow-up: {lead.followUpDate || 'Scheduled'} {lead.followUpTime ? `at ${lead.followUpTime}` : ''}
                                  </p>
                                </div>
                              </button>
                            ))}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() => { setNotifOpen(false); navigate(user.role === 'superadmin' ? `${prefix}/hrms` : `${prefix}/leave`); }}
                          className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-700 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-lg bg-amber-100 dark:bg-amber-900/40 text-amber-600 flex items-center justify-center shrink-0">
                            <CalendarOff className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 dark:text-white">Leave Requests</p>
                            <p className="text-[11px] text-slate-500"><strong>{pendingLeavesCount}</strong> pending leave request(s) awaiting review</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => { setNotifOpen(false); navigate(user.role === 'supervisor' ? `${prefix}/query` : `${prefix}/operations`); }}
                          className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-700 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-lg bg-rose-100 dark:bg-rose-900/40 text-rose-600 flex items-center justify-center shrink-0">
                            <HelpCircle className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 dark:text-white">Work Queries</p>
                            <p className="text-[11px] text-slate-500"><strong>{openQueriesCount}</strong> open work quer{openQueriesCount === 1 ? 'y' : 'ies'} need attention</p>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => { setNotifOpen(false); navigate(user.role === 'supervisor' ? `${prefix}/inventory` : `${prefix}/erp`); }}
                          className="w-full text-left p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/60 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-700 flex items-center gap-3 transition-colors"
                        >
                          <div className="w-8 h-8 rounded-lg bg-blue-100 dark:bg-blue-900/40 text-blue-600 flex items-center justify-center shrink-0">
                            <Cpu className="w-4 h-4" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-bold text-slate-900 dark:text-white">Inventory Alerts</p>
                            <p className="text-[11px] text-slate-500"><strong>{lowStockCount}</strong> inventory item(s) below reorder level</p>
                          </div>
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>

              {/* Theme Toggle */}
              <button
                onClick={() => setDarkMode((d) => !d)}
                className="p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title={darkMode ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                aria-label="Toggle theme"
              >
                {darkMode ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
              </button>

              {/* Profile Pill (Desktop) */}
              <button
                type="button"
                onClick={() => navigate(`${prefix}/profile`)}
                className="hidden sm:inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title={`${user.name} (${ROLE_LABELS[user.role] || user.role})`}
              >
                <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-[11px] font-bold flex items-center justify-center">
                  {(user.name || 'U').slice(0, 1).toUpperCase()}
                </span>
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-200 max-w-[100px] truncate">
                  {user.name?.split(' ')[0] || 'Profile'}
                </span>
              </button>
            </div>
          </div>
          {mobileSearchOpen && (
            <div className="md:hidden mt-2 pt-2 border-t border-gray-100 dark:border-slate-800 relative">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && trimmedGlobal) {
                      setMobileSearchOpen(false);
                      navigate(`${prefix}/directory?q=${encodeURIComponent(globalQuery.trim())}`);
                    }
                  }}
                  placeholder="Search employee by name or ID..."
                  className="w-full pl-9 pr-8 py-2 rounded-xl border border-gray-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"
                  autoFocus
                />
                {globalQuery && (
                  <button type="button" onClick={() => setGlobalQuery('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400">
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
              {trimmedGlobal && (
                <div className="mt-1.5 bg-white dark:bg-slate-900 rounded-xl border border-gray-200 dark:border-slate-700 shadow-lg max-h-60 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
                  {globalMatches.length === 0 ? (
                    <div className="p-3 text-xs text-slate-500 text-center">No matching employees</div>
                  ) : (
                    globalMatches.map((emp) => (
                      <button
                        key={emp.id}
                        type="button"
                        onClick={() => handleSelectGlobalEmp(emp)}
                        className="w-full px-3 py-2 flex items-center gap-2 text-left hover:bg-blue-50 dark:hover:bg-slate-800"
                      >
                        <div className="w-7 h-7 rounded-full bg-slate-200 overflow-hidden flex items-center justify-center text-[10px] font-bold text-blue-700 shrink-0">
                          {emp.photo ? <img src={emp.photo} alt="" className="w-full h-full object-cover" /> : (emp.name || 'SK').slice(0, 2).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold truncate">{emp.name}</p>
                          <p className="text-[10px] text-slate-500 truncate">ID: {emp.employeeId} • {emp.siteName}</p>
                        </div>
                      </button>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </header>

        {/* Main Content */}
        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 sm:py-5">
          {!location.pathname.endsWith('/dashboard') && (
            <div className="mb-3 flex items-center no-print">
              <button
                type="button"
                onClick={() => (window.history.length > 1 ? navigate(-1) : navigate(`${prefix}/dashboard`))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 shadow-xs transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
            </div>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
