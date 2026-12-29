import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Mail, Lock, Loader2, ShieldCheck, LogIn, UserCog, Shield, Briefcase, UserCheck } from 'lucide-react';
import { useApp, ROLE_PREFIX } from '../context/AppContext';

const DEMO_ACCOUNTS = [
  { role: 'superadmin', label: 'Super Admin', email: 's.k.enterprises7583@gmail.com', pass: 'Sanit@7583', icon: Shield },
  { role: 'admin', label: 'Admin', email: 'demoadmin@gmail.com', pass: 'demo@123', icon: UserCog },
  { role: 'manager', label: 'Manager', email: 'demomanager@gmail.com', pass: 'demo@123', icon: Briefcase },
  { role: 'supervisor', label: 'Supervisor', email: 'demosuper@gmail.com', pass: 'demo@123', icon: UserCheck },
];

export default function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      // Auto-detect role from account credentials
      const user = await login(email, password);
      navigate(`${ROLE_PREFIX[user.role] || '/superadmin'}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // 1-click direct login shortcut (auto-detects role)
  const handleDirectLogin = async (acc) => {
    setError('');
    setLoading(true);
    try {
      const user = await login(acc.email, acc.pass);
      navigate(`${ROLE_PREFIX[user.role] || '/superadmin'}/dashboard`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-950 text-slate-900 dark:text-white flex flex-col items-center justify-center p-4 transition-colors">
      <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl overflow-hidden">
        <div className="h-1.5 w-full bg-blue-600" />

        <div className="p-7 sm:p-8">
          {/* SK Facility Management Services Logo */}
          <div className="flex flex-col items-center text-center mb-6">
            <img
              src="/sk-logo.jpg"
              alt="SK Facility Management Services"
              className="h-12 w-auto object-contain mb-3 rounded"
            />
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">SK PROJECT</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Facility Management System</p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 dark:bg-red-500/15 border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-300 text-xs font-medium">
              {error}
            </div>
          )}

          {/* 1-Click Direct Login Shortcuts */}
          <div className="mb-5 pb-5 border-b border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 mb-2.5 text-center">
              Quick Direct Login (1-Click)
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => {
                const Icon = acc.icon;
                return (
                  <button
                    key={acc.role}
                    type="button"
                    disabled={loading}
                    onClick={() => handleDirectLogin(acc)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-slate-800 dark:hover:bg-slate-700 border border-blue-200/70 dark:border-slate-700 text-xs font-semibold text-blue-700 dark:text-blue-300 transition-colors disabled:opacity-50"
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{acc.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-4 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-white"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Remember Me & Forgot Password */}
            <div className="flex items-center justify-between text-xs">
              <label className="flex items-center gap-2 text-slate-600 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <span>Remember Me</span>
              </label>
              <Link to="/forgot-password" className="text-blue-600 dark:text-blue-400 hover:underline font-medium">
                Forgot Password?
              </Link>
            </div>

            {/* Sign In Button */}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm shadow-md flex items-center justify-center gap-2 disabled:opacity-60 transition-colors"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
            <span>Secure access to SK PROJECT management system</span>
          </div>
        </div>
      </div>
    </div>
  );
}
