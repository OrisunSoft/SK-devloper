import React, { useState, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { KeyRound, ArrowLeft, CheckCircle2, AlertTriangle, Eye, EyeOff } from 'lucide-react';

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const token = searchParams.get('token') || '';

  const [checking, setChecking] = useState(true);
  const [tokenInfo, setTokenInfo] = useState(null);
  const [tokenError, setTokenError] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!token) {
      setTokenError('Missing password reset token.');
      setChecking(false);
      return;
    }
    fetch(`/api/auth/verify-reset-token?token=${encodeURIComponent(token)}`)
      .then((r) => r.json().then((d) => ({ ok: r.ok, d })))
      .then(({ ok, d }) => {
        if (!ok || !d.valid) setTokenError(d.error || 'Invalid or expired reset link.');
        else setTokenInfo(d);
      })
      .catch(() => setTokenError('Failed to verify reset link.'))
      .finally(() => setChecking(false));
  }, [token]);

  const handleReset = async (e) => {
    e.preventDefault();
    setFormError('');
    if (newPassword.length < 6) {
      setFormError('Password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, newPassword }),
      });
      const json = await res.json();
      if (!res.ok || !json.ok) {
        setFormError(json.error || 'Failed to reset password.');
        return;
      }
      setDone(true);
      setTimeout(() => navigate('/login'), 2500);
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white relative overflow-hidden flex items-center justify-center p-4">
      <div className="relative z-10 w-full max-w-md bg-gray-900/80 backdrop-blur-xl border border-gray-800 rounded-2xl shadow-2xl overflow-hidden">
        <div className="h-1.5 w-full bg-gradient-to-r from-blue-500 to-cyan-500" />
        <div className="p-8 text-center">
          <div className="w-14 h-14 mx-auto rounded-full bg-blue-500/15 border border-cyan-500/30 flex items-center justify-center mb-4">
            <KeyRound className="w-7 h-7 text-cyan-400" />
          </div>
          <h1 className="text-xl font-bold text-white">Reset Super Admin Password</h1>

          {checking && <p className="text-xs text-slate-400 mt-3">Verifying reset link...</p>}

          {!checking && tokenError && (
            <div className="mt-4 p-4 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex flex-col items-center gap-2">
              <AlertTriangle className="w-6 h-6" />
              <p>{tokenError}</p>
              <Link to="/forgot-password" className="text-cyan-400 font-semibold underline mt-1">
                Request a new reset link
              </Link>
            </div>
          )}

          {!checking && !tokenError && done && (
            <div className="mt-4 p-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex flex-col items-center gap-2">
              <CheckCircle2 className="w-6 h-6" />
              <p>Password reset successful! Redirecting to login...</p>
            </div>
          )}

          {!checking && !tokenError && !done && tokenInfo && (
            <form onSubmit={handleReset} className="space-y-4 text-left mt-4">
              <p className="text-xs text-slate-400 text-center">
                Account: <strong className="text-white">{tokenInfo.name}</strong> ({tokenInfo.email})
              </p>
              {formError && (
                <div className="p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs">
                  {formError}
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">New Password</label>
                <div className="relative">
                  <input
                    type={showPw ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimum 6 characters"
                    className="w-full bg-slate-800/80 border border-gray-700 rounded-xl px-4 py-2.5 pr-10 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">Confirm New Password</label>
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full bg-slate-800/80 border border-gray-700 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-cyan-500"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-cyan-500 hover:from-blue-600 hover:to-cyan-600 text-white font-semibold text-sm shadow-lg"
              >
                {submitting ? 'Updating Password...' : 'Update Password'}
              </button>
            </form>
          )}

          <Link to="/login" className="inline-flex items-center gap-1.5 text-xs text-cyan-400 hover:text-cyan-300 mt-6 font-medium">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
