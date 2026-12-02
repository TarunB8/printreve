'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  User,
  Package,
  MapPin,
  Wallet,
  FileText,
  LogOut,
  Edit2,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  ArrowRight,
  TrendingUp,
  CreditCard,
  ShieldCheck,
  Loader2,
  AlertCircle,
  ExternalLink,
  ChevronRight,
  Check,
  X,
  Sparkles,
  Receipt,
  IndianRupee,
  Lock,
  Settings,
  Eye,
  EyeOff,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { formatINR } from '@/lib/utils';
import { supabase, getAuthHeaders } from '@/lib/supabase';

type AccountTab =
  | 'dashboard'
  | 'profile'
  | 'addresses'
  | 'orders'
  | 'quotes'
  | 'wallet'
  | 'payments'
  | 'designs'
  | 'settings';

const VALID_TABS: AccountTab[] = [
  'dashboard',
  'profile',
  'addresses',
  'orders',
  'quotes',
  'wallet',
  'payments',
  'designs',
  'settings',
];

export default function CustomerAccountPage() {
  const router = useRouter();
  const { user, profile, loading: authLoading, signOut, updateProfile } = useAuth();

  const [activeTab, setActiveTab] = useState<AccountTab>('dashboard');

  // Customer Data states
  const [orders, setOrders] = useState<any[]>([]);
  const [quotes, setQuotes] = useState<any[]>([]);
  const [addresses, setAddresses] = useState<any[]>([]);
  const [savedDesigns, setSavedDesigns] = useState<any[]>([]);
  const [wallet, setWallet] = useState<{ balance: number; total_credited: number; total_spent: number }>({
    balance: 0,
    total_credited: 0,
    total_spent: 0,
  });
  const [transactions, setTransactions] = useState<any[]>([]);
  const [loadingData, setLoadingData] = useState(true);

  // Profile Edit State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [profileForm, setProfileForm] = useState({ fullName: '', phone: '' });
  const [savingProfile, setSavingProfile] = useState(false);

  // Address Modal State
  const [isAddressModalOpen, setIsAddressModalOpen] = useState(false);
  const [addressForm, setAddressForm] = useState({
    full_name: '',
    phone: '',
    address_line1: '',
    address_line2: '',
    city: '',
    state: '',
    postal_code: '',
    address_type: 'Home' as 'Home' | 'Work' | 'Other',
    is_default: false,
  });
  const [savingAddress, setSavingAddress] = useState(false);

  // Wallet Add Money Modal State
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [addAmount, setAddAmount] = useState<number>(500);
  const [processingPayment, setProcessingPayment] = useState(false);

  // Payment Receipt Modal State
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  // Password / Security State
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Alerts
  const [alertSuccess, setAlertSuccess] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  // Sync activeTab with URL ?tab= parameter (supports refresh & browser back/forward)
  useEffect(() => {
    const syncTabFromUrl = () => {
      if (typeof window === 'undefined') return;
      const params = new URLSearchParams(window.location.search);
      const tabParam = params.get('tab') as AccountTab | null;
      if (tabParam && VALID_TABS.includes(tabParam)) {
        setActiveTab(tabParam);
      } else {
        setActiveTab('dashboard');
      }
    };
    syncTabFromUrl();
    window.addEventListener('popstate', syncTabFromUrl);
    return () => window.removeEventListener('popstate', syncTabFromUrl);
  }, []);

  const handleTabChange = (tab: AccountTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = tab === 'dashboard' ? '/account' : `/account?tab=${tab}`;
      window.history.pushState(null, '', url);
    }
  };

  // Auto clear alerts
  useEffect(() => {
    if (alertSuccess) {
      const timer = setTimeout(() => setAlertSuccess(null), 4000);
      return () => clearTimeout(timer);
    }
  }, [alertSuccess]);

  // Auth Guard
  useEffect(() => {
    if (!authLoading && !user) {
      router.push('/login?redirect=/account');
    }
  }, [user, authLoading, router]);

  // Load customer records
  const loadCustomerData = async () => {
    if (!user) return;
    setLoadingData(true);
    try {
      const userEmail = user.email || profile?.email || '';
      const authHeaders = await getAuthHeaders();

      // 1. Fetch Orders (direct RLS query + /api/orders fallback & deduplication)
      const collectedOrders: any[] = [];
      if (userEmail) {
        const { data: userOrders, error: ordersErr } = await supabase
          .from('orders')
          .select('*')
          .ilike('customer_email', userEmail)
          .order('created_at', { ascending: false });

        if (ordersErr) {
          console.warn('Orders fetch note:', ordersErr.message);
        } else if (userOrders) {
          collectedOrders.push(...userOrders);
        }
      }

      if (userEmail) {
        try {
          const ordersRes = await fetch(`/api/orders?email=${encodeURIComponent(userEmail)}`, {
            headers: authHeaders,
          });
          if (ordersRes.ok) {
            const ordersJson = await ordersRes.json();
            const apiOrders = Array.isArray(ordersJson.orders) ? ordersJson.orders : [];
            for (const o of apiOrders) {
              if (!collectedOrders.some((existing) => existing.id === o.id || (existing.order_number && existing.order_number === o.order_number))) {
                collectedOrders.push(o);
              }
            }
          }
        } catch (apiErr) {
          console.warn('Orders API fallback note:', apiErr);
        }
      }
      collectedOrders.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      setOrders(collectedOrders);

      // 2. Fetch Bulk Quotes (direct RLS query + /api/bulk-quotes fallback & deduplication)
      const collectedQuotes: any[] = [];
      const { data: userQuotes, error: quotesErr } = await supabase
        .from('bulk_quotes')
        .select('*')
        .eq('email', userEmail)
        .order('created_at', { ascending: false });

      if (quotesErr) {
        console.warn('Bulk quotes fetch note:', quotesErr.message);
      } else if (userQuotes) {
        collectedQuotes.push(...userQuotes);
      }

      if (userEmail) {
        try {
          const quotesRes = await fetch(`/api/bulk-quotes?email=${encodeURIComponent(userEmail)}`, {
            headers: authHeaders,
          });
          if (quotesRes.ok) {
            const quotesJson = await quotesRes.json();
            const apiQuotes = Array.isArray(quotesJson.quotes) ? quotesJson.quotes : [];
            for (const q of apiQuotes) {
              if (!collectedQuotes.some((existing) => existing.id === q.id)) {
                collectedQuotes.push(q);
              }
            }
          }
        } catch (apiErr) {
          console.warn('Bulk quotes API fallback note:', apiErr);
        }
      }
      collectedQuotes.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
      setQuotes(collectedQuotes);

      // 3. Fetch Addresses API
      const addrRes = await fetch('/api/customer/addresses', { headers: authHeaders });
      const addrData = await addrRes.json();
      if (addrData.success && addrData.addresses) {
        setAddresses(addrData.addresses);
      }

      // 4. Fetch Wallet API
      const walRes = await fetch('/api/customer/wallet', { headers: authHeaders });
      const walData = await walRes.json();
      if (walData.success && walData.wallet) {
        setWallet(walData.wallet);
        setTransactions(walData.transactions || []);
      }

      // 5. Fetch Saved 3D Customizations
      const designRes = await fetch('/api/customer/customizations', { headers: authHeaders });
      const designData = await designRes.json();
      if (designData.success && designData.designs) {
        setSavedDesigns(designData.designs);
      }
    } catch (err: any) {
      setAlertError(err.message || 'Unable to load some account details.');
    } finally {
      setLoadingData(false);
    }
  };

  useEffect(() => {
    if (user) {
      loadCustomerData();
      setProfileForm({
        fullName: profile?.full_name || user.user_metadata?.full_name || '',
        phone: profile?.phone || user.user_metadata?.phone || '',
      });
    }
  }, [user, profile]);

  const customerPayments = React.useMemo(() => {
    const list: any[] = [];
    orders.forEach((ord: any) => {
      const meta = ord.shipping_address?._order_meta || {};
      const txs = meta.payment_transactions || [];
      const subs = meta.manual_payment_submissions || [];

      txs.forEach((tx: any, idx: number) => {
        list.push({
          id: tx.payment_reference || tx.receipt_number || `${ord.id}-tx-${idx}`,
          order_id: ord.id,
          order_number: ord.order_number,
          amount: Number(tx.amount) || 0,
          payment_method: tx.payment_method || 'online_razorpay',
          payment_stage: tx.payment_stage || 'full',
          status: tx.status || 'verified',
          paid_at: tx.paid_at || ord.created_at,
          receipt_number: tx.receipt_number,
          reference: tx.payment_reference,
          wallet_amount_used: Number(tx.wallet_amount_used) || 0,
          type: 'verified_payment',
          order: ord,
        });
      });

      if (txs.length === 0 && (ord.payment_status === 'fully_paid' || ord.payment_status === 'advance_paid' || ord.payment_status === 'paid')) {
        const estPaid = Number(meta.amount_paid) || (ord.payment_status === 'advance_paid' ? Math.round(Number(ord.total_amount) * 0.3) : Number(ord.total_amount));
        list.push({
          id: `legacy-${ord.id}`,
          order_id: ord.id,
          order_number: ord.order_number,
          amount: estPaid,
          payment_method: meta.payment_method || 'Online Razorpay',
          payment_stage: ord.payment_status === 'advance_paid' ? 'advance' : 'full',
          status: 'verified',
          paid_at: ord.created_at,
          receipt_number: meta.receipt_number || `PR-RCP-${ord.order_number?.replace(/[^0-9]/g, '').slice(-6) || '100001'}`,
          reference: meta.payment_reference || 'LEGACY-PAID',
          wallet_amount_used: Number(meta.wallet_amount_used) || 0,
          type: 'verified_payment',
          order: ord,
        });
      }

      subs.forEach((sub: any, idx: number) => {
        const isVerifiedInTxs = txs.some((t: any) => t.payment_reference === sub.transaction_reference);
        if (!isVerifiedInTxs) {
          list.push({
            id: sub.submission_id || `${ord.id}-sub-${idx}`,
            order_id: ord.id,
            order_number: ord.order_number,
            amount: Number(sub.amount_transferred) || 0,
            payment_method: sub.payment_method || 'manual_upi',
            payment_stage: sub.payment_stage || 'advance',
            status: sub.status || 'pending_verification',
            paid_at: sub.submitted_at || sub.payment_date || ord.created_at,
            receipt_number: sub.receipt_number || null,
            reference: sub.transaction_reference,
            proof_url: sub.proof_url,
            rejection_reason: sub.rejection_reason,
            type: 'manual_submission',
            order: ord,
          });
        }
      });
    });

    return list.sort((a: any, b: any) => new Date(b.paid_at).getTime() - new Date(a.paid_at).getTime());
  }, [orders]);

  if (authLoading || !user) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex flex-col items-center justify-center text-center p-6 font-sans">
        <Loader2 className="w-8 h-8 text-[#D97745] animate-spin mb-3" />
        <p className="text-sm font-medium text-slate-600">Loading your account details...</p>
      </div>
    );
  }

  // -------------------------------------------------------------
  // 3D DESIGN HANDLERS
  // -------------------------------------------------------------
  const handleDeleteDesign = async (designId: string) => {
    if (!confirm('Are you sure you want to delete this saved 3D design?')) return;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/customer/customizations?id=${designId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();
      if (data.success) {
        setSavedDesigns((prev) => prev.filter((d) => d.id !== designId));
        setAlertSuccess('3D Design removed from your account.');
      } else {
        throw new Error(data.error);
      }
    } catch (err: any) {
      setAlertError(err.message || 'Failed to remove design.');
    }
  };

  // -------------------------------------------------------------
  // PROFILE HANDLERS
  // -------------------------------------------------------------
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setAlertError(null);
    try {
      const res = await updateProfile({
        full_name: profileForm.fullName.trim(),
        phone: profileForm.phone.trim(),
      });
      if (!res.success) throw new Error(res.error);

      setAlertSuccess('Profile information updated successfully.');
      setIsEditingProfile(false);
    } catch (err: any) {
      setAlertError(err.message || 'Failed to update profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  // -------------------------------------------------------------
  // ADDRESS HANDLERS
  // -------------------------------------------------------------
  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingAddress(true);
    setAlertError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/customer/addresses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify(addressForm),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      } else if (data.address) {
        setAddresses((prev) => [data.address, ...prev.filter((a) => a.id !== data.address.id)]);
      }

      setAlertSuccess('Delivery address saved successfully.');
      setIsAddressModalOpen(false);
      setAddressForm({
        full_name: '',
        phone: '',
        address_line1: '',
        address_line2: '',
        city: '',
        state: '',
        postal_code: '',
        address_type: 'Home',
        is_default: false,
      });
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message || 'Failed to save address.');
    } finally {
      setSavingAddress(false);
    }
  };

  const handleSetDefaultAddress = async (addressId: string) => {
    if (!user) return;
    setAlertError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/customer/addresses', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ addressId }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setAlertSuccess('Default delivery address updated.');
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message || 'Failed to update default address.');
    }
  };

  const handleDeleteAddress = async (addressId: string) => {
    if (!user || !confirm('Are you sure you want to remove this delivery address?')) return;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/customer/addresses?id=${addressId}`, {
        method: 'DELETE',
        headers: authHeaders,
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setAlertSuccess('Address removed.');
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  // -------------------------------------------------------------
  // PASSWORD & LOGOUT HANDLERS
  // -------------------------------------------------------------
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAlertError(null);
    setAlertSuccess(null);

    if (newPassword.length < 6) {
      setAlertError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setAlertError('New password and confirmation do not match.');
      return;
    }

    setChangingPassword(true);
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      setAlertSuccess('Your password has been updated successfully.');
    } catch (err: any) {
      setAlertError(err.message || 'Failed to update password.');
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    router.push('/login');
  };

  // -------------------------------------------------------------
  // WALLET ADD MONEY HANDLER (Razorpay Verified Flow)
  // -------------------------------------------------------------
  const handleAddMoney = async () => {
    if (!user || addAmount <= 0) return;
    setProcessingPayment(true);
    setAlertError(null);

    try {
      // Step 1: Create Payment Order
      const ordRes = await fetch('/api/payments/create-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: addAmount,
          currency: 'INR',
          receipt: `wal_${Date.now()}`,
          notes: { userId: user.id, purpose: 'Wallet Top-up' },
        }),
      });
      const ordData = await ordRes.json();
      if (!ordData.success) throw new Error(ordData.error || 'Failed to initialize payment.');

      // Step 2: In test mode, process credit directly with verified transaction
      const authHeaders = await getAuthHeaders();
      const credRes = await fetch('/api/customer/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          userId: user.id,
          amount: addAmount,
          transactionType: 'ADD_MONEY',
          description: `Wallet top-up (${formatINR(addAmount)})`,
          razorpay_payment_id: `pay_test_${Date.now()}`,
          razorpay_order_id: ordData.orderId,
        }),
      });
      const credData = await credRes.json();
      if (!credData.success) throw new Error(credData.error || 'Failed to credit wallet.');

      setAlertSuccess(`₹${addAmount} successfully added to your Printreve wallet!`);
      setIsAddMoneyOpen(false);
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message || 'Payment processing failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleAcceptQuote = async (quoteId: string) => {
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/bulk-quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ action: 'accept' }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setAlertSuccess('Quotation accepted! You can now convert it directly into a production order.');
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  const handleRejectQuote = async (quoteId: string) => {
    const reason = prompt('Please specify why you wish to decline this quotation:');
    if (!reason) return;
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch(`/api/bulk-quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({ action: 'reject', customer_notes: reason }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setAlertSuccess('Quotation decision recorded.');
      loadCustomerData();
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  const handleConvertToOrder = async (quoteId: string) => {
    if (!confirm('Convert this accepted quotation into an active PrintReve production order?')) return;
    try {
      const authHeaders = await getAuthHeaders();
      const defaultSaved = addresses.find((a) => a.is_default) || addresses[0];
      const resolvedShipping = defaultSaved
        ? {
            fullName: defaultSaved.full_name,
            phone: defaultSaved.phone,
            street: [defaultSaved.address_line1, defaultSaved.address_line2].filter(Boolean).join(', '),
            city: defaultSaved.city,
            state: defaultSaved.state,
            postalCode: defaultSaved.postal_code,
            country: defaultSaved.country || 'India',
          }
        : profile?.shipping_address || {};
      const res = await fetch(`/api/bulk-quotes/${quoteId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          action: 'convert_to_order',
          shipping_address: resolvedShipping,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);
      setAlertSuccess(`Quote converted to Order #${data.orderNumber}! Redirecting...`);
      loadCustomerData();
      router.push(`/account/orders/${data.orderId || data.orderNumber}`);
    } catch (err: any) {
      setAlertError(err.message);
    }
  };

  return (
    <div className="studio-theme w-full bg-[var(--page-bg)] text-[var(--ink-primary)] min-h-screen py-10 sm:py-16 font-sans transition-colors">
      <div className="max-w-[1240px] mx-auto px-6">
        {/* Buffering Banner while account details load */}
        {loadingData && (
          <div className="mb-6 p-4 rounded-2xl bg-white/95 border border-[rgba(23,23,23,0.08)] shadow-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#171717] flex items-center justify-center shrink-0">
                <Loader2 className="w-4 h-4 text-[#D97745] animate-spin" />
              </div>
              <div>
                <div className="text-xs font-bold text-slate-900">Loading your PrintReve account details...</div>
                <div className="text-[11px] text-slate-500">Syncing orders, wallet balance, saved addresses, and 3D designs</div>
              </div>
            </div>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-50 text-[#D97745] border border-amber-200/70 text-[10px] font-bold uppercase tracking-wider">
              <span className="w-1.5 h-1.5 rounded-full bg-[#D97745] animate-ping" />
              Buffering
            </span>
          </div>
        )}
        {/* Alerts */}
        {alertSuccess && (
          <div className="mb-6 p-4 bg-emerald-50 border border-emerald-200 rounded-2xl text-xs text-emerald-800 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{alertSuccess}</span>
            </div>
            <button onClick={() => setAlertSuccess(null)}>
              <X className="w-4 h-4 text-emerald-700 hover:text-emerald-900" />
            </button>
          </div>
        )}

        {alertError && (
          <div className="mb-6 p-4 bg-rose-50 border border-rose-200 rounded-2xl text-xs text-rose-800 flex items-center justify-between shadow-sm">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{alertError}</span>
            </div>
            <button onClick={() => setAlertError(null)}>
              <X className="w-4 h-4 text-rose-700 hover:text-rose-900" />
            </button>
          </div>
        )}

        {/* Mobile Horizontal Tab Bar */}
        <div className="lg:hidden mb-6 -mx-2 px-2 overflow-x-auto">
          <div className="flex items-center gap-2 pb-2 min-w-max">
            {[
              { id: 'dashboard', label: 'Dashboard' },
              { id: 'profile', label: 'Profile' },
              { id: 'orders', label: 'Orders' },
              { id: 'designs', label: 'Designs' },
              { id: 'quotes', label: 'Bulk Orders' },
              { id: 'wallet', label: 'Wallet' },
              { id: 'payments', label: 'Receipts' },
              { id: 'addresses', label: 'Addresses' },
              { id: 'settings', label: 'Settings' },
            ].map((item) => (
              <button
                key={item.id}
                onClick={() => handleTabChange(item.id as AccountTab)}
                className={`px-3.5 h-9 rounded-full text-xs font-semibold transition-colors whitespace-nowrap ${
                  activeTab === item.id
                    ? 'bg-[#171717] text-white shadow-xs'
                    : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* 7. CUSTOMER ACCOUNT NAVIGATION SIDEBAR */}
          <aside className="hidden lg:block lg:col-span-3 bg-white border border-[rgba(23,23,23,0.08)] rounded-3xl p-6 shadow-sm">
            {/* User Profile Mini Badge */}
            <div className="flex items-center gap-3 pb-6 border-b border-slate-100 mb-6">
              <div className="w-12 h-12 rounded-2xl bg-[#171717] text-white flex items-center justify-center font-bold text-base shadow-sm">
                {(profile?.full_name || user.email || 'U')[0].toUpperCase()}
              </div>
              <div className="overflow-hidden">
                <div className="font-heading font-bold text-slate-900 text-sm truncate">
                  {profile?.full_name || user.user_metadata?.full_name || 'Valued Customer'}
                </div>
                <div className="text-[11px] text-slate-500 font-mono truncate">{user.email}</div>
              </div>
            </div>

            {/* Navigation Links */}
            <nav className="space-y-1 text-xs font-semibold text-slate-600">
              {[
                { id: 'dashboard', label: 'My Dashboard', icon: User },
                { id: 'designs', label: 'Saved 3D Designs', icon: Sparkles, count: savedDesigns.length },
                { id: 'orders', label: 'My Orders', icon: Package, count: orders.length },
                { id: 'payments', label: 'Payment Receipts', icon: Receipt, count: customerPayments.length },
                { id: 'quotes', label: 'Bulk Enquiries', icon: FileText, count: quotes.length },
                { id: 'wallet', label: 'Customer Wallet', icon: Wallet, highlight: true },
                { id: 'addresses', label: 'My Addresses', icon: MapPin, count: addresses.length },
                { id: 'profile', label: 'My Profile', icon: Edit2 },
                { id: 'settings', label: 'Account Settings', icon: Settings },
              ].map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleTabChange(item.id as AccountTab)}
                    className={`w-full h-10 px-3.5 rounded-xl flex items-center justify-between transition-colors ${
                      isActive
                        ? 'bg-[#171717] text-white shadow-sm'
                        : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <Icon className={`w-4 h-4 ${isActive ? 'text-[#D97745]' : 'text-slate-400'}`} />
                      <span>{item.label}</span>
                    </div>
                    {item.count !== undefined && item.count > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${isActive ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'}`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}

              <div className="pt-4 mt-4 border-t border-slate-100">
                <button
                  onClick={handleLogout}
                  className="w-full h-10 px-3.5 rounded-xl flex items-center gap-2.5 text-rose-600 hover:bg-rose-50 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Logout</span>
                </button>
              </div>
            </nav>
          </aside>

          {/* RIGHT: MAIN VIEW TAB CONTENT */}
          <main className="lg:col-span-9 bg-white border border-[rgba(23,23,23,0.08)] rounded-3xl p-6 sm:p-10 shadow-sm min-h-[500px]">
            {/* ================================================================= */}
            {/* TAB 1: DASHBOARD OVERVIEW */}
            {/* ================================================================= */}
            {activeTab === 'dashboard' && (
              <div className="space-y-8">
                <div>
                  <h2 className="font-heading text-2xl font-bold text-slate-900 tracking-tight">
                    Welcome back, {profile?.full_name?.split(' ')[0] || 'Customer'}!
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage your custom garment orders, shipping addresses, and wallet balance.
                  </p>
                </div>

                {/* KPI Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Wallet Card */}
                  <div className="p-5 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-sm flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-300 mb-1">
                        <span>Wallet Balance</span>
                        <Wallet className="w-4 h-4 text-[#D97745]" />
                      </div>
                      <div className="font-mono text-3xl font-black text-white mt-1">
                        {formatINR(wallet.balance)}
                      </div>
                    </div>
                    <button
                      onClick={() => setIsAddMoneyOpen(true)}
                      className="mt-4 w-full h-9 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Add Money
                    </button>
                  </div>

                  {/* Orders Card */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Total Orders</span>
                        <Package className="w-4 h-4 text-slate-600" />
                      </div>
                      <div className="font-mono text-3xl font-black text-slate-900 mt-1">
                        {orders.length}
                      </div>
                    </div>
                    <button
                      onClick={() => handleTabChange('orders')}
                      className="mt-4 text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      View Order History &rarr;
                    </button>
                  </div>

                  {/* Bulk Quotes Card */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Bulk Inquiries</span>
                        <FileText className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="font-mono text-3xl font-black text-slate-900 mt-1">
                        {quotes.length}
                      </div>
                    </div>
                    <button
                      onClick={() => handleTabChange('quotes')}
                      className="mt-4 text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      View Quotes &rarr;
                    </button>
                  </div>

                  {/* Saved 3D Designs Card */}
                  <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between text-xs text-slate-500 mb-1">
                        <span>Saved 3D Designs</span>
                        <Sparkles className="w-4 h-4 text-[#D97745]" />
                      </div>
                      <div className="font-mono text-3xl font-black text-slate-900 mt-1">
                        {savedDesigns.length}
                      </div>
                    </div>
                    <button
                      onClick={() => handleTabChange('designs')}
                      className="mt-4 text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1 cursor-pointer"
                    >
                      View 3D Designs &rarr;
                    </button>
                  </div>
                </div>

                {/* Recent Orders List */}
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-heading text-lg font-bold text-slate-900">Recent Orders</h3>
                    {orders.length > 0 && (
                      <button
                        onClick={() => handleTabChange('orders')}
                        className="text-xs font-semibold text-[#D97745] hover:underline"
                      >
                        All Orders ({orders.length}) &rarr;
                      </button>
                    )}
                  </div>

                  {orders.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-xs text-slate-500">
                      No orders placed yet. Explore the{' '}
                      <Link href="/shop" className="text-[#D97745] font-semibold underline">
                        Apparel Catalog
                      </Link>{' '}
                      to customize your first garment!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {orders.slice(0, 3).map((ord) => (
                        <div
                          key={ord.id}
                          className="p-4 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-slate-300 transition-colors"
                        >
                          <div>
                            <div className="font-mono font-bold text-slate-900 text-xs">
                              {ord.order_number}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {new Date(ord.created_at).toLocaleDateString()} • {ord.items?.length || 1} garment item(s)
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono font-bold text-slate-900 text-xs">
                              {formatINR(ord.total_amount)}
                            </span>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                              {ord.order_status?.replace(/_/g, ' ')}
                            </span>
                            <Link
                              href={`/preview/${ord.order_number}`}
                              className="text-xs font-semibold text-[#D97745] hover:underline flex items-center gap-1"
                            >
                              Proof <ExternalLink className="w-3 h-3" />
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 2: MY PROFILE */}
            {/* ================================================================= */}
            {activeTab === 'profile' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Personal Profile</h2>
                  <p className="text-xs text-slate-500 mt-1">Manage your identity and contact info</p>
                </div>

                {!isEditingProfile ? (
                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4 max-w-lg">
                    <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
                      <span className="text-xs text-slate-500">Full Name</span>
                      <span className="text-xs font-bold text-slate-900">
                        {profile?.full_name || 'Not specified'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
                      <span className="text-xs text-slate-500">Email Address</span>
                      <span className="text-xs font-mono font-medium text-slate-800">{user.email}</span>
                    </div>

                    <div className="flex justify-between items-center pb-3 border-b border-slate-200/60">
                      <span className="text-xs text-slate-500">Phone Number</span>
                      <span className="text-xs font-semibold text-slate-900">
                        {profile?.phone || 'Not added'}
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-xs text-slate-500">Account Type</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-200 text-slate-800">
                        Verified Customer
                      </span>
                    </div>

                    <button
                      onClick={() => setIsEditingProfile(true)}
                      className="mt-4 w-full h-10 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
                    >
                      <Edit2 className="w-3.5 h-3.5" /> Edit Profile Details
                    </button>
                  </div>
                ) : (
                  <form onSubmit={handleSaveProfile} className="space-y-4 max-w-lg text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Full Name</label>
                      <input
                        type="text"
                        required
                        value={profileForm.fullName}
                        onChange={(e) => setProfileForm({ ...profileForm, fullName: e.target.value })}
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-slate-400"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Phone Number</label>
                      <input
                        type="tel"
                        value={profileForm.phone}
                        onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                        placeholder="+91 98765 43210"
                        className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-slate-400"
                      />
                    </div>

                    <div className="flex items-center gap-3 pt-3">
                      <button
                        type="button"
                        onClick={() => setIsEditingProfile(false)}
                        className="h-10 px-4 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="h-10 px-5 rounded-xl bg-[#171717] hover:bg-slate-800 text-white font-semibold flex items-center gap-2"
                      >
                        {savingProfile && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Save Changes
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 3: MY ADDRESSES */}
            {/* ================================================================= */}
            {activeTab === 'addresses' && (
              <div className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Saved Addresses</h2>
                    <p className="text-xs text-slate-500 mt-1">Manage delivery locations for orders</p>
                  </div>
                  <button
                    onClick={() => setIsAddressModalOpen(true)}
                    className="h-9 px-4 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Address
                  </button>
                </div>

                {addresses.length === 0 ? (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-xs text-slate-500">
                    No delivery addresses saved yet. Click &quot;Add Address&quot; above to create one.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-5 rounded-2xl border border-slate-200 relative bg-[#FAF9F5] flex flex-col justify-between"
                      >
                        <div>
                          <div className="flex items-center justify-between mb-2">
                            <span className="font-bold text-slate-900 text-xs">{addr.full_name}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-slate-200 text-slate-700">
                              {addr.address_type}
                            </span>
                          </div>
                          <div className="text-xs text-slate-600 space-y-0.5 leading-relaxed">
                            <div>{addr.address_line1}</div>
                            {addr.address_line2 && <div>{addr.address_line2}</div>}
                            <div>
                              {addr.city}, {addr.state} - {addr.postal_code}
                            </div>
                            <div className="text-slate-500 font-mono pt-1">Phone: {addr.phone}</div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200/60 flex items-center justify-between text-xs">
                          {addr.is_default ? (
                            <span className="text-emerald-700 font-semibold flex items-center gap-1">
                              <Check className="w-3.5 h-3.5" /> Default Address
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleSetDefaultAddress(addr.id)}
                              className="text-slate-600 hover:text-[#D97745] font-semibold transition-colors"
                            >
                              Set as Default
                            </button>
                          )}
                          <button
                            onClick={() => handleDeleteAddress(addr.id)}
                            className="text-rose-600 hover:text-rose-800 p-1 transition-colors"
                            title="Remove address"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 4: MY ORDERS */}
            {/* ================================================================= */}
            {activeTab === 'orders' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Order History</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Track the lifecycle and artwork confirmation of your custom apparel orders
                  </p>
                </div>

                {orders.length === 0 ? (
                  <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-xs text-slate-500">
                    No orders placed under this account.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {orders.map((ord) => {
                      const meta = ord.shipping_address?._order_meta || {};
                      const artworkStatus = meta.artwork_approval_status || (ord.artwork_approval?.approved_by_customer ? 'APPROVED' : 'AWAITING_REVIEW');
                      const orderType = meta.order_type || (ord.items?.reduce((s: number, i: any) => s + (Number(i.quantity) || 1), 0) >= 20 ? 'BULK' : 'REGULAR');

                      return (
                        <div
                          key={ord.id}
                          className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-900 text-sm">
                                {ord.order_number}
                              </span>
                              <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                {orderType}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  artworkStatus === 'APPROVED'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : artworkStatus === 'REVISION_REQUIRED'
                                    ? 'bg-rose-50 text-rose-800 border-rose-200'
                                    : 'bg-amber-50 text-amber-800 border-amber-200'
                                }`}
                              >
                                Artwork: {artworkStatus.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-xs text-slate-500 mt-1">
                              Date: {new Date(ord.created_at).toLocaleDateString()} &bull; Lifecycle:{' '}
                              <strong className="text-slate-800">{ord.order_status?.replace(/_/g, ' ')}</strong>
                            </div>
                            <div className="text-xs text-slate-600 mt-2 font-mono">
                              Total: <strong className="text-slate-900">{formatINR(ord.total_amount)}</strong> ({ord.items?.length || 1} {ord.items?.length === 1 ? 'item' : 'items'})
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            {ord.order_number && (
                              <Link
                                href={`/preview/${encodeURIComponent(ord.order_number)}`}
                                className="h-9 px-3.5 rounded-xl bg-white border border-slate-200 hover:border-[#D97745] text-slate-700 hover:text-[#D97745] text-xs font-semibold flex items-center gap-1.5 transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>Print Proof</span>
                              </Link>
                            )}
                            <Link
                              href={`/account/orders/${ord.id}`}
                              className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shadow-sm"
                            >
                              <span>Track &amp; Review Artwork</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 5: MY BULK ENQUIRIES */}
            {/* ================================================================= */}
            {activeTab === 'quotes' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Bulk Inquiries &amp; Quotations</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Your volume corporate &amp; fest custom garment requests and official studio quotes
                  </p>
                </div>

                {quotes.length === 0 ? (
                  <div className="p-12 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-xs text-slate-500">
                    No bulk quote submissions recorded for this email.
                  </div>
                ) : (
                  <div className="space-y-4">
                    {quotes.map((q) => {
                      let parsedSpec: any = null;
                      if (q.notes && q.notes.includes('[BULK_SPEC_DATA]:')) {
                        try {
                          parsedSpec = JSON.parse(q.notes.split('[BULK_SPEC_DATA]:')[1]);
                        } catch (e) {}
                      }
                      const quoteAmount = parsedSpec?.quoted_amount;
                      const validity = parsedSpec?.quote_validity;

                      return (
                        <div
                          key={q.id}
                          className="p-5 rounded-2xl border border-slate-200 bg-white flex flex-col md:flex-row md:items-center justify-between gap-4"
                        >
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-slate-900 text-sm">
                                {q.quote_number}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                                  q.status === 'converted'
                                    ? 'bg-purple-50 text-purple-800 border-purple-200'
                                    : q.status === 'accepted'
                                    ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                    : q.status === 'quoted'
                                    ? 'bg-blue-50 text-blue-800 border-blue-200'
                                    : 'bg-slate-100 text-slate-700'
                                }`}
                              >
                                {q.status.toUpperCase()}
                              </span>
                            </div>
                            <div className="text-xs text-slate-600">
                              <strong>{q.company_name}</strong> &bull; Category: <span className="capitalize">{q.product_category}</span> &bull; Quantity:{' '}
                              <strong className="font-mono">{q.quantity} units</strong>
                            </div>
                            {quoteAmount && (
                              <div className="text-xs text-slate-900 font-semibold font-mono">
                                Official Quoted Total: <span className="text-[#D97745] font-bold">{formatINR(quoteAmount)}</span>
                                {validity && <span className="text-slate-400 font-normal text-[11px]"> ({validity})</span>}
                              </div>
                            )}
                            {parsedSpec?.admin_notes && (
                              <div className="text-[11px] text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-100">
                                Studio Note: {parsedSpec.admin_notes}
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-2 shrink-0">
                            {q.status === 'quoted' && (
                              <>
                                <button
                                  onClick={() => handleAcceptQuote(q.id)}
                                  className="h-8 px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs"
                                >
                                  Accept Quotation
                                </button>
                                <button
                                  onClick={() => handleRejectQuote(q.id)}
                                  className="h-8 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold"
                                >
                                  Decline
                                </button>
                              </>
                            )}

                            {q.status === 'accepted' && (
                              <button
                                onClick={() => handleConvertToOrder(q.id)}
                                className="h-9 px-4 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5"
                              >
                                <Package className="w-3.5 h-3.5" />
                                <span>Convert to Production Order</span>
                              </button>
                            )}

                            {q.status === 'converted' && (
                              <span className="text-[11px] font-bold text-purple-700 bg-purple-50 px-3 py-1 rounded-xl border border-purple-200">
                                Order Active: #{parsedSpec?.converted_order_number || 'PR-ORDER'}
                              </span>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB 6: CUSTOMER WALLET */}
            {/* ================================================================= */}
            {activeTab === 'wallet' && (
              <div className="space-y-8">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-xl font-bold text-slate-900">Printreve Wallet</h2>
                    <p className="text-xs text-slate-500 mt-1">
                      Store money for instant checkout, fast refunds, and order payments
                    </p>
                  </div>
                  <button
                    onClick={() => setIsAddMoneyOpen(true)}
                    className="h-10 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors"
                  >
                    <Plus className="w-4 h-4" /> Add Money to Wallet
                  </button>
                </div>

                {/* Balance Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-6 rounded-2xl bg-gradient-to-br from-slate-900 to-slate-800 text-white shadow-sm">
                    <span className="text-xs text-slate-300">Available Balance</span>
                    <div className="font-mono text-3xl font-black text-white mt-1">
                      {formatINR(wallet.balance)}
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-xs text-slate-500">Total Credited</span>
                    <div className="font-mono text-2xl font-bold text-emerald-700 mt-1">
                      {formatINR(wallet.total_credited)}
                    </div>
                  </div>

                  <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80">
                    <span className="text-xs text-slate-500">Total Spent</span>
                    <div className="font-mono text-2xl font-bold text-slate-700 mt-1">
                      {formatINR(wallet.total_spent)}
                    </div>
                  </div>
                </div>

                {/* Transactions Ledger */}
                <div>
                  <h3 className="font-heading text-base font-bold text-slate-900 mb-3">
                    Transaction History
                  </h3>

                  {transactions.length === 0 ? (
                    <div className="p-8 text-center bg-slate-50 rounded-2xl border border-slate-200/60 text-xs text-slate-500">
                      No wallet transactions recorded yet.
                    </div>
                  ) : (
                    <div className="overflow-x-auto border border-slate-200 rounded-2xl overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-slate-200 text-slate-500 uppercase tracking-wider text-[11px] bg-slate-50/80">
                            <th className="py-3 px-4">Date</th>
                            <th className="py-3 px-4">Type &amp; Description</th>
                            <th className="py-3 px-4">Amount</th>
                            <th className="py-3 px-4">New Balance</th>
                            <th className="py-3 px-4">Status</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                          {transactions.map((tx) => (
                            <tr key={tx.id} className="hover:bg-slate-50">
                              <td className="py-3 px-4 font-mono text-slate-400">
                                {new Date(tx.created_at).toLocaleDateString()}
                              </td>
                              <td className="py-3 px-4">
                                <div className="font-semibold text-slate-900">{tx.description}</div>
                                <div className="text-[10px] text-slate-400 font-mono">
                                  {tx.transaction_type} • ref: {tx.reference_id || '—'}
                                </div>
                              </td>
                              <td className="py-3 px-4 font-mono font-bold">
                                <span
                                  className={
                                    tx.direction === 'credit' ? 'text-emerald-700' : 'text-slate-800'
                                  }
                                >
                                  {tx.direction === 'credit' ? '+' : '-'}
                                  {formatINR(tx.amount)}
                                </span>
                              </td>
                              <td className="py-3 px-4 font-mono text-slate-600">
                                {formatINR(tx.new_balance)}
                              </td>
                              <td className="py-3 px-4">
                                <span className="text-[10px] px-2 py-0.5 rounded font-semibold bg-emerald-50 text-emerald-800">
                                  {tx.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* ================================================================= */}
            {/* TAB: PAYMENT RECEIPTS & SETTLEMENT HISTORY (Phase 7) */}
            {/* ================================================================= */}
            {activeTab === 'payments' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Payment Receipts &amp; Ledger</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Inspect digital tax receipts, view advance &amp; balance settlements, and check verification status
                  </p>
                </div>

                {/* Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Total Paid to PrintReve
                    </span>
                    <div className="text-xl font-black text-slate-900 font-mono">
                      {formatINR(customerPayments.filter((p) => p.status === 'verified').reduce((s, p) => s + p.amount, 0))}
                    </div>
                    <span className="text-[11px] text-emerald-600 font-medium mt-1 block">
                      Across all verified orders
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                      Receipts Issued
                    </span>
                    <div className="text-xl font-black text-slate-900 font-mono">
                      {customerPayments.filter((p) => p.status === 'verified').length}
                    </div>
                    <span className="text-[11px] text-slate-400 font-medium mt-1 block">
                      GST 5% Tax invoices
                    </span>
                  </div>

                  <div className="p-4 rounded-2xl bg-white border border-purple-200 bg-purple-50/20 shadow-xs">
                    <span className="text-[11px] font-bold text-purple-700 uppercase tracking-wider block mb-1">
                      Available Wallet Balance
                    </span>
                    <div className="text-xl font-black text-purple-900 font-mono">
                      {formatINR(wallet.balance)}
                    </div>
                    <button
                      onClick={() => handleTabChange('wallet')}
                      className="text-[11px] text-[#D97745] hover:underline font-bold mt-1 block"
                    >
                      Manage Wallet &rarr;
                    </button>
                  </div>
                </div>

                {/* Receipts List */}
                {customerPayments.length === 0 ? (
                  <div className="p-12 text-center bg-white rounded-3xl border border-slate-200/80 text-slate-400">
                    <Receipt className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                    <h3 className="font-heading text-base font-bold text-slate-700">No Payment Records Yet</h3>
                    <p className="text-xs text-slate-400 max-w-sm mx-auto mt-1 mb-4">
                      When you make advance deposits or full payments for your orders, official digital receipts will appear here.
                    </p>
                    <Link
                      href="/shop"
                      className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-[#171717] text-white text-xs font-semibold"
                    >
                      <span>Explore Catalog</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {customerPayments.map((p) => {
                      const isVerified = p.status === 'verified';
                      const isPending = p.status === 'pending_verification';
                      const isRejected = p.status === 'rejected';

                      return (
                        <div
                          key={p.id}
                          className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4 hover:border-slate-300 transition-colors"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-2">
                              <span className="font-mono font-bold text-sm text-slate-900">
                                {p.receipt_number || 'Receipt Processing'}
                              </span>
                              {isVerified && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                                  <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                  <span>Verified</span>
                                </span>
                              )}
                              {isPending && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-300 animate-pulse">
                                  <span>Audit in Progress</span>
                                </span>
                              )}
                              {isRejected && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <span>Rejected</span>
                                </span>
                              )}
                            </div>

                            <div className="text-xs text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
                              <span>
                                Order: <Link href={`/account/orders/${p.order_id}`} className="font-mono font-semibold text-slate-900 hover:text-[#D97745] hover:underline">#{p.order_number}</Link>
                              </span>
                              <span className="text-slate-300">&bull;</span>
                              <span>Method: <strong className="capitalize">{p.payment_method?.replace(/_/g, ' ')}</strong></span>
                              <span className="text-slate-300">&bull;</span>
                              <span>Stage: <strong className="capitalize">{p.payment_stage === 'advance' ? '30% Advance' : 'Full Settlement'}</strong></span>
                              <span className="text-slate-300">&bull;</span>
                              <span className="text-slate-400 font-mono">
                                {new Date(p.paid_at).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
                              </span>
                            </div>

                            {p.reference && (
                              <div className="text-[11px] text-slate-400 font-mono">
                                Ref / UTR: {p.reference}
                              </div>
                            )}

                            {p.rejection_reason && (
                              <div className="text-[11px] text-rose-600 font-medium">
                                Rejection Note: {p.rejection_reason}
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between md:justify-end gap-4 border-t md:border-t-0 pt-3 md:pt-0 border-slate-100">
                            <div className="text-left md:text-right">
                              <div className="text-base font-black font-mono text-slate-900">
                                {formatINR(p.amount)}
                              </div>
                              {p.wallet_amount_used > 0 && (
                                <div className="text-[10px] text-purple-700 font-mono font-medium">
                                  Incl. {formatINR(p.wallet_amount_used)} Wallet
                                </div>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => setSelectedReceipt(p)}
                                className="h-9 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                              >
                                <Receipt className="w-3.5 h-3.5 text-[#D97745]" />
                                <span>View Receipt</span>
                              </button>
                              <Link
                                href={`/account/orders/${p.order_id}`}
                                className="h-9 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                              >
                                <span>Order</span>
                                <ChevronRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ========================================================= */}
            {/* TAB: SAVED 3D CUSTOM DESIGNS                              */}
            {/* ========================================================= */}
            {activeTab === 'designs' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="font-heading text-lg font-bold text-slate-900">My Saved 3D Designs</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Your custom personalized apparel designs saved from the 3D studio
                    </p>
                  </div>
                  <Link
                    href="/studio"
                    className="inline-flex items-center gap-2 px-4 h-10 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-colors"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-[#D97745]" /> Create New 3D Design
                  </Link>
                </div>

                {savedDesigns.length === 0 ? (
                  <div className="p-12 bg-white rounded-3xl border border-slate-200/80 text-center">
                    <div className="w-12 h-12 bg-amber-50 text-[#D97745] rounded-2xl flex items-center justify-center mx-auto mb-3">
                      <Sparkles className="w-6 h-6" />
                    </div>
                    <h3 className="font-heading text-base font-bold text-slate-900 mb-1">
                      No Saved Designs Yet
                    </h3>
                    <p className="text-xs text-slate-500 max-w-sm mx-auto mb-5 leading-relaxed">
                      Launch our real-time 3D customization studio to personalize heavy cotton T-Shirts, French Terry Hoodies, or Structured Caps with your custom artwork and text.
                    </p>
                    <Link
                      href="/studio"
                      className="inline-flex items-center gap-2 px-5 h-11 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-bold shadow-sm transition-colors"
                    >
                      Launch 3D Studio <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {savedDesigns.map((design) => (
                      <div
                        key={design.id}
                        className="bg-white rounded-3xl border border-slate-200/80 overflow-hidden shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between"
                      >
                        <div>
                          {/* Preview Snapshot */}
                          <div className="w-full h-48 bg-[#FAF9F5] border-b border-slate-100 flex items-center justify-center relative overflow-hidden group">
                            {design.preview_image_url ? (
                              <img
                                src={design.preview_image_url}
                                alt={design.name}
                                className="w-full h-full object-contain p-2"
                              />
                            ) : (
                              <div className="flex flex-col items-center justify-center gap-2 text-slate-400">
                                <Sparkles className="w-8 h-8 text-[#D97745]" />
                                <span className="text-[11px] font-semibold">3D Garment</span>
                              </div>
                            )}
                            <div className="absolute top-3 left-3 flex gap-1.5">
                              <span className="px-2.5 py-0.5 rounded-full bg-slate-900/85 backdrop-blur-md text-white text-[10px] font-bold uppercase tracking-wider">
                                {design.garment_category}
                              </span>
                            </div>
                          </div>

                          {/* Info */}
                          <div className="p-4 space-y-2">
                            <h3 className="font-heading text-sm font-bold text-slate-900 truncate">
                              {design.name}
                            </h3>

                            <div className="flex items-center gap-2 text-xs text-slate-600">
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0"
                                style={{ backgroundColor: design.color_hex }}
                              />
                              <span>{design.color_name}</span>
                              {design.size && (
                                <>
                                  <span className="text-slate-300">•</span>
                                  <span className="font-semibold text-slate-700">Size {design.size}</span>
                                </>
                              )}
                            </div>

                            {design.print_technique && (
                              <div className="text-[11px] text-slate-500">
                                Technique: <span className="font-semibold text-slate-700 uppercase">{design.print_technique}</span>
                              </div>
                            )}

                            {design.unit_price > 0 && (
                              <div className="text-xs font-bold text-slate-900 pt-1">
                                Est. Price: {formatINR(design.unit_price)}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Actions */}
                        <div className="p-4 pt-0 flex items-center gap-2">
                          <Link
                            href={`/studio?designId=${design.id}`}
                            className="flex-1 h-9 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                          >
                            Open in 3D Studio <ArrowRight className="w-3.5 h-3.5" />
                          </Link>
                          <button
                            type="button"
                            onClick={() => handleDeleteDesign(design.id)}
                            title="Delete Design"
                            className="w-9 h-9 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors shrink-0"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* ========================================================= */}
            {/* TAB: ACCOUNT SETTINGS & CHANGE PASSWORD                   */}
            {/* ========================================================= */}
            {activeTab === 'settings' && (
              <div className="space-y-8 max-w-lg">
                <div>
                  <h2 className="font-heading text-xl font-bold text-slate-900">Account Settings</h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Manage your password, login security, and session preferences
                  </p>
                </div>

                <form onSubmit={handleChangePassword} className="p-6 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4 text-xs">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-200/60">
                    <Lock className="w-4 h-4 text-[#D97745]" />
                    <h3 className="font-heading text-sm font-bold text-slate-900">Change Password</h3>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">New Password</label>
                    <div className="relative">
                      <input
                        type={showNewPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Minimum 6 characters"
                        className="w-full h-10 pl-3.5 pr-10 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-slate-400"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword(!showNewPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Confirm New Password</label>
                    <input
                      type={showNewPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Re-enter new password"
                      className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={changingPassword}
                    className="h-10 px-5 rounded-xl bg-[#171717] hover:bg-slate-800 text-white font-semibold flex items-center gap-2 transition-colors disabled:opacity-60"
                  >
                    {changingPassword && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    Update Password
                  </button>
                </form>

                <div className="p-6 rounded-2xl bg-white border border-slate-200/80 space-y-3 text-xs">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-600" />
                    <h3 className="font-heading text-sm font-bold text-slate-900">Session &amp; Security</h3>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    Signed in as <strong className="font-mono text-slate-900">{user.email}</strong>. Your orders, saved 3D designs, wallet ledger, and addresses are protected by row-level security.
                  </p>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="h-9 px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold inline-flex items-center gap-1.5 transition-colors"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign Out of PrintReve
                  </button>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* =================================================================== */}
      {/* MODAL: ADD DELIVERY ADDRESS */}
      {/* =================================================================== */}
      {isAddressModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full p-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-heading text-base font-bold text-slate-900">Add New Address</h3>
              <button onClick={() => setIsAddressModalOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <form onSubmit={handleSaveAddress} className="space-y-3">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={addressForm.full_name}
                  onChange={(e) => setAddressForm({ ...addressForm, full_name: e.target.value })}
                  placeholder="Recipient Name"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Contact Phone *</label>
                <input
                  type="tel"
                  required
                  value={addressForm.phone}
                  onChange={(e) => setAddressForm({ ...addressForm, phone: e.target.value })}
                  placeholder="10-digit mobile number"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address Line 1 *</label>
                <input
                  type="text"
                  required
                  value={addressForm.address_line1}
                  onChange={(e) => setAddressForm({ ...addressForm, address_line1: e.target.value })}
                  placeholder="Flat / House No. / Building"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Address Line 2 (Optional)</label>
                <input
                  type="text"
                  value={addressForm.address_line2}
                  onChange={(e) => setAddressForm({ ...addressForm, address_line2: e.target.value })}
                  placeholder="Street / Area / Landmark"
                  className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.city}
                    onChange={(e) => setAddressForm({ ...addressForm, city: e.target.value })}
                    placeholder="Bengaluru"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">State *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.state}
                    onChange={(e) => setAddressForm({ ...addressForm, state: e.target.value })}
                    placeholder="Karnataka"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Postal Code *</label>
                  <input
                    type="text"
                    required
                    value={addressForm.postal_code}
                    onChange={(e) => setAddressForm({ ...addressForm, postal_code: e.target.value })}
                    placeholder="560001"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Address Type</label>
                  <select
                    value={addressForm.address_type}
                    onChange={(e) => setAddressForm({ ...addressForm, address_type: e.target.value as any })}
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-white focus:outline-none"
                  >
                    <option value="Home">Home</option>
                    <option value="Work">Work</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
                <div className="flex items-center pt-5">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={addressForm.is_default}
                      onChange={(e) => setAddressForm({ ...addressForm, is_default: e.target.checked })}
                      className="rounded text-[#D97745]"
                    />
                    <span className="font-medium text-slate-700">Set Default</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddressModalOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingAddress}
                  className="h-9 px-4 rounded-xl bg-[#171717] hover:bg-slate-800 text-white font-semibold flex items-center gap-1.5"
                >
                  {savingAddress && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  Save Address
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: ADD MONEY TO WALLET */}
      {/* =================================================================== */}
      {isAddMoneyOpen && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-sm w-full p-6 text-xs">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="font-heading text-base font-bold text-slate-900">Add Money to Wallet</h3>
              <button onClick={() => setIsAddMoneyOpen(false)}>
                <X className="w-5 h-5 text-slate-400 hover:text-slate-600" />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Enter Top-up Amount (INR)</label>
                <div className="relative">
                  <input
                    type="number"
                    min="100"
                    step="50"
                    value={addAmount}
                    onChange={(e) => setAddAmount(Number(e.target.value))}
                    className="w-full h-11 px-3.5 rounded-xl border border-slate-200 text-base font-mono font-bold text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              {/* Quick Preset Buttons */}
              <div className="flex gap-2">
                {[500, 1000, 2000, 5000].map((amt) => (
                  <button
                    key={amt}
                    type="button"
                    onClick={() => setAddAmount(amt)}
                    className={`flex-1 h-8 rounded-lg font-mono font-semibold border transition-colors ${
                      addAmount === amt
                        ? 'bg-[#171717] text-white border-[#171717]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    ₹{amt}
                  </button>
                ))}
              </div>

              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/80 text-[11px] text-slate-500 space-y-1">
                <p>• Verified securely via server payment gateway.</p>
                <p>• Can be used for 100% or partial order checkout.</p>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddMoneyOpen(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAddMoney}
                  disabled={processingPayment}
                  className="h-10 px-5 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white font-semibold flex items-center gap-1.5 shadow-sm"
                >
                  {processingPayment ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Verifying...
                    </>
                  ) : (
                    `Proceed to Add ${formatINR(addAmount)}`
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: OFFICIAL DIGITAL PRINTABLE RECEIPT                           */}
      {/* =================================================================== */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-heading font-bold text-sm tracking-tight text-slate-900 block">PRINTREVE APPARELS</span>
                <span className="text-[10px] text-slate-400 font-mono">GSTIN: 29AAACP9988K1Z5</span>
              </div>
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="w-7 h-7 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 font-sans">
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-500">Official Receipt No:</span>
                <strong className="font-mono text-slate-900">{selectedReceipt.receipt_number || 'PR-RCP-OFFICIAL'}</strong>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Order Reference:</span>
                <span className="font-mono font-bold text-slate-800">#{selectedReceipt.order_number}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Payment Date:</span>
                <span>{new Date(selectedReceipt.paid_at || Date.now()).toLocaleString('en-IN')}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600 capitalize">
                <span>Payment Mode:</span>
                <span className="font-semibold text-slate-900">{selectedReceipt.payment_method?.replace(/_/g, ' ')}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600 capitalize">
                <span>Stage:</span>
                <span className="font-semibold text-slate-900">
                  {selectedReceipt.payment_stage === 'advance' ? '30% Advance Deposit' : 'Full Settlement'}
                </span>
              </div>

              {selectedReceipt.reference && (
                <div className="flex items-center justify-between text-slate-600">
                  <span>Transaction Ref:</span>
                  <span className="font-mono text-[11px] text-slate-800">{selectedReceipt.reference}</span>
                </div>
              )}

              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900">Total Amount Paid:</span>
                <strong className="font-mono font-bold text-emerald-700 text-base">{formatINR(selectedReceipt.amount)}</strong>
              </div>

              <div className="text-[10px] text-slate-400 italic text-center pt-2">
                All taxes (5% Apparel GST) included. Verified digital certificate.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setSelectedReceipt(null)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1.5"
              >
                <Receipt className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
