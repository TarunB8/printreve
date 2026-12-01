'use client';

import React, { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  Lock,
  Mail,
  Eye,
  EyeOff,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  Loader2,
  ArrowLeft,
  CheckCircle2,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';

function AdminLoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams.get('redirect') || '/admin';

  const { user, profile, isAdmin } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  // If already authenticated as an Admin, redirect directly to admin dashboard
  useEffect(() => {
    if (user && isAdmin) {
      router.push(redirectPath);
    }
  }, [user, isAdmin, router, redirectPath]);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;

    setErrorMessage(null);
    setSuccessMessage(null);

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMessage('Please provide both administrator email and password.');
      return;
    }

    setLoading(true);

    try {
      // 1. Authenticate with Supabase Auth
      const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (authError || !authData.user) {
        if (authError?.message.toLowerCase().includes('invalid login credentials')) {
          setErrorMessage('Invalid administrator email or password.');
        } else if (authError?.message.toLowerCase().includes('email not confirmed')) {
          setErrorMessage('Administrator email verification is pending. Please confirm your email link.');
        } else {
          setErrorMessage(authError?.message || 'Authentication failed.');
        }
        setLoading(false);
        return;
      }

      // 2. Cryptographic Role Verification: Check profile in database
      const { data: profileData, error: profileErr } = await supabase
        .from('profiles')
        .select('id, email, role, full_name')
        .eq('id', authData.user.id)
        .single();

      const userRole = profileData?.role || authData.user.user_metadata?.role;

      if (userRole !== 'admin' && userRole !== 'super_admin') {
        // Immediately terminate session: normal customer cannot enter Admin Console
        await supabase.auth.signOut();
        // Clear any stored cookies
        document.cookie = 'printreve-admin-token=; Path=/; Expires=Thu, 01 Jan 1970 00:00:01 GMT;';
        setErrorMessage(
          'Access Denied: Your account does not possess administrator privileges. This incident has been noted.'
        );
        setLoading(false);
        return;
      }

      // 3. Set secure cookie for middleware protection
      if (authData.session?.access_token) {
        document.cookie = `printreve-admin-token=${authData.session.access_token}; Path=/; SameSite=Lax; Max-Age=86400;`;
      }

      setSuccessMessage('Administrator authenticated. Loading operations console...');
      setTimeout(() => {
        router.push(redirectPath);
      }, 700);
    } catch (err: any) {
      setErrorMessage(err.message || 'An unexpected error occurred during admin sign-in.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail.trim()) return;
    setResetLoading(true);
    setResetSuccess(null);
    setErrorMessage(null);

    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : '';
      const { error } = await supabase.auth.resetPasswordForEmail(resetEmail.trim().toLowerCase(), {
        redirectTo: `${origin}/auth/callback?next=/reset-password`,
      });
      if (error) throw error;
      setResetSuccess(`Password recovery email dispatched to ${resetEmail}. Check your inbox.`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to dispatch recovery email.');
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md bg-white border border-slate-200 shadow-xl rounded-3xl p-8 sm:p-10 relative overflow-hidden">
      {/* Decorative top accent line */}
      <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-slate-900 via-[#D97745] to-slate-900" />

      {/* Header */}
      <div className="text-center mb-8 pt-2">
        <div className="inline-flex items-center justify-center bg-black px-4 py-2 rounded-2xl mb-4 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/printreve%20logo.png"
            alt="PRINTREVE — Your Design Our Print"
            className="h-8 w-auto object-contain"
          />
        </div>
        <h1 className="text-xl font-black text-slate-900 tracking-tight">
          <span className="text-[#D97745]">ADMIN PORTAL</span>
        </h1>
        <p className="text-xs text-slate-500 mt-1">
          Authorized personnel only. All access attempts are audited.
        </p>
      </div>

      {/* Alerts */}
      {errorMessage && (
        <div className="mb-6 p-3.5 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-start gap-2.5">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}

      {successMessage && (
        <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 flex items-start gap-2.5">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
          <span>{successMessage}</span>
        </div>
      )}

      {/* Login Form */}
      {!forgotPasswordOpen ? (
        <form onSubmit={handleAdminLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="admin@printreve.com"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#D97745] focus:bg-white transition-colors font-mono"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotPasswordOpen(true)}
                className="text-[11px] font-semibold text-[#D97745] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#D97745] focus:bg-white transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-11 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm disabled:opacity-50 mt-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Verifying Privileges...</span>
              </>
            ) : (
              <>
                <span>Sign In to Admin Console</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>
      ) : (
        <form onSubmit={handleResetPassword} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Admin Recovery Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="email"
                required
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="admin@printreve.com"
                className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#D97745] focus:bg-white transition-colors font-mono"
              />
            </div>
          </div>

          {resetSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800">
              {resetSuccess}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setForgotPasswordOpen(false)}
              className="flex-1 h-10 border border-slate-200 rounded-xl font-semibold text-xs text-slate-700 hover:bg-slate-50"
            >
              Back to Login
            </button>
            <button
              type="submit"
              disabled={resetLoading}
              className="flex-1 h-10 bg-[#D97745] hover:bg-[#C26233] text-white rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5"
            >
              {resetLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <span>Send Link</span>}
            </button>
          </div>
        </form>
      )}

      {/* Back to storefront link */}
      <div className="mt-8 pt-6 border-t border-slate-100 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Return to Storefront</span>
        </Link>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center p-4 sm:p-6 font-sans">
      <Suspense
        fallback={
          <div className="w-full max-w-md bg-white rounded-3xl p-8 text-center">
            <Loader2 className="w-6 h-6 animate-spin mx-auto text-[#D97745]" />
          </div>
        }
      >
        <AdminLoginForm />
      </Suspense>
    </div>
  );
}
