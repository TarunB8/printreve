'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { X, Trash2, ArrowRight, Check } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import { formatINR } from '@/lib/utils';
import CheckoutModal from './CheckoutModal';

export default function CartDrawer() {
  const { items, isOpen, closeCart, removeItem, updateQuantity, subtotal, discount, totalAmount } = useCart();
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);

  if (!isOpen) return null;

  const totalUnits = items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div className="fixed inset-0 z-50 overflow-hidden animate-in fade-in duration-150">
      {/* Backdrop */}
      <div
        onClick={closeCart}
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px] transition-opacity"
      />

      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-[460px] bg-white border-l border-[rgba(17,24,39,0.11)] text-[#111827] flex flex-col shadow-2xl">
          {/* Header */}
          <div className="h-16 px-6 border-b border-[rgba(17,24,39,0.08)] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="font-heading text-lg font-bold text-[#111827]">Cart</h2>
              <span className="text-[13px] text-[rgba(17,24,39,0.56)] font-normal">
                {totalUnits} {totalUnits === 1 ? 'unit' : 'units'}
              </span>
            </div>
            <button
              onClick={closeCart}
              className="w-8 h-8 rounded-lg hover:bg-black/5 flex items-center justify-center text-[rgba(17,24,39,0.6)] hover:text-[#111827] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Cart Items List */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center space-y-3 py-16">
                <div className="w-12 h-12 rounded-full bg-[rgba(17,24,39,0.05)] flex items-center justify-center text-[rgba(17,24,39,0.4)]">
                  <X className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-[15px] font-bold text-[#111827]">Your cart is empty</h3>
                  <p className="text-[12.5px] text-[rgba(17,24,39,0.56)] mt-1">
                    Add standard products or design a custom tee in our 3D Studio.
                  </p>
                </div>
                <Link
                  href="/studio"
                  onClick={closeCart}
                  className="mt-2 h-9 px-4 rounded-[8px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[12.5px] font-semibold transition-colors flex items-center gap-1.5"
                >
                  Start Designing
                </Link>
              </div>
            ) : (
              items.map((item) => {
                const isCustom = item.type === 'custom_apparel' || item.type === 'custom_tshirt';
                const lineGross = item.price * item.quantity;
                const lineDiscount = isCustom && totalUnits >= 10 ? lineGross * (totalUnits >= 25 ? 0.25 : 0.15) : 0;
                const lineTotal = lineGross - lineDiscount;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-[14px] bg-[#FAFAFA] border border-[rgba(17,24,39,0.08)] space-y-3"
                  >
                    <div className="flex gap-3">
                      <div className="relative w-14 h-14 rounded-[10px] bg-white border border-[rgba(17,24,39,0.08)] overflow-hidden shrink-0 flex items-center justify-center p-1">
                        <Image
                          src={item.image}
                          alt={item.name}
                          width={48}
                          height={48}
                          className="object-contain"
                        />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between">
                          <div>
                            <h4 className="text-[13.5px] font-bold text-[#111827] truncate">
                              {item.name}
                            </h4>
                            <p className="text-[11.5px] text-[rgba(17,24,39,0.56)]">
                              {isCustom ? `${item.customDetails?.fit === 'classic' ? 'Classic 180 GSM' : 'Oversized 240 GSM'} · ${item.selectedColor} · ${item.selectedSize}` : `${item.selectedColor} / ${item.selectedSize}`}
                            </p>
                          </div>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="text-[rgba(17,24,39,0.4)] hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {/* Custom zones or multi-size summary */}
                        {item.bulkMatrixDetails?.sizeBreakdown && (
                          <div className="mt-1.5 text-[11px] text-[#6B7280] font-mono">
                            Sizes:{' '}
                            {Object.entries(item.bulkMatrixDetails.sizeBreakdown)
                              .map(([sz, q]) => `${sz}×${q}`)
                              .join(', ')}
                          </div>
                        )}
                        {isCustom && item.customDetails && (
                          <div className="mt-1.5 text-[11px] text-[rgba(17,24,39,0.7)] space-y-0.5">
                            {item.customDetails.placementMode ? (
                              <div className="flex items-center gap-1 font-medium text-emerald-800 capitalize">
                                <span>Print: {item.customDetails.placementMode.replace(/_/g, ' ')}</span>
                                <Check className="w-3 h-3 text-emerald-600" />
                              </div>
                            ) : (
                              <div className="flex items-center gap-1 font-medium text-emerald-800">
                                <span>Custom Print Configured</span>
                                <Check className="w-3 h-3 text-emerald-600" />
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Pricing, Quantity & Discount */}
                    <div className="pt-2 border-t border-[rgba(17,24,39,0.06)] flex items-center justify-between text-[12px]">
                      <div>
                        <span className="text-[rgba(17,24,39,0.7)]">
                          ₹{item.price.toFixed(2)} / unit
                        </span>
                        <div className="text-[11px] text-[#EA580C] font-medium">
                          {lineDiscount > 0 ? `${totalUnits >= 25 ? '25%' : '15%'} off −${formatINR(lineDiscount)}` : 'No bulk discount'}
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1.5 border border-[rgba(17,24,39,0.12)] rounded-[6px] bg-white p-0.5">
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="w-5 h-5 rounded flex items-center justify-center text-xs font-semibold hover:bg-black/5"
                          >
                            −
                          </button>
                          <span className="font-mono text-[12px] font-semibold text-[#111827] w-5 text-center">
                            {item.quantity}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="w-5 h-5 rounded flex items-center justify-center text-xs font-semibold hover:bg-black/5"
                          >
                            +
                          </button>
                        </div>

                        <div className="text-right">
                          <span className="text-[11px] text-[rgba(17,24,39,0.5)] block">Line total</span>
                          <span className="font-heading font-bold text-[13.5px] text-[#111827]">
                            {formatINR(lineTotal)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Bottom Summary & Checkout */}
          {items.length > 0 && (
            <div className="p-6 border-t border-[rgba(17,24,39,0.08)] bg-white space-y-4">
              {/* Tier status indicator */}
              <div className="space-y-1 text-[11.5px]">
                <div className={`flex items-center justify-between p-1.5 rounded-[6px] ${totalUnits >= 10 && totalUnits < 25 ? 'bg-orange-50 text-[#EA580C] font-semibold' : 'text-[rgba(17,24,39,0.6)]'}`}>
                  <span>10+ units · 15% off</span>
                  {totalUnits >= 10 && <Check className="w-3.5 h-3.5" />}
                </div>
                <div className={`flex items-center justify-between p-1.5 rounded-[6px] ${totalUnits >= 25 ? 'bg-orange-50 text-[#EA580C] font-semibold' : 'text-[rgba(17,24,39,0.6)]'}`}>
                  <span>25+ units · 25% off</span>
                  {totalUnits >= 25 && <Check className="w-3.5 h-3.5" />}
                </div>
              </div>

              {/* Totals */}
              <div className="pt-2 border-t border-[rgba(17,24,39,0.08)] space-y-1.5 text-[12.5px]">
                <div className="flex justify-between text-[rgba(17,24,39,0.7)]">
                  <span>Subtotal</span>
                  <span>{formatINR(subtotal)}</span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-[#EA580C] font-medium">
                    <span>Bulk discount</span>
                    <span>−{formatINR(discount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[rgba(17,24,39,0.08)] flex justify-between items-baseline">
                  <div>
                    <span className="font-heading text-base font-bold text-[#111827] block">Total</span>
                    <span className="text-[10.5px] text-[rgba(17,24,39,0.5)]">Prices in INR, inclusive of taxes</span>
                  </div>
                  <span className="font-heading text-2xl font-black text-[#111827]">
                    {formatINR(totalAmount)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsCheckoutOpen(true)}
                className="w-full h-12 rounded-[10px] bg-[#EA580C] hover:bg-[#C2410C] text-white text-[14px] font-semibold shadow-sm transition-all flex items-center justify-center gap-2"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={closeCart}
                className="w-full text-center text-[12.5px] text-[rgba(17,24,39,0.6)] hover:text-[#111827] transition-colors"
              >
                Continue shopping
              </button>
            </div>
          )}
        </div>
      </div>

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
      />
    </div>
  );
}
