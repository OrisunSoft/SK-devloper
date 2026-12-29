import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AppContext = createContext(null);

export const ROLE_PREFIX = {
  superadmin: '/superadmin',
  admin: '/admin',
  manager: '/manager',
  supervisor: '/supervisor',
};

export const ROLE_LABELS = {
  superadmin: 'Super Admin',
  admin: 'Admin',
  manager: 'Manager',
  supervisor: 'Supervisor',
};

export function formatINR(num) {
  const n = Number(num || 0);
  return '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 2 });
}

export function exportCSV(filename, rows) {
  if (!rows || !rows.length) return;
  const headers = Object.keys(rows[0]);
  const csv = [
    headers.join(','),
    ...rows.map((r) =>
      headers
        .map((h) => {
          const val = r[h] === null || r[h] === undefined ? '' : String(r[h]);
          return `"${val.replace(/"/g, '""')}"`;
        })
        .join(',')
    ),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AppProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('sk_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem('sk_theme') === 'dark';
  });

  const [data, setData] = useState({
    sites: [],
    users: [],
    employees: [],
    attendance: [],
    tasks: [],
    trainings: [],
    workQueries: [],
    inventory: [],
    machines: [],
    machineUpdates: [],
    invoices: [],
    expenses: [],
    siteVisits: [],
    crmClients: [],
    crmLeads: [],
    crmComms: [],
    leaves: [],
    salaryStructures: [],
    deductions: [],
    groomingRecords: [],
    incidents: [],
    cleaningPhotos: [],
    auditLogs: [],
    checkInLogs: {},
    shiftDeployments: {},
  });

  const [loading, setLoading] = useState(true);
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('sk_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  const toast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const refreshData = useCallback(async () => {
    const token = localStorage.getItem('sk_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await fetch('/api/bootstrap', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.status === 401) {
        setUser(null);
        localStorage.removeItem('sk_user');
        localStorage.removeItem('sk_token');
        return;
      }
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Bootstrap error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const login = async (email, password, role) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password, role }),
    });
    const json = await res.json();
    if (!res.ok) throw new Error(json.error || 'Login failed');
    setUser(json.user);
    localStorage.setItem('sk_user', JSON.stringify(json.user));
    localStorage.setItem('sk_token', json.token);
    await refreshData();
    toast(`Welcome back, ${json.user.name}!`);
    return json.user;
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('sk_user');
    localStorage.removeItem('sk_token');
    toast('Logged out successfully', 'info');
  };

  const apiCall = async (url, method = 'GET', body = null) => {
    const token = localStorage.getItem('sk_token');
    const opts = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    };
    if (body) opts.body = JSON.stringify(body);
    const res = await fetch(url, opts);
    if (res.status === 401) {
      setUser(null);
      localStorage.removeItem('sk_user');
      localStorage.removeItem('sk_token');
    }
    const json = await res.json();
    if (!res.ok) {
      toast(json.error || 'Operation failed', 'error');
      throw new Error(json.error || 'Operation failed');
    }
    await refreshData();
    return json;
  };

  return (
    <AppContext.Provider
      value={{
        user,
        setUser,
        darkMode,
        setDarkMode,
        data,
        loading,
        refreshData,
        login,
        logout,
        apiCall,
        toast,
      }}
    >
      {children}
      {/* Bottom-right Sonner-style Toast Stack */}
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 max-w-sm no-print">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-medium flex items-center gap-2 transition-all animate-in fade-in slide-in-from-bottom-2 ${
              t.type === 'error'
                ? 'bg-red-600 text-white border-red-500'
                : t.type === 'info'
                ? 'bg-slate-800 text-white border-slate-700'
                : 'bg-emerald-600 text-white border-emerald-500'
            }`}
          >
            <span>{t.message}</span>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
