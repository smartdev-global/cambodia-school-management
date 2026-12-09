'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Lock, Mail, ArrowRight, Eye, EyeOff, ShieldCheck, Globe, LayoutTemplate } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { isValidEmail } from '@/lib/validators';

const DEMO_ACCOUNTS = [
  { label: 'Super Admin', email: 'admin@cambodiaschool.edu.kh', pass: 'Admin@123' },
  { label: 'Website Manager', email: 'manager@cambodiaschool.edu.kh', pass: 'Manager@123' },
  { label: 'Content Author', email: 'author@cambodiaschool.edu.kh', pass: 'Author@123' },
  { label: 'Admission Officer', email: 'admissions@cambodiaschool.edu.kh', pass: 'Admission@123' },
];

export default function AdminLoginPage() {
  const { user, loading, login } = useAuth();
  const { toast } = useToast();
  const router = useRouter();
  const [email, setEmail] = useState('admin@cambodiaschool.edu.kh');
  const [password, setPassword] = useState('Admin@123');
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
      toast.success('Welcome back to School Admin CMS');
      router.push('/admin/website');
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-100 grid grid-cols-1 lg:grid-cols-12">
      <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-[#0a2558] via-[#154296] to-[#1d6ef5] text-white p-12 flex-col justify-between">
        <div className="flex items-center gap-3">
          <img
            src="/images/school-logo.jpg"
            alt="SmartEdu School"
            className="w-12 h-12 rounded-xl object-cover border-2 border-[#facc15]/80 shadow"
          />
          <div>
            <div className="font-bold text-base">SmartEdu International School</div>
            <div className="text-xs text-[#facc15]">Integrated CMS &amp; Management</div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-3xl font-extrabold leading-tight">
            Manage your dynamic school website & operations in one place.
          </h2>
          <div className="space-y-4 text-sm text-slate-200">
            {[
              { icon: Globe, color: 'text-[#facc15]', text: 'Bilingual Khmer & English publishing with instant cache revalidation' },
              { icon: LayoutTemplate, color: 'text-sky-300', text: '14 CMS modules including Menu Builder, Pages, Homepage & Media' },
              { icon: ShieldCheck, color: 'text-[#facc15]', text: 'Granular Role & Permission Access Control (RBAC)' },
            ].map((feat, idx) => {
              const FeatIcon = feat.icon;
              return (
                <motion.div
                  key={feat.text}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ duration: 0.4, delay: 0.12 * idx, ease: [0.22, 1, 0.36, 1] }}
                  className="flex items-center gap-3"
                >
                  <FeatIcon className={`w-5 h-5 ${feat.color} shrink-0`} />
                  <span>{feat.text}</span>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="text-xs text-slate-300/70">
          © 2026 Cambodian Private School Management Platform
        </div>
      </div>

      <div className="lg:col-span-7 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="bg-white rounded-3xl shadow-xl max-w-md w-full p-8 border border-slate-200/80"
        >
          <div className="mb-6">
            <h1 className="text-2xl font-extrabold text-[#1e1348]">Sign in to Admin CMS</h1>
            <p className="text-xs text-slate-500 mt-1">Enter your staff credentials or choose a demo role below</p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email Address <span className="text-rose-500">*</span>
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition ${
                    emailInvalid ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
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
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 transition ${
                    passwordInvalid ? 'border-rose-500 bg-rose-50/40 focus:ring-rose-200' : 'border-slate-300 focus:ring-[#1d6ef5]'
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
              {submitting ? 'Signing in...' : 'Sign In to Dashboard'}
              <ArrowRight className="w-4 h-4" />
            </motion.button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200">
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2.5">
              Quick Demo Role Switcher
            </p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => {
                    setEmail(acc.email);
                    setPassword(acc.pass);
                  }}
                  className={`text-left px-3 py-2 rounded-xl border text-xs transition ${
                    email === acc.email
                      ? 'border-[#6d4aff] bg-[#6d4aff]/8 ring-1 ring-[#6d4aff]/30'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="font-bold text-[#1e1348]">{acc.label}</div>
                  <div className="text-[10px] text-slate-500 truncate">{acc.email}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-6 text-center">
            <Link href="/" className="text-xs font-semibold text-[#6d4aff] hover:underline">
              ← Back to Public School Website
            </Link>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
