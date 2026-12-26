import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock, Mail, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { BrandLogo } from '../components/common/BrandLogo';
import { useAuth } from '../contexts/AuthContext';
import { getDashboardPathByRole } from '../components/common/ProtectedRoute';

const demoLogins = [
  { label: 'Customer', email: 'customer@cooperativeconnect.com', password: 'Password@123' },
  { label: 'Worker', email: 'worker@cooperativeconnect.com', password: 'Password@123' },
  { label: 'Society', email: 'society@cooperativeconnect.com', password: 'Password@123' },
  { label: 'Admin', email: 'admin@cooperativeconnect.com', password: 'Password@123' },
];

export const LoginPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast.error('Please enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const loggedUser = await login(email, password);
      toast.success(`Welcome back, ${loggedUser.name}!`);
      navigate(getDashboardPathByRole(loggedUser.role));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleInstantDemoLogin = async (demoEmail: string, demoPassword: string) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setSubmitting(true);
    try {
      const loggedUser = await login(demoEmail, demoPassword);
      toast.success(`Signed in as ${loggedUser.name}`);
      navigate(getDashboardPathByRole(loggedUser.role));
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center py-12 px-4 sm:px-6">
      <div className="max-w-md w-full mx-auto">
        <div className="text-center mb-8">
          <BrandLogo size="lg" />
          <h1 className="mt-5 font-display text-2xl font-bold text-navy-950">Sign in to your account</h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Access your Customer, Worker, Cooperative Society, or Admin dashboard
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-soft border border-slate-200/80 p-7 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
                  Password
                </label>
                <Link to="/forgot-password" className="text-xs font-semibold text-emerald-600 hover:text-emerald-700">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  required
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 outline-none text-sm"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-sm transition-all"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Demo Login for All 4 Roles */}
          <div className="mt-6 pt-6 border-t border-slate-100">
            <p className="text-xs font-semibold text-slate-500 mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
              1-Click Demo Login (No Database Required):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {demoLogins.map((d) => (
                <button
                  key={d.label}
                  type="button"
                  disabled={submitting}
                  onClick={() => handleInstantDemoLogin(d.email, d.password)}
                  className="px-2.5 py-2 rounded-xl bg-slate-100 hover:bg-emerald-600 hover:text-white text-xs font-semibold text-slate-700 transition-colors"
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 text-center text-sm text-slate-600 space-y-2">
            <p>
              New to CooperativeConnect?{' '}
              <Link to="/register" className="font-semibold text-emerald-600 hover:text-emerald-700">
                Create an account
              </Link>
            </p>
            <p>
              <Link
                to="/admin-login"
                className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-navy-900"
              >
                <ShieldCheck className="w-3.5 h-3.5" /> Protected Admin Portal Login
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
