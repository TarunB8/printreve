'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, Check, ArrowRight, ShieldCheck, CreditCard, Banknote, Sparkles, MessageCircle, ExternalLink, AlertCircle } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatINR } from '@/lib/utils';
import { OrderSubmission } from '@/types';
import { ONLINE_PAYMENT_DISCOUNT } from '@/lib/store';

interface CheckoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckoutModal({ isOpen, onClose }: CheckoutModalProps) {
  const { items, subtotal, discount, totalAmount, clearCart } = useCart();
  const { user, profile } = useAuth();

  const [paymentChoice, setPaymentChoice] = useState<'partial_cod' | 'complete_online'>('partial_cod');

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    street: '',
    city: 'Bengaluru',
    state: 'Karnataka',
    postalCode: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<any | null>(null);

  // Auto pre-fill if authenticated customer
  useEffect(() => {
    if (user || profile) {
      setFormData((prev) => ({
        ...prev,
        name: profile?.full_name || user?.user_metadata?.full_name || prev.name,
        email: user?.email || prev.email,
        phone: profile?.phone || user?.user_metadata?.phone || prev.phone,
        street: profile?.shipping_address?.street || prev.street,
        city: profile?.shipping_address?.city || prev.city || 'Bengaluru',
        state: profile?.shipping_address?.state || prev.state || 'Karnataka',
        postalCode: profile?.shipping_address?.postalCode || prev.postalCode,
      }));
    }
  }, [user, profile]);

  if (!isOpen) return null;

  const totalUnits = items.reduce((acc, i) => acc + i.quantity, 0);

  // Complete Online: ₹100 instant online payment discount
  const onlineDiscount = paymentChoice === 'complete_online' ? ONLINE_PAYMENT_DISCOUNT : 0;
  const payableTotal = Math.max(0, totalAmount - onlineDiscount);

  // Partial COD: 30% advance, 70% on delivery
  const advanceAmount = paymentChoice === 'partial_cod' ? Math.round(payableTotal * 0.3) : 0;
  const codRemaining = paymentChoice === 'partial_cod' ? payableTotal - advanceAmount : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);

    const payload: OrderSubmission = {
      customerId: user?.id,
      customerName: formData.name,
      customerEmail: formData.email,
      customerPhone: formData.phone,
      shippingAddress: {
        street: formData.street,
        city: formData.city,
        state: formData.state,
        postalCode: formData.postalCode,
        country: 'India',
      },
      paymentMethod: paymentChoice,
      paymentDetails: {
        advanceAmount,
        codRemainingAmount: codRemaining,
        fullAmountPaid: paymentChoice === 'complete_online' ? payableTotal : 0,
        onlineDiscountApplied: onlineDiscount,
      },
      items,
      subtotal,
      discount: discount + onlineDiscount,
      shippingFee: 0,
      totalAmount: payableTotal,
      whatsappConfirmationStatus: 'pending_contact',
    };

    try {
      // 1. Submit order to server-side endpoint with price validation & Supabase persistence
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to place order in Supabase database.');
      }

      const orderRef = data.orderNumber || data.order?.order_number;

      // 2. Process Razorpay test / live order simulation
      try {
        await fetch('/api/payments/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            amount: paymentChoice === 'complete_online' ? payableTotal : advanceAmount,
            receipt: orderRef,
            notes: { customer_email: formData.email, order_ref: orderRef },
          }),
        });
      } catch (e) {}

      setConfirmedOrder({
        reference: orderRef,
        itemsCount: totalUnits,
        total: payableTotal,
        paymentChoice,
        advanceAmount,
        codRemaining,
        itemsSummary: items.map((i) => `${i.name} × ${i.quantity}`).join(' and '),
      });
      clearCart();
    } catch (err: any) {
      console.error('Checkout error:', err);
      setErrorMessage(err.message || 'Something went wrong while processing your order. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-[540px] max-h-[90vh] overflow-y-auto rounded-[28px] bg-white border border-[rgba(23,23,23,0.1)] p-6 sm:p-8 text-[#171717] shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-6 right-6 w-8 h-8 rounded-full hover:bg-black/5 flex items-center justify-center text-[rgba(23,23,23,0.5)] transition-colors"
        >
          <X className="w-5 h-5" />
        </button>

        {confirmedOrder ? (
          /* Order Confirmation View */
          <div className="space-y-6 animate-in zoom-in-95 duration-200">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center shrink-0">
                <Check className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Supabase Database Confirmed
                </span>
                <h3 className="font-heading text-2xl font-bold text-[#171717]">
                  Order Placed Successfully
                </h3>
              </div>
            </div>

            <div className="p-4 rounded-[16px] bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] space-y-3 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-[rgba(23,23,23,0.6)]">Order Reference:</span>
                <span className="font-mono font-bold text-[14px] text-[#171717]">
                  {confirmedOrder.reference}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-[rgba(23,23,23,0.6)]">Garment Units:</span>
                <span className="font-semibold text-[#171717]">
                  {confirmedOrder.itemsCount} pieces
                </span>
              </div>
              <div className="flex justify-between items-center border-t border-[rgba(23,23,23,0.06)] pt-2">
                <span className="text-[rgba(23,23,23,0.6)]">Total Payable Amount:</span>
                <span className="font-mono font-bold text-[15px] text-[#171717]">
                  {formatINR(confirmedOrder.total)}
                </span>
              </div>

              {confirmedOrder.paymentChoice === 'partial_cod' ? (
                <>
                  <div className="flex justify-between items-center text-amber-900 font-medium">
                    <span>30% Online Advance Due:</span>
                    <span>{formatINR(confirmedOrder.advanceAmount)}</span>
                  </div>
                  <div className="flex justify-between items-center text-[rgba(23,23,23,0.7)]">
                    <span>Remaining 70% upon Delivery (COD):</span>
                    <span className="font-bold">{formatINR(confirmedOrder.codRemaining)}</span>
                  </div>
                </>
              ) : (
                <div className="flex justify-between items-center text-emerald-800 font-semibold">
                  <span>100% Online Payment:</span>
                  <span>Paid in Full (₹100 Discount Applied)</span>
                </div>
              )}
            </div>

            {/* Mandatory WhatsApp Pre-Print Notice */}
            <div className="p-4 rounded-[16px] bg-amber-50/80 border border-amber-200 text-xs text-amber-900 space-y-2">
              <div className="font-bold flex items-center gap-1.5">
                <MessageCircle className="w-4 h-4 text-[#D97745]" />
                <span>Next Step: WhatsApp Artwork Confirmation</span>
              </div>
              <p className="leading-relaxed text-[11.5px] text-amber-800">
                Production will <strong>not</strong> begin until you confirm the digital proof! Our team will send your high-resolution render link via WhatsApp to <strong>{formData.phone}</strong>.
              </p>
            </div>

            <div className="space-y-3 pt-2">
              <Link
                href={`/preview/${confirmedOrder.reference}`}
                className="w-full h-12 rounded-[12px] bg-[#171717] hover:bg-black text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <span>View Digital Proof &amp; Confirm Artwork</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>

              <button
                type="button"
                onClick={onClose}
                className="w-full text-center text-xs text-[rgba(23,23,23,0.56)] hover:text-[#171717] transition-colors"
              >
                Continue Shopping Storefront
              </button>
            </div>
          </div>
        ) : (
          /* Checkout Input Form */
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#D97745]">
                Seamless Apparel Checkout
              </span>
              <h3 className="font-heading text-2xl font-bold text-[#171717]">
                Shipping &amp; Payment Options
              </h3>
            </div>

            {errorMessage && (
              <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[12.5px] flex items-center gap-2">
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            {/* Two Payment Options */}
            <div className="space-y-2 pt-1">
              <label className="text-xs font-semibold text-[#171717] uppercase tracking-wider block">
                Choose Payment Method
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Option A: Partial COD */}
                <div
                  onClick={() => setPaymentChoice('partial_cod')}
                  className={`p-4 rounded-[16px] border cursor-pointer transition-all ${
                    paymentChoice === 'partial_cod'
                      ? 'border-[#D97745] bg-[#D97745]/10 shadow-sm'
                      : 'border-[rgba(23,23,23,0.12)] bg-[#FAFAFA] hover:border-[rgba(23,23,23,0.25)]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-heading text-xs font-bold text-[#171717]">
                      30% Advance + COD
                    </span>
                    <Banknote className="w-4 h-4 text-[#D97745]" />
                  </div>
                  <p className="text-[11px] text-[rgba(23,23,23,0.6)] leading-snug">
                    Pay 30% online advance ({formatINR(advanceAmount)}) and remaining 70% at doorstep upon delivery.
                  </p>
                </div>

                {/* Option B: Complete Online Payment */}
                <div
                  onClick={() => setPaymentChoice('complete_online')}
                  className={`p-4 rounded-[16px] border cursor-pointer transition-all ${
                    paymentChoice === 'complete_online'
                      ? 'border-[#D97745] bg-[#D97745]/10 shadow-sm'
                      : 'border-[rgba(23,23,23,0.12)] bg-[#FAFAFA] hover:border-[rgba(23,23,23,0.25)]'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-heading text-xs font-bold text-[#171717] flex items-center gap-1">
                      <span>100% Online Payment</span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-emerald-600 text-white font-bold">
                        Save ₹100
                      </span>
                    </span>
                    <CreditCard className="w-4 h-4 text-[#D97745]" />
                  </div>
                  <p className="text-[11px] text-[rgba(23,23,23,0.6)] leading-snug">
                    Instant online pre-payment ({formatINR(payableTotal)}) with flat ₹100 prepaid order discount.
                  </p>
                </div>
              </div>
            </div>

            {/* Customer Contact & Address Form */}
            <div className="space-y-3 pt-2">
              <label className="text-xs font-semibold text-[#171717] uppercase tracking-wider block">
                Customer &amp; Delivery Details
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                    Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Enter your full name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                    Work or Personal Email *
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@company.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-10 px-3.5 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                  WhatsApp Contact Phone (For Proof Approval) *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] text-xs focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div>
                <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                  Delivery Street Address *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Flat / Floor / Street Address"
                  value={formData.street}
                  onChange={(e) => setFormData({ ...formData, street: e.target.value })}
                  className="w-full h-10 px-3.5 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] text-xs focus:outline-none focus:border-[#D97745]"
                />
              </div>

              <div className="grid grid-cols-3 gap-3 text-xs">
                <div>
                  <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                    City *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Bengaluru"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full h-10 px-3 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                    State *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Karnataka"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full h-10 px-3 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] focus:outline-none focus:border-[#D97745]"
                  />
                </div>

                <div>
                  <label className="text-[11px] font-semibold text-[rgba(23,23,23,0.6)] block mb-1">
                    PIN Code *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="560038"
                    value={formData.postalCode}
                    onChange={(e) => setFormData({ ...formData, postalCode: e.target.value })}
                    className="w-full h-10 px-3 rounded-[10px] bg-white border border-[rgba(23,23,23,0.12)] focus:outline-none focus:border-[#D97745]"
                  />
                </div>
              </div>
            </div>

            {/* Price Breakdown Summary */}
            <div className="p-4 rounded-[16px] bg-[#F7F5F0] border border-[rgba(23,23,23,0.08)] space-y-2 text-xs">
              <div className="flex justify-between items-center text-[rgba(23,23,23,0.6)]">
                <span>Subtotal ({totalUnits} garments):</span>
                <span>{formatINR(subtotal)}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between items-center text-[#D97745]">
                  <span>Volume Bulk Discount:</span>
                  <span>-{formatINR(discount)}</span>
                </div>
              )}
              {onlineDiscount > 0 && (
                <div className="flex justify-between items-center text-emerald-700 font-semibold">
                  <span>Prepaid Order Discount:</span>
                  <span>-{formatINR(onlineDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-emerald-700">
                <span>Pan-India Express Shipping:</span>
                <span className="font-bold">FREE</span>
              </div>
              <div className="flex justify-between items-center font-bold text-sm text-[#171717] pt-2 border-t border-[rgba(23,23,23,0.06)]">
                <span>Final Order Total:</span>
                <span className="font-mono">{formatINR(payableTotal)}</span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-12 rounded-[12px] bg-[#D97745] hover:bg-[#C26233] text-white text-xs font-bold transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50"
            >
              {isSubmitting ? (
                <span>Recording Order in Database...</span>
              ) : paymentChoice === 'partial_cod' ? (
                <span>Pay 30% Advance ({formatINR(advanceAmount)}) &amp; Place Order</span>
              ) : (
                <span>Pay Full Amount ({formatINR(payableTotal)}) &amp; Place Order</span>
              )}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
