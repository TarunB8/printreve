'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import {
  X,
  Mail,
  Lock,
  User as UserIcon,
  Phone,
  ShieldCheck,
  Package,
  LogOut,
  Check,
  AlertCircle,
  Clock,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { supabase } from '@/lib/supabase';
import Link from 'next/link';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'signin' | 'signup' | 'account' | 'admin';
}

export default function AuthModal({ isOpen, onClose, initialTab = 'signin' }: AuthModalProps) {
  const { user, profile, isAdmin, signIn, signUp, signOut, resetPassword } = useAuth();
  const [tab, setTab] = useState<'signin' | 'signup' | 'account' | 'admin' | 'forgot'>(
    user ? 'account' : initialTab
  );

  // Form states
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Real Customer Orders from Supabase
  const [customerOrders, setCustomerOrders] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  useEffect(() => {
    if (user) {
      setTab('account');
      loadCustomerOrders();
    } else if (tab === 'account') {
      setTab('signin');
    }
  }, [user]);

  useEffect(() => {
    setErrorMessage(null);
    setSuccessMessage(null);
  }, [tab]);

  const loadCustomerOrders = async () => {
    if (!user && !profile) return;
    setLoadingOrders(true);
    try {
      const userEmail = user?.email || profile?.email;
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .or(`customer_email.eq.${userEmail},customer_id.eq.${user?.id}`)
        .order('created_at', { ascending: false });

      if (data && !error) {
        setCustomerOrders(data);
      }
    } catch (err) {
      console.warn('Orders load note:', err);
    } finally {
      setLoadingOrders(false);
    }
  };

  if (!isOpen) return null;

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    const res = await signIn(email, password);
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Invalid email or password.');
    } else {
      setSuccessMessage('Logged in successfully!');
      setTimeout(() => {
        setTab('account');
      }, 500);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    const res = await signUp(email, password, { fullName, phone });
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Registration failed.');
    } else {
      setSuccessMessage('Account created successfully! Welcome to Printreve.');
      setTimeout(() => {
        setTab('account');
      }, 800);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    const res = await resetPassword(email);
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Failed to send reset email.');
    } else {
      setSuccessMessage('Password reset link sent to your email.');
    }
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMessage(null);
    const res = await signIn(email, password);
    setLoading(false);
    if (!res.success) {
      setErrorMessage(res.error || 'Admin authentication failed.');
    } else {
      setSuccessMessage('Admin credentials verified. Redirecting...');
      setTimeout(() => {
        onClose();
        window.location.href = '/admin';
      }, 700);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-[rgba(23,23,23,0.08)] relative max-h-[90vh] overflow-y-auto">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-6 right-6 p-1.5 rounded-full hover:bg-black/5 text-[rgba(23,23,23,0.5)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Modal Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#D97745]/10 text-[#D97745] text-[11px] font-semibold uppercase tracking-wider mb-2">
            <ShieldCheck className="w-3.5 h-3.5" />
            Supabase Secure Authentication
          </div>
          <h3 className="font-heading text-2xl font-bold text-[#171717]">
            {user ? 'My Printreve Account' : tab === 'admin' ? 'Admin Secure Portal' : 'Customer Account'}
          </h3>
          <p className="text-[13px] text-[rgba(23,23,23,0.6)] mt-0.5">
            {user
              ? 'View and track your custom orders and digital print proofs.'
              : 'Sign in to access saved designs, live orders, and express checkout.'}
          </p>
        </div>

        {/* Tab Switcher (if not logged in) */}
        {!user && (
          <div className="flex items-center gap-1 p-1 bg-[#F7F5F0] rounded-xl mb-6 text-[12.5px] font-semibold">
            <button
              type="button"
              onClick={() => setTab('signin')}
              className={`flex-1 py-2 rounded-lg transition-all ${
                tab === 'signin' ? 'bg-white text-[#171717] shadow-sm' : 'text-[rgba(23,23,23,0.6)] hover:text-[#171717]'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setTab('signup')}
              className={`flex-1 py-2 rounded-lg transition-all ${
                tab === 'signup' ? 'bg-white text-[#171717] shadow-sm' : 'text-[rgba(23,23,23,0.6)] hover:text-[#171717]'
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => setTab('admin')}
              className={`flex-1 py-2 rounded-lg transition-all ${
                tab === 'admin' ? 'bg-[#171717] text-white shadow-sm' : 'text-[rgba(23,23,23,0.6)] hover:text-[#171717]'
              }`}
            >
              Admin
            </button>
          </div>
        )}

        {/* Alert Notifications */}
        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[12.5px] flex items-center gap-2 mb-4">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[12.5px] flex items-center gap-2 mb-4">
            <Check className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{successMessage}</span>
          </div>
        )}

        {/* ================= TAB 1: SIGN IN ================= */}
        {tab === 'signin' && !user && (
          <form onSubmit={handleSignIn} className="space-y-4 text-[13px]">
            <div>
              <label className="font-semibold text-[#171717] block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="font-semibold text-[#171717]">Password</label>
                <button
                  type="button"
                  onClick={() => setTab('forgot')}
                  className="text-[11.5px] text-[#D97745] hover:underline"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <Lock className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[13.5px] font-semibold transition-all shadow-sm disabled:opacity-50 mt-2"
            >
              {loading ? 'Signing In...' : 'Sign In to Account'}
            </button>
          </form>
        )}

        {/* ================= TAB 2: REGISTER ================= */}
        {tab === 'signup' && !user && (
          <form onSubmit={handleSignUp} className="space-y-4 text-[13px]">
            <div>
              <label className="font-semibold text-[#171717] block mb-1">Full Name</label>
              <div className="relative">
                <UserIcon className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  required
                  placeholder="e.g. Ishaan Mehra"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#171717] block mb-1">Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#171717] block mb-1">WhatsApp Phone Number</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#171717] block mb-1">Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  minLength={6}
                  placeholder="Minimum 6 characters"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-[13.5px] font-semibold transition-all shadow-sm disabled:opacity-50 mt-2"
            >
              {loading ? 'Creating Account...' : 'Create Customer Account'}
            </button>
          </form>
        )}

        {/* ================= TAB: FORGOT PASSWORD ================= */}
        {tab === 'forgot' && !user && (
          <form onSubmit={handleForgotPassword} className="space-y-4 text-[13px]">
            <div>
              <label className="font-semibold text-[#171717] block mb-1">Registered Email Address</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="name@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[13.5px] font-semibold transition-all shadow-sm disabled:opacity-50"
            >
              {loading ? 'Sending Link...' : 'Send Password Reset Link'}
            </button>

            <button
              type="button"
              onClick={() => setTab('signin')}
              className="w-full text-center text-[12px] text-[rgba(23,23,23,0.6)] hover:text-[#171717]"
            >
              Back to Sign In
            </button>
          </form>
        )}

        {/* ================= TAB: ADMIN PORTAL LOGIN ================= */}
        {tab === 'admin' && !user && (
          <form onSubmit={handleAdminSignIn} className="space-y-4 text-[13px]">
            <div className="p-3 rounded-xl bg-[#171717] text-white text-[11.5px] mb-2">
              <strong className="block text-[#D97745] mb-0.5">Admin Security Verification</strong>
              Authorized administrators authenticate with Supabase database credentials. Public registrations cannot access this role.
            </div>

            <div>
              <label className="font-semibold text-[#171717] block mb-1">Admin Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="email"
                  required
                  placeholder="admin@printreve.in"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-[#171717] block mb-1">Master Password</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[rgba(23,23,23,0.4)] absolute left-3.5 top-3.5" />
                <input
                  type="password"
                  required
                  placeholder="Admin account password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full h-11 pl-10 pr-4 rounded-xl border border-[rgba(23,23,23,0.12)] text-[13px] focus:outline-none focus:border-[#D97745]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full h-11 rounded-xl bg-[#171717] hover:bg-[#D97745] text-white text-[13.5px] font-semibold transition-all shadow-sm disabled:opacity-50 mt-2"
            >
              {loading ? 'Authenticating Admin...' : 'Authenticate & Enter Console'}
            </button>
          </form>
        )}

        {/* ================= TAB 3: ACCOUNT & REAL ORDER HISTORY ================= */}
        {user && (
          <div className="space-y-6 text-[13px]">
            {/* User Profile Card */}
            <div className="p-4 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] flex items-center justify-between">
              <div>
                <div className="font-heading text-[16px] font-bold text-[#171717]">
                  {profile?.full_name || user.email?.split('@')[0]}
                </div>
                <div className="text-[12px] text-[rgba(23,23,23,0.6)]">{user.email}</div>
                {profile?.phone && (
                  <div className="text-[11.5px] text-[rgba(23,23,23,0.5)] mt-0.5">
                    WhatsApp: {profile.phone}
                  </div>
                )}
                {isAdmin && (
                  <span className="inline-block mt-1 px-2 py-0.5 rounded bg-[#171717] text-white text-[10px] font-semibold uppercase">
                    Administrator
                  </span>
                )}
              </div>

              <div className="flex flex-col gap-2 items-end">
                {isAdmin && (
                  <Link
                    href="/admin"
                    onClick={onClose}
                    className="h-8 px-3 rounded-lg bg-[#D97745] hover:bg-[#C26233] text-white text-[11.5px] font-semibold flex items-center gap-1 shadow-sm"
                  >
                    <span>Admin Console</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                )}
                <button
                  onClick={signOut}
                  className="h-8 px-3 rounded-lg border border-[rgba(23,23,23,0.12)] bg-white hover:bg-rose-50 hover:text-rose-600 text-[11.5px] font-semibold transition-colors flex items-center gap-1"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            </div>

            {/* Real Orders History */}
            <div>
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-heading text-[15px] font-bold text-[#171717] flex items-center gap-1.5">
                  <Package className="w-4 h-4 text-[#D97745]" />
                  <span>My Custom Orders &amp; Print Proofs</span>
                </h4>
                <button
                  onClick={loadCustomerOrders}
                  className="text-[11px] text-[#D97745] hover:underline"
                >
                  Refresh
                </button>
              </div>

              {loadingOrders ? (
                <div className="p-8 text-center text-[12px] text-[rgba(23,23,23,0.5)]">
                  Loading your orders from Supabase...
                </div>
              ) : customerOrders.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] text-center space-y-2">
                  <Package className="w-8 h-8 text-[rgba(23,23,23,0.3)] mx-auto" />
                  <div className="font-semibold text-[#171717]">No Orders Placed Yet</div>
                  <p className="text-[12px] text-[rgba(23,23,23,0.6)] max-w-xs mx-auto">
                    Design your first garment in our 3D customizer or order blanks from the catalog.
                  </p>
                  <Link
                    href="/studio"
                    onClick={onClose}
                    className="inline-block mt-2 h-9 px-4 rounded-xl bg-[#D97745] text-white text-[12px] font-semibold"
                  >
                    Open 3D Studio
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {customerOrders.map((ord) => (
                    <div
                      key={ord.id}
                      className="p-4 rounded-xl border border-[rgba(23,23,23,0.08)] bg-white hover:border-[#D97745]/40 transition-colors space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono font-bold text-[#171717]">
                          #{ord.order_number}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded text-[10.5px] font-semibold uppercase ${
                            ord.order_status === 'approved_for_printing'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-800'
                          }`}
                        >
                          {ord.order_status?.replace(/_/g, ' ') || 'Order Placed'}
                        </span>
                      </div>

                      <div className="text-[12px] text-[rgba(23,23,23,0.7)]">
                        {ord.items?.length || 1} item(s) &bull; Total: <strong className="text-[#171717]">{formatINR(ord.total_amount)}</strong>
                      </div>

                      <div className="pt-2 border-t border-[rgba(23,23,23,0.06)] flex items-center justify-between">
                        <span className="text-[11px] text-[rgba(23,23,23,0.5)]">
                          {new Date(ord.created_at).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                        <Link
                          href={`/preview/${ord.order_number}`}
                          target="_blank"
                          onClick={onClose}
                          className="text-[11.5px] font-semibold text-[#D97745] hover:underline flex items-center gap-1"
                        >
                          <span>Review WhatsApp Digital Proof</span>
                          <ExternalLink className="w-3 h-3" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
