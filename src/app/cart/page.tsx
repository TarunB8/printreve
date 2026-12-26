'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ShoppingBag,
  Trash2,
  Plus,
  Minus,
  ArrowRight,
  ArrowLeft,
  Sparkles,
  ShieldCheck,
  Wallet,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
  Loader2,
  MapPin,
} from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { useAuth } from '@/context/AuthContext';
import { formatINR } from '@/lib/utils';
import { getAuthHeaders } from '@/lib/supabase';
import { cartEditHref } from '@/lib/cart-edit';

export default function CartPage() {
  const router = useRouter();
  const { user, profile, openAuthModal } = useAuth();
  const {
    items,
    totalCount,
    subtotal,
    discount,
    shippingFee,
    totalAmount,
    updateQuantity,
    removeItem,
    clearCart,
    isLoading: cartLoading,
  } = useCart();

  // Customer Wallet State
  const [walletBalance, setWalletBalance] = useState<number | null>(null);
  const [loadingWallet, setLoadingWallet] = useState(false);

  // Saved Addresses State
  const [savedAddresses, setSavedAddresses] = useState<any[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string>('');
  const [loadingAddresses, setLoadingAddresses] = useState(false);

  // Validation State for Handoff
  const [validating, setValidating] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  // Load wallet balance & saved addresses if user is logged in
  useEffect(() => {
    if (!user) {
      setWalletBalance(null);
      setSavedAddresses([]);
      setSelectedAddressId('');
      return;
    }

    async function fetchWallet() {
      setLoadingWallet(true);
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch(`/api/customer/wallet?userId=${user?.id}`, { headers: authHeaders });
        const data = await res.json();
        if (data.success && data.wallet) {
          setWalletBalance(Number(data.wallet.balance) || 0);
        }
      } catch (err) {
        console.warn('Wallet load note:', err);
      } finally {
        setLoadingWallet(false);
      }
    }

    async function fetchAddresses() {
      setLoadingAddresses(true);
      try {
        const authHeaders = await getAuthHeaders();
        const res = await fetch('/api/customer/addresses', { headers: authHeaders });
        const data = await res.json();
        if (data.success && Array.isArray(data.addresses) && data.addresses.length > 0) {
          setSavedAddresses(data.addresses);
          const def = data.addresses.find((a: any) => a.is_default) || data.addresses[0];
          setSelectedAddressId(def.id);
        } else {
          setSavedAddresses([]);
          setSelectedAddressId('');
        }
      } catch (err) {
        console.warn('Saved addresses load note:', err);
      } finally {
        setLoadingAddresses(false);
      }
    }

    fetchWallet();
    fetchAddresses();
  }, [user]);

  // Proceed to Order Handoff Handler
  const handleProceedToOrder = async () => {
    setValidationError(null);

    if (items.length === 0) return;

    if (!user) {
      openAuthModal('signin');
      return;
    }

    setValidating(true);

    try {
      // 1. Validate cart items and prices on server
      const res = await fetch('/api/cart/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...await getAuthHeaders() },
        body: JSON.stringify({
          userId: user.id,
          items,
        }),
      });

      const data = await res.json();
      if (!data.success) {
        throw new Error(data.error || 'Cart validation failed. Please check product availability.');
      }

      // 2. Submit Order to Supabase Database
      const selectedSaved = savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0];
      const resolvedAddress = selectedSaved
        ? {
            fullName: selectedSaved.full_name,
            phone: selectedSaved.phone,
            street: [selectedSaved.address_line1, selectedSaved.address_line2].filter(Boolean).join(', '),
            city: selectedSaved.city,
            state: selectedSaved.state,
            postalCode: selectedSaved.postal_code,
            country: selectedSaved.country || 'India',
          }
        : profile?.shipping_address || {};

      const authHeaders = await getAuthHeaders();
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          customerId: user.id,
          customerName: selectedSaved?.full_name || profile?.full_name || user.user_metadata?.full_name || 'Valued Customer',
          customerEmail: user.email,
          customerPhone: selectedSaved?.phone || profile?.phone || '',
          shippingAddress: resolvedAddress,
          items,
          totalAmount: totalAmount,
          paymentMethod: 'partial_cod',
          workflowType: 'approval_first',
          advancePercentage: 30,
        }),
      });

      const orderData = await orderRes.json();
      if (!orderData.success) {
        throw new Error(orderData.error || 'Failed to submit order. Please retry.');
      }

      // Clear customer cart upon confirmed order registration
      clearCart();

      // Navigate to customer order tracking page
      router.push(`/account/orders/${orderData.orderId || orderData.orderNumber}`);
    } catch (err: any) {
      setValidationError(err.message || 'Error preparing order handoff.');
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="w-full min-h-[85vh] bg-[#F7F5F0] py-8 sm:py-12 font-sans text-slate-900">
      <div className="max-w-[1240px] mx-auto px-4 sm:px-6">
        {/* Breadcrumb Header */}
        <div className="flex items-center justify-between pb-6 mb-6 border-b border-slate-200">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
              <span>/</span>
              <span className="font-semibold text-slate-800">Shopping Cart</span>
            </div>
            <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight flex items-center gap-2.5">
              Your Shopping Cart
              <span className="px-2.5 py-0.5 rounded-full bg-slate-900 text-white text-xs font-semibold">
                {totalCount} {totalCount === 1 ? 'item' : 'items'}
              </span>
            </h1>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={clearCart}
              className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear Cart
            </button>
          )}
        </div>

        {/* Validation Error Banner */}
        {validationError && (
          <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div className="leading-relaxed">
              <span className="font-bold">Validation Notice: </span>
              {validationError}
            </div>
          </div>
        )}

        {/* =================================================================== */}
        {/* EMPTY CART STATE                                                    */}
        {/* =================================================================== */}
        {items.length === 0 ? (
          <div className="bg-white rounded-3xl border border-slate-200/80 p-12 sm:p-16 text-center max-w-xl mx-auto shadow-xs my-8">
            <div className="w-16 h-16 rounded-3xl bg-amber-50 text-[#D97745] flex items-center justify-center mx-auto mb-4">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <h2 className="font-heading text-xl font-bold text-slate-900 mb-2">
              Your Shopping Cart is Empty
            </h2>
            <p className="text-xs text-slate-500 mb-8 max-w-md mx-auto leading-relaxed">
              Explore our catalogue of premium heavyweight apparel, launch the interactive 3D customization studio, or submit a bulk production batch.
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
              <Link
                href="/shop"
                className="w-full sm:w-auto px-6 h-11 rounded-xl bg-[#171717] hover:bg-slate-800 text-white text-xs font-bold flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                Browse Catalogue <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                href="/studio"
                className="w-full sm:w-auto px-6 h-11 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 text-xs font-bold flex items-center justify-center gap-2 transition-colors"
              >
                <Sparkles className="w-4 h-4 text-[#D97745]" /> Open 3D Studio
              </Link>
            </div>
          </div>
        ) : (
          /* =================================================================== */
          /* ACTIVE CART 2-COLUMN GRID                                           */
          /* =================================================================== */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* LEFT COLUMN: ITEM CARDS (8 Cols) */}
            <div className="lg:col-span-8 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-white rounded-3xl border border-slate-200/80 p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 transition-shadow hover:shadow-sm"
                >
                  {/* Thumbnail & Specs */}
                  <div className="flex items-start gap-4">
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl bg-[#FAF9F5] border border-slate-200/80 flex items-center justify-center relative overflow-hidden shrink-0">
                      {item.customDetails?.previewUrl ? (
                        <img
                          src={item.customDetails.previewUrl}
                          alt={item.name}
                          className="w-full h-full object-contain p-1"
                        />
                      ) : item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-contain p-1"
                        />
                      ) : (
                        <ShoppingBag className="w-8 h-8 text-slate-300" />
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-700">
                          {item.type === 'custom_apparel' || item.type === 'custom_tshirt'
                            ? 'Custom 3D Garment'
                            : item.type === 'bulk_batch'
                            ? 'Bulk Merch Batch'
                            : 'Standard Apparel'}
                        </span>
                      </div>

                      <h3 className="font-heading text-sm sm:text-base font-bold text-slate-900 leading-snug">
                        {item.name}
                      </h3>
                      {cartEditHref(item) ? (
                        <Link className="text-xs font-semibold text-orange-700 underline" href={cartEditHref(item)!}>Edit choices</Link>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600">
                        {item.selectedColor && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">Color:</span>
                            <span className="font-semibold text-slate-800">{item.selectedColor}</span>
                          </div>
                        )}
                        {item.selectedSize && (
                          <div className="flex items-center gap-1.5">
                            <span className="text-slate-400">• Size:</span>
                            <span className="font-semibold text-slate-800">{item.selectedSize}</span>
                          </div>
                        )}
                      </div>

                      {/* Custom Print Details */}
                      {item.customDetails && (
                        <div className="text-[11px] text-slate-500 pt-0.5 space-y-0.5">
                          {item.customDetails.frontDesign?.printTechnique && (
                            <div>
                              Technique:{' '}
                              <span className="font-semibold text-slate-700 uppercase">
                                {item.customDetails.frontDesign.printTechnique}
                              </span>
                            </div>
                          )}
                          {item.customDetails.frontDesign?.text && (
                            <div className="truncate max-w-xs">
                              Text: &ldquo;{item.customDetails.frontDesign.text}&rdquo;
                            </div>
                          )}
                        </div>
                      )}

                      {/* Bulk Matrix Row Count */}
                      {item.bulkMatrixDetails && (
                        <div className="text-[11px] text-slate-500 pt-0.5">
                          Size Split:{' '}
                          <span className="font-semibold text-slate-700">
                            {item.bulkMatrixDetails.rows.length} size-color rows
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quantity Controls & Price */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-4 sm:pt-0 border-t sm:border-t-0 border-slate-100 gap-4">
                    <div className="text-left sm:text-right">
                      <div className="text-xs text-slate-400 font-medium">Unit Price</div>
                      <div className="text-sm font-bold text-slate-900">{formatINR(item.price)}</div>
                    </div>

                    <div className="flex items-center gap-3">
                      <div className="flex items-center border border-slate-200 rounded-xl bg-[#FAF9F5] p-0.5">
                        <button
                          type="button"
                          aria-label="Decrease quantity"
                          disabled={(item.bulkMatrixDetails?.rows.length || 0) > 1}
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="w-8 h-8 rounded-lg hover:bg-white text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span className="w-10 text-center font-mono text-xs font-bold text-slate-900">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label="Increase quantity"
                          disabled={(item.bulkMatrixDetails?.rows.length || 0) > 1}
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="w-8 h-8 rounded-lg hover:bg-white text-slate-600 flex items-center justify-center transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        title="Remove item"
                        className="w-8 h-8 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="text-right hidden sm:block">
                      <div className="text-xs text-slate-400">Line Total</div>
                      <div className="font-heading font-black text-base text-slate-900">
                        {formatINR(item.price * item.quantity)}
                      </div>
                    </div>
                  </div>
                </div>
              ))}

              <div className="pt-4 flex items-center justify-between">
                <Link
                  href="/shop"
                  className="inline-flex items-center gap-2 text-xs font-bold text-[#D97745] hover:underline"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Continue Shopping
                </Link>
                <Link
                  href="/bulk-orders"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 hover:underline"
                >
                  Need 100+ Pieces? Go to Bulk Merch Desk &rarr;
                </Link>
              </div>
            </div>

            {/* RIGHT COLUMN: FINANCIAL & WALLET SUMMARY (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              {/* Order Summary Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
                <h2 className="font-heading text-lg font-bold text-slate-900 pb-3 border-b border-slate-100">
                  Order Summary
                </h2>

                <div className="space-y-2.5 text-xs">
                  <div className="flex justify-between text-slate-600">
                    <span>Subtotal ({totalCount} items):</span>
                    <span className="font-bold text-slate-900">{formatINR(subtotal)}</span>
                  </div>

                  {discount > 0 && (
                    <div className="flex justify-between text-emerald-600 font-semibold">
                      <span>Volume Bulk Discount:</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}

                  <div className="flex justify-between text-slate-600">
                    <span>Estimated Shipping:</span>
                    <span className="font-bold">{formatINR(shippingFee)}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100">
                  <div className="flex justify-between items-baseline mb-1">
                    <span className="font-heading text-sm font-bold text-slate-900">Estimated Total:</span>
                    <span className="font-heading text-2xl font-black text-[#D97745]">
                      {formatINR(totalAmount)}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">Volume pricing is included in unit prices. Tax is not calculated separately here.</p>
                </div>

                {user && (
                  <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/70 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#D97745]" />
                        Delivery Address
                      </span>
                      <Link href="/account?tab=addresses" className="text-[11px] font-bold text-[#D97745] hover:underline">
                        Manage
                      </Link>
                    </div>
                    {loadingAddresses ? (
                      <p className="text-[11px] text-slate-500">Loading saved addresses...</p>
                    ) : savedAddresses.length > 0 ? (
                      <div className="space-y-1.5">
                        <select
                          value={selectedAddressId}
                          onChange={(e) => setSelectedAddressId(e.target.value)}
                          className="w-full h-9 px-2.5 rounded-xl bg-white border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:border-[#D97745]"
                        >
                          {savedAddresses.map((addr) => (
                            <option key={addr.id} value={addr.id}>
                              {addr.is_default ? '★ ' : ''}
                              {addr.full_name} — {addr.address_line1}, {addr.city} ({addr.postal_code})
                            </option>
                          ))}
                        </select>
                        {(() => {
                          const activeAddr = savedAddresses.find((a) => a.id === selectedAddressId) || savedAddresses[0];
                          return activeAddr ? (
                            <p className="text-[11px] text-slate-500 leading-relaxed">
                              {[activeAddr.address_line1, activeAddr.address_line2, activeAddr.city, activeAddr.state, activeAddr.postal_code]
                                .filter(Boolean)
                                .join(', ')}
                            </p>
                          ) : null;
                        })()}
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500">
                        No saved addresses yet.{' '}
                        <Link href="/account?tab=addresses" className="font-semibold text-[#D97745] hover:underline">
                          Add one in My Addresses
                        </Link>
                      </p>
                    )}
                  </div>
                )}

                <button
                  type="button"
                  disabled={validating}
                  onClick={handleProceedToOrder}
                  className="w-full h-12 rounded-2xl bg-[#171717] hover:bg-slate-800 disabled:opacity-60 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-sm transition-colors cursor-pointer"
                >
                  {validating ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Verifying Availability...
                    </>
                  ) : (
                    <>
                      Proceed to Order <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </div>

              {/* Wallet Integration Overview Card */}
              <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-xl bg-slate-900 text-white flex items-center justify-center">
                      <Wallet className="w-4 h-4 text-[#D97745]" />
                    </div>
                    <div>
                      <h3 className="font-heading text-xs font-bold text-slate-900">Customer Wallet</h3>
                      <p className="text-[10px] text-slate-500">Available Account Credit</p>
                    </div>
                  </div>

                  {user && walletBalance !== null ? (
                    <div className="text-right">
                      <div className="font-mono text-sm font-extrabold text-slate-900">
                        {formatINR(walletBalance)}
                      </div>
                      <span className="text-[10px] font-semibold text-emerald-700">Active</span>
                    </div>
                  ) : (
                    <Link
                      href="/login?redirect=/cart"
                      className="text-xs font-bold text-[#D97745] hover:underline"
                    >
                      Sign In
                    </Link>
                  )}
                </div>

                <div className="p-3 bg-[#FAF9F5] border border-slate-200/70 rounded-xl text-[11px] text-slate-600 leading-relaxed">
                  {user && walletBalance !== null ? (
                    walletBalance >= totalAmount ? (
                      <span className="text-emerald-800 font-medium">
                        ✓ Your available wallet balance (<strong>{formatINR(walletBalance)}</strong>) is sufficient to cover this entire order during checkout.
                      </span>
                    ) : walletBalance > 0 ? (
                      <span>
                        Your wallet balance of <strong>{formatINR(walletBalance)}</strong> can be applied towards this order, with the remaining balance payable via UPI / Cards.
                      </span>
                    ) : (
                      <span>
                        Your current wallet balance is ₹0. You can top up your wallet in your <Link href="/account" className="font-bold underline">Account</Link> or pay directly during checkout.
                      </span>
                    )
                  ) : (
                    <span>
                      Sign in to your customer account to utilize your saved wallet credits for full or partial order payment.
                    </span>
                  )}
                </div>

                <p className="text-[10px] text-slate-400 italic">
                  Note: Wallet funds are never deducted when items are in your cart. Deduction occurs only upon final confirmed order authorization.
                </p>
              </div>

              {/* Quality & Security Assurance */}
              <div className="p-4 rounded-2xl bg-white border border-slate-200/80 text-xs text-slate-600 space-y-2">
                <div className="flex items-center gap-2 font-bold text-slate-900">
                  <ShieldCheck className="w-4 h-4 text-[#D97745]" />
                  <span>Printreve Assurance</span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed">
                  Custom artwork is reviewed through the proof workflow before production. Proof timing depends on the studio review.
                </p>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
