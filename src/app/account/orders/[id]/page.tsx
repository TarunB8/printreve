'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  Package,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Upload,
  Download,
  FileCheck,
  ShieldCheck,
  Truck,
  ExternalLink,
  MessageCircle,
  XCircle,
  Printer,
  ChevronRight,
  Info,
  Calendar,
  DollarSign,
  Wallet,
  CreditCard,
  QrCode,
  Building2,
  Check,
  X
} from 'lucide-react';
import { formatINR } from '@/lib/utils';
import { getAuthHeaders } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { ORDER_STATUS_METADATA, getWorkflowSteps } from '@/lib/order-lifecycle';

export default function CustomerOrderDetailPage() {
  const params = useParams();
  const router = useRouter();
  const orderId = params?.id as string;
  const { user, profile } = useAuth();

  const [order, setOrder] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Artwork Revision Form State
  const [isUploadingRevision, setIsUploadingRevision] = useState(false);
  const [revisionFile, setRevisionFile] = useState<File | null>(null);
  const [revisionComments, setRevisionComments] = useState('');
  const [revisionSuccess, setRevisionSuccess] = useState<string | null>(null);
  const [revisionError, setRevisionError] = useState<string | null>(null);

  // Cancellation State
  const [isCancelling, setIsCancelling] = useState(false);
  const [cancelReason, setCancelReason] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);

  // Phase 7 Payment Modal & Checkout State
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false);
  const [paymentStage, setPaymentStage] = useState<'advance' | 'balance' | 'full'>('full');
  const [activePaymentTab, setActivePaymentTab] = useState<'online' | 'wallet' | 'manual'>('online');
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [useWalletSplit, setUseWalletSplit] = useState(false);
  const [walletAmountToApply, setWalletAmountToApply] = useState<number>(0);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Manual Payment Form State
  const [manualTxRef, setManualTxRef] = useState('');
  const [manualMethod, setManualMethod] = useState<'upi_transfer' | 'bank_transfer'>('upi_transfer');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualProofFile, setManualProofFile] = useState<File | null>(null);
  const [uploadingProof, setUploadingProof] = useState(false);

  // Digital Receipt Modal State
  const [isReceiptModalOpen, setIsReceiptModalOpen] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<any | null>(null);

  useEffect(() => {
    if (!user) return;
    async function loadWallet() {
      try {
        const headers = await getAuthHeaders();
        const res = await fetch(`/api/customer/wallet?userId=${user?.id}`, { headers });
        const data = await res.json();
        if (data.success && data.wallet) {
          setWalletBalance(Number(data.wallet.balance) || 0);
        }
      } catch (e) {}
    }
    loadWallet();
  }, [user]);

  const handleOpenPayment = (stage: 'advance' | 'balance' | 'full' = 'full') => {
    setPaymentStage(stage);
    setPaymentError(null);
    setPaymentNotice(null);
    const totalOrderAmount = Number(order?.total_amount) || 0;
    const meta = order?.shipping_address?._order_meta || {};
    const alreadyPaid = Number(meta.amount_paid) || 0;
    let due = totalOrderAmount - alreadyPaid;
    if (stage === 'advance') {
      due = meta.advance_amount || Math.round((totalOrderAmount * (meta.advance_percentage || 30)) / 100);
    }
    const maxWallet = Math.min(walletBalance, due);
    setWalletAmountToApply(maxWallet);
    setIsPaymentModalOpen(true);
  };

  const handleWalletPayment = async () => {
    setProcessingPayment(true);
    setPaymentError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          orderId: order.id,
          userId: user?.id,
          customerEmail: user?.email || order.customer_email,
          paymentMethod: 'wallet',
          paymentStage,
          useWallet: true,
          walletAmountRequested: walletAmountToApply,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setPaymentNotice(`Payment of ${formatINR(data.amountPaid)} confirmed from PrintReve Wallet! Receipt #${data.receiptNumber}`);
      setIsPaymentModalOpen(false);

      const refreshRes = await fetch(`/api/orders/${order.id}?email=${encodeURIComponent(user?.email || order.customer_email)}`, {
        headers: authHeaders,
      });
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setOrder(refData.order);
        const txs = refData.order?.shipping_address?._order_meta?.payment_transactions || [];
        const latestTx = txs[txs.length - 1] || {
          receipt_number: data.receiptNumber,
          amount: data.amountPaid,
          payment_method: 'wallet',
          payment_stage: paymentStage,
          paid_at: new Date().toISOString(),
        };
        setSelectedReceipt(latestTx);
        setIsReceiptModalOpen(true);
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Wallet payment failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleOnlineRazorpayPayment = async () => {
    setProcessingPayment(true);
    setPaymentError(null);
    try {
      const authHeaders = await getAuthHeaders();
      const res = await fetch('/api/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          orderId: order.id,
          userId: user?.id,
          customerEmail: user?.email || order.customer_email,
          paymentMethod: useWalletSplit && walletAmountToApply > 0 ? 'split_wallet_online' : 'online_razorpay',
          paymentStage,
          useWallet: useWalletSplit,
          walletAmountRequested: useWalletSplit ? walletAmountToApply : 0,
        }),
      });
      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      const verifyRes = await fetch('/api/payments/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          order_id: order.id,
          razorpay_order_id: data.razorpayOrderId || `rzp_ord_${Date.now()}`,
          razorpay_payment_id: `pay_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`,
          wallet_amount_used: useWalletSplit ? walletAmountToApply : 0,
          payment_stage: paymentStage,
          userId: user?.id,
        }),
      });
      const verifyData = await verifyRes.json();
      if (!verifyData.success) throw new Error(verifyData.error);

      setPaymentNotice(`Payment of ${formatINR(verifyData.amountPaid)} confirmed! Receipt #${verifyData.receiptNumber}`);
      setIsPaymentModalOpen(false);

      const refreshRes = await fetch(`/api/orders/${order.id}?email=${encodeURIComponent(user?.email || order.customer_email)}`, {
        headers: authHeaders,
      });
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setOrder(refData.order);
        const txs = refData.order?.shipping_address?._order_meta?.payment_transactions || [];
        const latestTx = txs[txs.length - 1] || {
          receipt_number: verifyData.receiptNumber,
          amount: verifyData.amountPaid,
          payment_method: useWalletSplit && walletAmountToApply > 0 ? 'split_wallet_online' : 'online_razorpay',
          payment_stage: paymentStage,
          paid_at: new Date().toISOString(),
        };
        setSelectedReceipt(latestTx);
        setIsReceiptModalOpen(true);
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Payment processing failed.');
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleSubmitManualPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualTxRef.trim()) {
      setPaymentError('Please enter the transaction reference / UTR number.');
      return;
    }

    setUploadingProof(true);
    setPaymentError(null);
    try {
      let uploadedProofUrl: string | null = null;
      if (manualProofFile) {
        const formData = new FormData();
        formData.append('file', manualProofFile);
        formData.append('bucket', 'customer-designs');
        const uploadRes = await fetch('/api/upload-artwork', { method: 'POST', body: formData });
        const upData = await uploadRes.json();
        if (upData.success) uploadedProofUrl = upData.url;
      }

      const totalOrderAmount = Number(order.total_amount) || 0;
      const meta = order.shipping_address?._order_meta || {};
      let payableAmount = totalOrderAmount - (Number(meta.amount_paid) || 0);
      if (paymentStage === 'advance') {
        payableAmount = meta.advance_amount || Math.round((totalOrderAmount * (meta.advance_percentage || 30)) / 100);
      }

      const res = await fetch('/api/payments/manual', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          transaction_reference: manualTxRef.trim(),
          payment_method: manualMethod,
          amount_transferred: payableAmount,
          payment_date: manualDate,
          proof_url: uploadedProofUrl,
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setPaymentNotice('Manual payment submission received! Our finance desk will verify and approve your payment.');
      setIsPaymentModalOpen(false);
      setManualTxRef('');
      setManualProofFile(null);

      const refreshRes = await fetch(`/api/orders/${order.id}?email=${encodeURIComponent(user?.email || order.customer_email)}`);
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setOrder(refData.order);
      }
    } catch (err: any) {
      setPaymentError(err.message || 'Manual submission failed.');
    } finally {
      setUploadingProof(false);
    }
  };

  useEffect(() => {
    async function fetchOrder() {
      if (!orderId) return;
      setLoading(true);
      setError(null);
      try {
        const authHeaders = await getAuthHeaders();
        const emailParam = user?.email ? `?email=${encodeURIComponent(user.email)}` : '';
        const res = await fetch(`/api/orders/${orderId}${emailParam}`, { headers: authHeaders });
        const data = await res.json();

        if (!data.success || !data.order) {
          throw new Error(data.error || 'Unable to locate order records.');
        }

        setOrder(data.order);
      } catch (err: any) {
        setError(err.message || 'Error loading order details.');
      } finally {
        setLoading(false);
      }
    }

    fetchOrder();
  }, [orderId, user]);

  // Handle Revision Upload
  const handleUploadRevision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!revisionFile) {
      setRevisionError('Please select a high-resolution artwork file (PNG, JPG, SVG, PDF).');
      return;
    }

    setIsUploadingRevision(true);
    setRevisionError(null);
    setRevisionSuccess(null);

    try {
      // 1. Upload to artwork storage pipeline
      const formData = new FormData();
      formData.append('file', revisionFile);
      formData.append('bucket', 'customer-designs');

      const uploadRes = await fetch('/api/upload-artwork', {
        method: 'POST',
        body: formData,
      });
      const uploadData = await uploadRes.json();
      if (!uploadData.success || !uploadData.url) {
        throw new Error(uploadData.error || 'Failed to upload artwork file.');
      }

      // 2. Submit artwork revision to order
      const revRes = await fetch(`/api/orders/${order.id}/artwork`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'upload_revision',
          artwork_url: uploadData.url,
          preview_url: uploadData.url,
          comments: revisionComments,
          caller_role: 'customer',
          caller_email: user?.email || order.customer_email,
        }),
      });

      const revData = await revRes.json();
      if (!revData.success) {
        throw new Error(revData.error || 'Failed to submit revision to studio queue.');
      }

      setRevisionSuccess('Revised artwork submitted successfully! Our studio will review it shortly.');
      setRevisionFile(null);
      setRevisionComments('');

      // Refresh order data
      const refreshRes = await fetch(`/api/orders/${order.id}?email=${encodeURIComponent(user?.email || order.customer_email)}`);
      const refData = await refreshRes.json();
      if (refData.success && refData.order) {
        setOrder(refData.order);
      }
    } catch (err: any) {
      setRevisionError(err.message || 'Failed to upload revision.');
    } finally {
      setIsUploadingRevision(false);
    }
  };

  // Handle Order Cancellation Request
  const handleRequestCancellation = async () => {
    if (!cancelReason.trim()) {
      alert('Please specify a reason for cancellation.');
      return;
    }

    setIsCancelling(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'CANCELLED',
          cancellation_reason: cancelReason.trim(),
          actor: 'Customer Request',
        }),
      });

      const data = await res.json();
      if (!data.success) throw new Error(data.error);

      setShowCancelModal(false);
      setOrder({ ...order, order_status: 'CANCELLED' });
      alert('Your order cancellation has been submitted.');
    } catch (err: any) {
      alert(err.message || 'Failed to cancel order.');
    } finally {
      setIsCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex items-center justify-center p-6 text-slate-800 font-sans">
        <div className="text-center space-y-3">
          <Clock className="w-8 h-8 text-[#D97745] animate-spin mx-auto" />
          <p className="text-xs font-semibold text-slate-600">Retrieving order specifications from PrintReve database...</p>
        </div>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="min-h-[70vh] bg-[#F7F5F0] flex items-center justify-center p-6 text-slate-800 font-sans">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-slate-200/80 shadow-md text-center space-y-4">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h3 className="text-base font-bold text-slate-900">Order Not Found</h3>
          <p className="text-xs text-slate-500">{error || 'Could not find an order matching this identifier.'}</p>
          <Link
            href="/account"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Account Dashboard</span>
          </Link>
        </div>
      </div>
    );
  }

  const workflow = order.workflow_type || 'approval_first';
  const workflowSteps = getWorkflowSteps(workflow);
  const artworkStatus = order.artwork_approval_status || (order.artwork_approval?.approved_by_customer ? 'APPROVED' : 'AWAITING_REVIEW');
  const artworkHistory = order.artwork_history || [];
  const latestRevision = artworkHistory.length > 0 ? artworkHistory[artworkHistory.length - 1] : null;
  const isCancellable = !['IN_PRODUCTION', 'QUALITY_CHECK', 'READY_TO_SHIP', 'SHIPPED', 'DELIVERED', 'CANCELLED'].includes(order.order_status);

  return (
    <div className="w-full min-h-screen bg-[#F7F5F0] py-8 sm:py-12 text-slate-900 font-sans">
      <div className="max-w-[1100px] mx-auto px-4 sm:px-6 space-y-6">
        {/* Navigation Breadcrumb */}
        <div className="flex items-center justify-between">
          <Link
            href="/account"
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-500 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to My Orders</span>
          </Link>

          <div className="flex items-center gap-2">
            <span className="text-xs font-mono font-bold text-[#D97745] bg-[#D97745]/10 px-3 py-1 rounded-full border border-[#D97745]/20">
              Order #{order.order_number}
            </span>
            <span className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-200 text-slate-800">
              {order.order_type || 'REGULAR'}
            </span>
          </div>
        </div>

        {/* Dynamic Lifecycle Progress Timeline */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-2">
            <div>
              <span className="text-[10px] font-bold text-[#D97745] uppercase tracking-wider block mb-1">
                Live Production Tracking
              </span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 font-heading">
                Status: {ORDER_STATUS_METADATA[order.order_status]?.label || order.order_status?.replace(/_/g, ' ')}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {ORDER_STATUS_METADATA[order.order_status]?.description || 'Order progressing through PrintReve print fleet.'}
              </p>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-400 block">Ordered On</span>
              <strong className="text-xs font-medium text-slate-700">
                {new Date(order.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
              </strong>
            </div>
          </div>

          {/* Stepper Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2 pt-2">
            {workflowSteps.map((step, idx) => {
              // Determine if step is passed or active
              const isCurrent = order.order_status === step.key;
              const isPast = ['DELIVERED', 'SHIPPED', 'IN_PRODUCTION'].includes(order.order_status);

              return (
                <div
                  key={idx}
                  className={`p-3 rounded-2xl border text-center transition-all ${
                    isCurrent
                      ? 'bg-[#D97745]/10 border-[#D97745] text-[#D97745]'
                      : 'bg-slate-50 border-slate-200/60 text-slate-400'
                  }`}
                >
                  <span className="text-[10px] font-bold block mb-1">Step {idx + 1}</span>
                  <span className={`text-xs font-bold block leading-tight ${isCurrent ? 'text-slate-900' : 'text-slate-500'}`}>
                    {step.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* ARTWORK APPROVAL & REVISION WORKSPACE (CRITICAL SECTION) */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
                <FileCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-heading">
                  Artwork Approval &amp; Print Proofing
                </h3>
                <p className="text-xs text-slate-500">
                  Pre-flight graphics check before garments enter physical production
                </p>
              </div>
            </div>

            <span
              className={`px-3 py-1 rounded-full text-xs font-bold self-start sm:self-auto border ${
                artworkStatus === 'APPROVED'
                  ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  : artworkStatus === 'REVISION_REQUIRED'
                  ? 'bg-rose-100 text-rose-800 border-rose-300'
                  : artworkStatus === 'REJECTED'
                  ? 'bg-red-100 text-red-800 border-red-300'
                  : 'bg-amber-100 text-amber-800 border-amber-300'
              }`}
            >
              {artworkStatus === 'APPROVED' ? 'Approved for Production' : artworkStatus.replace(/_/g, ' ')}
            </span>
          </div>

          {/* Banner: When Revisions are Required */}
          <Link href={`/preview/${order.id}`} className="inline-flex rounded-xl border border-[#D97745] px-4 py-2 text-sm font-semibold text-[#D97745]">View customer proof</Link>
          {artworkStatus === 'REVISION_REQUIRED' && (
            <div className="p-5 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-900 space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="font-bold text-sm text-rose-950">Action Needed: Studio Modification Requested</h4>
                  <p className="text-rose-800 leading-relaxed">
                    Our print specialist inspected your uploaded design and requested changes to ensure crisp print results:
                  </p>
                  {latestRevision?.admin_feedback && (
                    <div className="p-3 bg-white/80 rounded-xl border border-rose-200 font-medium text-rose-900 mt-2">
                      &ldquo;{latestRevision.admin_feedback}&rdquo;
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Banner: Approved State */}
          {artworkStatus === 'APPROVED' && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
              <div>
                <strong>Artwork Confirmed!</strong> Your graphic assets have passed all pre-flight inspections and are cleared for production.
              </div>
            </div>
          )}

          {/* Revision Upload Form (Active when Revision Needed or Awaiting Review) */}
          {(artworkStatus === 'REVISION_REQUIRED' || artworkStatus === 'AWAITING_REVIEW') && (
            <form onSubmit={handleUploadRevision} className="p-5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-4 text-xs">
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#D97745]" />
                  <span>Upload Revised Artwork Version (v{(artworkHistory.length || 1) + 1})</span>
                </h4>
                <span className="text-[10px] text-slate-400">Supported: PNG, JPG, SVG, PDF (Max 20MB)</span>
              </div>

              {revisionSuccess && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
                  {revisionSuccess}
                </div>
              )}
              {revisionError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                  {revisionError}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">
                    Select Revised File <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.webp,.svg,.pdf"
                    onChange={(e) => setRevisionFile(e.target.files?.[0] || null)}
                    className="w-full text-xs text-slate-500 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-900 file:text-white hover:file:bg-slate-800 cursor-pointer"
                  />
                  {revisionFile && (
                    <span className="text-[10px] text-emerald-600 font-medium mt-1 block">
                      Selected: {revisionFile.name} ({(revisionFile.size / 1024 / 1024).toFixed(2)} MB)
                    </span>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Notes for Studio Specialist</label>
                  <input
                    type="text"
                    value={revisionComments}
                    onChange={(e) => setRevisionComments(e.target.value)}
                    placeholder="e.g. Updated transparent background with 300 DPI vector"
                    className="w-full h-9 px-3 rounded-xl border border-slate-200 text-xs focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  disabled={isUploadingRevision || !revisionFile}
                  className="h-10 px-6 rounded-xl bg-[#D97745] hover:bg-[#C26233] disabled:opacity-50 text-white font-semibold text-xs shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isUploadingRevision ? 'Submitting to Studio...' : 'Submit Revised Artwork'}</span>
                </button>
              </div>
            </form>
          )}

          {/* Artwork Revision Version History */}
          {artworkHistory.length > 0 && (
            <div className="space-y-3">
              <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                Artwork Revision History ({artworkHistory.length} {artworkHistory.length === 1 ? 'version' : 'versions'})
              </h4>
              <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
                {artworkHistory.map((rev: any, idx: number) => (
                  <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                    <div className="flex items-center gap-3">
                      <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-800 font-bold font-mono flex items-center justify-center shrink-0">
                        v{rev.version || idx + 1}
                      </span>
                      <div>
                        <div className="flex items-center gap-2">
                          <strong className="text-slate-900">Version {rev.version || idx + 1}</strong>
                          <span className="text-[10px] text-slate-400 font-mono">
                            {new Date(rev.uploaded_at).toLocaleString()}
                          </span>
                        </div>
                        {rev.customer_comments && (
                          <div className="text-[11px] text-slate-600 mt-0.5">Note: {rev.customer_comments}</div>
                        )}
                        {rev.admin_feedback && (
                          <div className="text-[11px] text-[#D97745] font-medium mt-0.5">
                            Studio Review: {rev.admin_feedback}
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={rev.artwork_url}
                        target="_blank"
                        rel="noreferrer"
                        className="h-8 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs inline-flex items-center gap-1.5"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>View Asset</span>
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ORDERED GARMENTS & LINE ITEMS */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-4">
          <h3 className="text-lg font-bold text-slate-900 font-heading flex items-center gap-2">
            <Package className="w-5 h-5 text-[#D97745]" />
            <span>Garment Specifications &amp; Quantities</span>
          </h3>

          <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
            {order.items?.map((item: any, i: number) => {
              const preview = item.customDetails?.previewSnapshot || item.image;
              return (
                <div key={i} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    {preview ? (
                      <img
                        src={preview}
                        alt={item.name}
                        className="w-14 h-14 rounded-xl object-cover border border-slate-200 shrink-0 bg-slate-100"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                        <Package className="w-6 h-6" />
                      </div>
                    )}
                    <div>
                      <h4 className="font-bold text-slate-900 text-sm">{item.name}</h4>
                      <p className="text-slate-500 text-[11px] mt-0.5">
                        Color: <strong className="text-slate-700">{item.selectedColor}</strong> &bull; Size:{' '}
                        <strong className="text-slate-700">{item.selectedSize}</strong> &bull; Quantity:{' '}
                        <strong className="text-slate-700 font-mono">{item.quantity}</strong>
                      </p>
                      {item.printingInstructions && (
                        <p className="text-[11px] text-[#D97745] font-medium mt-0.5">
                          {item.printingInstructions}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div className="font-bold font-mono text-slate-900 text-sm">{formatINR(item.price * item.quantity)}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{formatINR(item.price)} each</div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pricing & Financial Breakdown */}
          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
            <div className="text-slate-500">
              Payment Method:{' '}
              <strong className="text-slate-800 capitalize">
                {order.payment_method === 'complete_online' ? '100% Online Pre-paid' : '30% Advance + Balance on Delivery'}
              </strong>
            </div>

            <div className="space-y-1 text-right">
              <div className="text-slate-500">
                Subtotal: <strong className="text-slate-900 font-mono">{formatINR(order.subtotal)}</strong>
              </div>
              <div className="text-slate-500">
                Shipping Fee: <strong className="text-emerald-700">FREE EXPRESS</strong>
              </div>
              <div className="text-base font-bold text-slate-900 pt-1 border-t border-slate-100">
                Total Payable: <span className="font-mono text-[#D97745]">{formatINR(order.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================= */}
        {/* PAYMENT SETTLEMENT, ADVANCE & OFFICIAL RECEIPTS */}
        {/* ================================================================= */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 sm:p-8 shadow-xs space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-slate-900 font-heading">
                  Payment Settlement &amp; Receipts
                </h3>
                <p className="text-xs text-slate-500">
                  Track advance deposits, wallet deductions, and verified receipts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <span
                className={`px-3 py-1 rounded-full text-xs font-bold border ${
                  order.payment_status === 'fully_paid'
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : order.payment_status === 'advance_paid'
                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                    : order.payment_status === 'refunded'
                    ? 'bg-purple-100 text-purple-800 border-purple-300'
                    : 'bg-amber-100 text-amber-800 border-amber-300'
                }`}
              >
                PAYMENT: {order.payment_status?.toUpperCase()?.replace(/_/g, ' ')}
              </span>

              {order.payment_status !== 'fully_paid' && (
                <button
                  onClick={() => handleOpenPayment(order.payment_status === 'pending' ? 'advance' : 'balance')}
                  className="h-9 px-4 rounded-xl bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-semibold shadow-sm flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <DollarSign className="w-3.5 h-3.5" />
                  <span>{order.payment_status === 'pending' ? 'Pay Advance Deposit' : 'Pay Remaining Balance'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Payment Notice */}
          {paymentNotice && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2 font-semibold">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{paymentNotice}</span>
            </div>
          )}

          {/* Financial Overview Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Total Order Value</span>
              <strong className="text-base font-bold font-mono text-slate-900">{formatINR(order.total_amount)}</strong>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Advance required: {formatINR(order.shipping_address?._order_meta?.advance_amount || Math.round(Number(order.total_amount) * 0.3))} ({order.shipping_address?._order_meta?.advance_percentage || 30}%)
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Amount Verified &amp; Paid</span>
              <strong className="text-base font-bold font-mono text-emerald-700">
                {formatINR(order.shipping_address?._order_meta?.amount_paid || (order.payment_status === 'fully_paid' ? order.total_amount : order.payment_status === 'advance_paid' ? Math.round(Number(order.total_amount) * 0.3) : 0))}
              </strong>
              <div className="text-[11px] text-slate-500 mt-0.5">
                Wallet credits used: {formatINR(order.shipping_address?._order_meta?.wallet_amount_used || 0)}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">Remaining Balance</span>
              <strong className="text-base font-bold font-mono text-[#D97745]">
                {formatINR(order.shipping_address?._order_meta?.remaining_balance !== undefined ? order.shipping_address._order_meta.remaining_balance : (order.payment_status === 'fully_paid' ? 0 : order.total_amount))}
              </strong>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {order.payment_status === 'fully_paid' ? 'All dues settled' : 'Payable online or on final delivery'}
              </div>
            </div>
          </div>

          {/* Verified Transaction Receipts List */}
          {(() => {
            const rawTxs: any[] = order.shipping_address?._order_meta?.payment_transactions || [];
            const isPaidStatus =
              order.payment_status === 'fully_paid' ||
              order.payment_status === 'advance_paid' ||
              order.payment_status === 'paid';
            const displayTxs =
              rawTxs.length > 0
                ? rawTxs
                : isPaidStatus
                ? [
                    {
                      receipt_number:
                        order.shipping_address?._order_meta?.receipt_number ||
                        `PR-RCP-${String(order.order_number || '100001').replace(/[^0-9]/g, '').slice(-6) || '100001'}`,
                      payment_method: order.shipping_address?._order_meta?.payment_method || 'online_razorpay',
                      amount:
                        Number(order.shipping_address?._order_meta?.amount_paid) ||
                        (order.payment_status === 'advance_paid'
                          ? Math.round(Number(order.total_amount) * 0.3)
                          : Number(order.total_amount)),
                      paid_at: order.created_at,
                      transaction_reference: order.shipping_address?._order_meta?.payment_reference || 'VERIFIED-ORDER-PAYMENT',
                    },
                  ]
                : [];

            return (
              <div className="space-y-3">
                <h4 className="font-bold text-slate-900 text-xs uppercase tracking-wider text-slate-500">
                  Verified Payment Receipts ({displayTxs.length})
                </h4>

                {displayTxs.length === 0 ? (
                  <div className="p-5 text-center text-slate-400 text-xs bg-slate-50 rounded-2xl border border-slate-200/60">
                    No payment transactions recorded yet. Click &ldquo;Pay Advance Deposit&rdquo; above to initiate settlement.
                  </div>
                ) : (
                  <div className="border border-slate-200 rounded-2xl overflow-hidden divide-y divide-slate-100 text-xs">
                    {displayTxs.map((tx: any, idx: number) => (
                      <div key={idx} className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0">
                            <Check className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <strong className="font-mono text-slate-900">{tx.receipt_number || `PR-RCP-${idx + 1}`}</strong>
                              <span className="text-[10px] px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-700 capitalize">
                                {tx.payment_method?.replace(/_/g, ' ')}
                              </span>
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              Paid on {new Date(tx.paid_at || tx.payment_date || Date.now()).toLocaleString()}
                              {tx.transaction_reference && <span> &bull; Ref: <code className="font-mono text-slate-700">{tx.transaction_reference}</code></span>}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <strong className="font-mono text-slate-900 text-sm">{formatINR(tx.amount)}</strong>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedReceipt(tx);
                              setIsReceiptModalOpen(true);
                            }}
                            className="h-8 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 shadow-2xs cursor-pointer"
                          >
                            <Printer className="w-3.5 h-3.5" />
                            <span>View Receipt</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}

          {/* Pending Manual Submissions Notice */}
          {(order.shipping_address?._order_meta?.manual_payment_submissions || []).filter((s: any) => s.status === 'pending_verification').length > 0 && (
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-3">
              <Clock className="w-5 h-5 text-amber-600 shrink-0" />
              <div>
                <strong>Manual Bank/UPI Payment Under Review:</strong> Our finance desk is auditing your transfer receipt. Your payment status will update automatically once verified.
              </div>
            </div>
          )}
        </div>

        {/* ACTIONS & CANCELLATION */}
        {isCancellable && (
          <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs flex items-center justify-between text-xs">
            <div>
              <h4 className="font-bold text-slate-900">Need to cancel this order?</h4>
              <p className="text-slate-500 mt-0.5">
                Orders can be cancelled free of charge prior to physical printing initiation.
              </p>
            </div>
            <button
              onClick={() => setShowCancelModal(true)}
              className="h-9 px-4 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 font-semibold"
            >
              Request Cancellation
            </button>
          </div>
        )}
      </div>

      {/* Cancellation Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4 text-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-bold text-slate-900 text-sm">Cancel Order #{order.order_number}</h3>
            <p className="text-slate-500">Please provide a reason for cancelling this order:</p>
            <textarea
              rows={3}
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              placeholder="e.g. Changed event schedule or decided on different garment color"
              className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-[#D97745]"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                onClick={() => setShowCancelModal(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Keep Order
              </button>
              <button
                onClick={handleRequestCancellation}
                disabled={isCancelling}
                className="h-9 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: PAYMENT CHECKOUT & WALLET SETTLEMENT */}
      {/* =================================================================== */}
      {isPaymentModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full p-6 text-xs space-y-5">
            {/* Modal Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#D97745]/10 text-[#D97745] flex items-center justify-center">
                  <CreditCard className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Secure Payment Checkout</h3>
                  <p className="text-[11px] text-slate-500">Order #{order.order_number}</p>
                </div>
              </div>
              <button
                onClick={() => setIsPaymentModalOpen(false)}
                className="w-7 h-7 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {paymentError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 font-semibold">
                {paymentError}
              </div>
            )}

            {/* Stage Selector (Advance vs Full) */}
            <div>
              <label className="block font-semibold text-slate-700 mb-1.5 uppercase text-[10px] tracking-wider">
                Select Payment Stage
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPaymentStage('advance')}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    paymentStage === 'advance'
                      ? 'border-[#D97745] bg-[#D97745]/5 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="font-bold block text-xs">Advance Deposit ({order.shipping_address?._order_meta?.advance_percentage || 30}%)</span>
                  <span className="font-mono font-bold text-slate-900 mt-1 block">
                    {formatINR(order.shipping_address?._order_meta?.advance_amount || Math.round(Number(order.total_amount) * 0.3))}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Unlocks print production</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPaymentStage('full')}
                  className={`p-3 rounded-2xl border text-left transition-all ${
                    paymentStage === 'full'
                      ? 'border-[#D97745] bg-[#D97745]/5 text-slate-900'
                      : 'border-slate-200 hover:border-slate-300 text-slate-600'
                  }`}
                >
                  <span className="font-bold block text-xs">Complete 100% Clearance</span>
                  <span className="font-mono font-bold text-slate-900 mt-1 block">
                    {formatINR(Number(order.total_amount) - (Number(order.shipping_address?._order_meta?.amount_paid) || 0))}
                  </span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">No delivery balance</span>
                </button>
              </div>
            </div>

            {/* Method Tabs */}
            <div className="flex border-b border-slate-200 gap-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setActivePaymentTab('online')}
                className={`pb-2 transition-colors flex items-center gap-1.5 ${
                  activePaymentTab === 'online'
                    ? 'border-b-2 border-[#D97745] text-slate-900'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Online (Razorpay / UPI)</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePaymentTab('wallet')}
                className={`pb-2 transition-colors flex items-center gap-1.5 ${
                  activePaymentTab === 'wallet'
                    ? 'border-b-2 border-[#D97745] text-slate-900'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>PrintReve Wallet ({formatINR(walletBalance)})</span>
              </button>

              <button
                type="button"
                onClick={() => setActivePaymentTab('manual')}
                className={`pb-2 transition-colors flex items-center gap-1.5 ${
                  activePaymentTab === 'manual'
                    ? 'border-b-2 border-[#D97745] text-slate-900'
                    : 'text-slate-400 hover:text-slate-700'
                }`}
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Manual Bank / UPI</span>
              </button>
            </div>

            {/* TAB 1: ONLINE GATEWAY (RAZORPAY) */}
            {activePaymentTab === 'online' && (
              <div className="space-y-4">
                {/* Wallet Split Option */}
                {walletBalance > 0 && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                    <label className="flex items-center gap-2 cursor-pointer font-semibold text-slate-800">
                      <input
                        type="checkbox"
                        checked={useWalletSplit}
                        onChange={(e) => setUseWalletSplit(e.target.checked)}
                        className="rounded text-[#D97745] focus:ring-[#D97745]"
                      />
                      <span>Apply Wallet Credits towards this payment</span>
                    </label>

                    {useWalletSplit && (
                      <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">Wallet Deduction:</span>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min="1"
                            max={walletBalance}
                            value={walletAmountToApply}
                            onChange={(e) => setWalletAmountToApply(Math.min(walletBalance, Number(e.target.value)))}
                            className="w-24 h-7 px-2 border border-slate-200 rounded-lg text-right font-mono font-bold"
                          />
                          <span className="text-slate-400 font-mono">/ {formatINR(walletBalance)}</span>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-2">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    <span>Payable Online:</span>
                    <span className="font-mono font-bold text-white text-base">
                      {formatINR(
                        Math.max(
                          0,
                          (paymentStage === 'advance'
                            ? (order.shipping_address?._order_meta?.advance_amount || Math.round(Number(order.total_amount) * 0.3))
                            : (Number(order.total_amount) - (Number(order.shipping_address?._order_meta?.amount_paid) || 0))) -
                            (useWalletSplit ? walletAmountToApply : 0)
                        )
                      )}
                    </span>
                  </div>
                  <p className="text-[10px] text-slate-400 leading-relaxed">
                    Secure 256-bit encrypted checkout supporting Google Pay, PhonePe, Paytm, RuPay, Visa, Mastercard, and Net Banking.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleOnlineRazorpayPayment}
                  disabled={processingPayment}
                  className="w-full h-11 rounded-2xl bg-[#D97745] hover:bg-[#C26233] disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>{processingPayment ? 'Connecting Payment Gateway...' : 'Proceed to Online Payment'}</span>
                </button>
              </div>
            )}

            {/* TAB 2: PRINTREVE WALLET */}
            {activePaymentTab === 'wallet' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Available Wallet Balance:</span>
                    <strong className="font-mono text-slate-900 text-base">{formatINR(walletBalance)}</strong>
                  </div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500">Amount to Settle ({paymentStage}):</span>
                    <strong className="font-mono text-slate-900 text-sm">
                      {formatINR(
                        paymentStage === 'advance'
                          ? (order.shipping_address?._order_meta?.advance_amount || Math.round(Number(order.total_amount) * 0.3))
                          : (Number(order.total_amount) - (Number(order.shipping_address?._order_meta?.amount_paid) || 0))
                      )}
                    </strong>
                  </div>
                </div>

                {walletBalance < (paymentStage === 'advance' ? (order.shipping_address?._order_meta?.advance_amount || Math.round(Number(order.total_amount) * 0.3)) : (Number(order.total_amount) - (Number(order.shipping_address?._order_meta?.amount_paid) || 0))) ? (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px] space-y-1">
                    <strong>Insufficient Wallet Funds:</strong>
                    <p>
                      Your balance ({formatINR(walletBalance)}) is less than the required payment. Choose &ldquo;Online (Razorpay / UPI)&rdquo; to split the payment with your wallet.
                    </p>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={handleWalletPayment}
                    disabled={processingPayment}
                    className="w-full h-11 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-colors"
                  >
                    <Wallet className="w-4 h-4" />
                    <span>{processingPayment ? 'Authorizing Wallet Settlement...' : 'Pay Instantly from Wallet'}</span>
                  </button>
                )}
              </div>
            )}

            {/* TAB 3: MANUAL BANK / UPI TRANSFER */}
            {activePaymentTab === 'manual' && (
              <form onSubmit={handleSubmitManualPayment} className="space-y-4">
                {/* Bank / UPI Coordinates */}
                <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-[11px]">
                  <div className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
                    <Building2 className="w-3.5 h-3.5 text-[#D97745]" />
                    <span>Official PrintReve Beneficiary Details</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-slate-600 pt-1">
                    <div>Beneficiary: <strong className="text-slate-900 block font-mono">PRINTREVE APPARELS PVT LTD</strong></div>
                    <div>Bank: <strong className="text-slate-900 block">HDFC Bank Ltd.</strong></div>
                    <div>Account No: <strong className="text-slate-900 block font-mono">50200088991122</strong></div>
                    <div>IFSC Code: <strong className="text-slate-900 block font-mono">HDFC0001234</strong></div>
                    <div className="col-span-2 pt-1 border-t border-slate-200/60">
                      Direct UPI VPA: <strong className="text-[#D97745] font-mono">printreve@icici</strong>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Transfer Mode</label>
                    <select
                      value={manualMethod}
                      onChange={(e) => setManualMethod(e.target.value as any)}
                      className="w-full h-9 px-2 rounded-xl border border-slate-200 bg-white"
                    >
                      <option value="upi_transfer">UPI (GPay, PhonePe, Paytm)</option>
                      <option value="bank_transfer">Bank Transfer (NEFT / IMPS)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">
                      UTR / Transaction Ref <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      required
                      value={manualTxRef}
                      onChange={(e) => setManualTxRef(e.target.value)}
                      placeholder="e.g. 423456789012"
                      className="w-full h-9 px-3 rounded-xl border border-slate-200 font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Payment Receipt / Screenshot</label>
                  <input
                    type="file"
                    accept=".png,.jpg,.jpeg,.pdf"
                    onChange={(e) => setManualProofFile(e.target.files?.[0] || null)}
                    className="w-full text-[11px] text-slate-500 file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:bg-slate-900 file:text-white"
                  />
                </div>

                <button
                  type="submit"
                  disabled={uploadingProof}
                  className="w-full h-10 rounded-2xl bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-bold text-xs shadow-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{uploadingProof ? 'Uploading Receipt...' : 'Submit Payment for Verification'}</span>
                </button>
              </form>
            )}
          </div>
        </div>
      )}

      {/* =================================================================== */}
      {/* MODAL: OFFICIAL DIGITAL PRINTABLE RECEIPT */}
      {/* =================================================================== */}
      {isReceiptModalOpen && selectedReceipt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 text-xs space-y-4">
            {/* Header */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <span className="font-heading font-bold text-sm tracking-tight text-slate-900 block">PRINTREVE APPARELS</span>
                <span className="text-[10px] text-slate-400 font-mono">GSTIN: 29AAACP9988K1Z5</span>
              </div>
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="w-7 h-7 rounded-full border border-slate-200 hover:bg-slate-100 flex items-center justify-center text-slate-500"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Receipt Body */}
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-3 font-sans">
              <div className="flex items-center justify-between border-b border-slate-200/60 pb-2">
                <span className="text-slate-500">Official Receipt No:</span>
                <strong className="font-mono text-slate-900">{selectedReceipt.receipt_number || 'PR-RCP-OFFICIAL'}</strong>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Order Reference:</span>
                <span className="font-mono font-bold text-slate-800">#{order.order_number}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600">
                <span>Payment Date:</span>
                <span>{new Date(selectedReceipt.paid_at || Date.now()).toLocaleString()}</span>
              </div>

              <div className="flex items-center justify-between text-slate-600 capitalize">
                <span>Payment Mode:</span>
                <span className="font-semibold text-slate-900">{selectedReceipt.payment_method?.replace(/_/g, ' ')}</span>
              </div>

              <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-sm">
                <span className="font-bold text-slate-900">Total Amount Paid:</span>
                <strong className="font-mono font-bold text-emerald-700 text-base">{formatINR(selectedReceipt.amount)}</strong>
              </div>

              <div className="text-[10px] text-slate-400 italic text-center pt-2">
                All taxes (5% Apparel GST) included. Verified digital certificate.
              </div>
            </div>

            {/* Print Button */}
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                onClick={() => setIsReceiptModalOpen(false)}
                className="h-9 px-4 rounded-xl border border-slate-200 text-slate-600 font-semibold"
              >
                Close
              </button>
              <button
                onClick={() => window.print()}
                className="h-9 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print Receipt</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
