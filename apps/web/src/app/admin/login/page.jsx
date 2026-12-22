'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useAdminLayout } from '@/context/AdminLayoutContext';
import { useToast } from '@/context/ToastContext';
import { resolveMediaUrl } from '@/lib/api';
import { isValidEmail } from '@/lib/validators';

export default function AdminLoginPage() {
  const { user, loading, login } = useAuth();
  const { schoolSettings } = useAdminLayout();
  const { toast } = useToast();
  const router = useRouter();
  const schoolName = schoolSettings?.schoolName?.en || 'RoboTech Academy Siem Reap';
  const schoolLogo = resolveMediaUrl(schoolSettings?.logoUrl) || '/images/school-logo.jpg';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [showErrors, setShowErrors] = useState(false);

  const emailInvalid = showErrors && !isValidEmail(email);
  const passwordInvalid = showErrors && password.length < 6;

  useEffect(() => {
    if (!loading && user) {
      router.replace('/admin/website');
    }
  }, [loading, user, router]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setShowErrors(true);
    if (!isValidEmail(email) || password.length < 6) {
      toast.error('Please enter a valid email address and password (min 6 chars)');
      return;
    }
    setSubmitting(true);
    try {
      await login(email, password);
      toast.success(`Welcome back to ${schoolName}`);
      router.push('/admin/website');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/40 to-slate-100 flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className="bg-white rounded-3xl shadow-xl max-w-md w-full p-8 border border-slate-200/80"
      >
        <div className="flex items-center gap-3.5 pb-6 mb-6 border-b border-slate-100">
          <img
            src={schoolLogo}
            alt={schoolName}
            className="w-12 h-12 rounded-2xl object-cover border-2 border-[#1d6ef5]/25 shadow-sm shrink-0"
          />
          <div className="min-w-0">
            <div className="font-extrabold text-base text-[#0a2558] leading-tight truncate">{schoolName}</div>
            <div className="text-xs font-medium text-slate-500 mt-0.5">School Portal</div>
          </div>
        </div>

        <div className="mb-6">
          <h1 className="text-2xl font-extrabold text-[#0a2558]">Welcome Back</h1>
          <p className="text-xs text-slate-500 mt-1">Sign in with your account credentials to continue</p>
        </div>

          <form noValidate autoComplete="off" onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  autoComplete="off"
                  placeholder="Enter your email address"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition ${
                    emailInvalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
              </div>
              {emailInvalid && <p className="text-[11px] text-rose-600 mt-1">Email address is required</p>}
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition ${
                    passwordInvalid ? 'border-rose-500 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-700 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {passwordInvalid && <p className="text-[11px] text-rose-600 mt-1">Password is required (min 6 characters)</p>}
            </div>

            <motion.button
              whileHover={{ scale: 1.01 }}
              whileTap={{ scale: 0.98 }}
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-gradient-to-r from-[#0a2558] to-[#1d6ef5] hover:opacity-95 text-white text-sm font-bold flex items-center justify-center gap-2 transition shadow-sm disabled:opacity-60"
            >
              {submitting ? 'Signing in...' : 'Sign In'}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </form>

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs font-semibold text-[#1d6ef5] hover:underline">
            ← Back to Public School Website
          </Link>
        </div>
      </motion.div>
    </div>
  );
}
