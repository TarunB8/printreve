'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Check, Calculator, ShoppingBag, MessageCircle, Layers } from 'lucide-react';
import { BULK_TIERS, BulkTierSpec } from './data';
import { formatINR } from '@/lib/utils';

interface BulkCollectionProps {
  accentHex: string;
  onAddBulkToCart: (sheets: number, filmType: string, unitPrice: number) => void;
}

export default function BulkCollection({ accentHex, onAddBulkToCart }: BulkCollectionProps) {
  const [customSheets, setCustomSheets] = useState<number>(50);
  const [filmType, setFilmType] = useState<'Hot Peel' | 'Cold Peel' | 'UV DTF'>('Hot Peel');

  // Dynamic slab price calculation
  const baseUnitPrice =
    customSheets >= 200
      ? 279
      : customSheets >= 50
      ? 349
      : customSheets >= 10
      ? 429
      : 499;

  const filmAdder = filmType === 'UV DTF' ? 120 : filmType === 'Cold Peel' ? 40 : 0;
  const finalSheetPrice = baseUnitPrice + filmAdder;
  const totalBulkPrice = finalSheetPrice * customSheets;
  const standardCost = (499 + filmAdder) * customSheets;
  const totalSavings = Math.max(0, standardCost - totalBulkPrice);

  const handleSelectTier = (tier: BulkTierSpec) => {
    setCustomSheets(tier.sheets);
  };

  const whatsappText = encodeURIComponent(
    `Hi PrintReve / INKWEAVE Team! I want to place a Bulk DTF Gang Sheet order:\n- Quantity: ${customSheets} sheets (22"x36")\n- Film Type: ${filmType}\n- Estimated Rate: ₹${finalSheetPrice}/sheet\n- Total: ₹${totalBulkPrice}`
  );

  return (
    <section className="py-24 bg-[#0A0A0A] text-[#F5F1E8] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="mb-14">
          <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#2E5BFF] flex items-center gap-2">
            <Layers className="w-3.5 h-3.5" />
            07 // BRANDS & APPAREL FACTORIES
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
            The Bulk Collection.
          </h2>
          <p className="text-sm text-[#F5F1E8]/60 mt-2 max-w-xl">
            Scale your clothing label with wholesale 22&quot; × 36&quot; gang sheet pricing, GST invoicing, and priority 24-hour press runs.
          </p>
        </div>

        {/* 3 Tier Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {BULK_TIERS.map((tier) => {
            const isActive = customSheets === tier.sheets;
            return (
              <motion.div
                key={tier.id}
                whileHover={{ y: -6 }}
                onClick={() => handleSelectTier(tier)}
                className={`rounded-3xl p-6 border transition-all cursor-pointer flex flex-col justify-between ${
                  isActive
                    ? 'bg-white/[0.08] border-[#FF4D00] shadow-2xl'
                    : 'bg-[#121212] border-white/10 hover:border-white/25'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span
                      className="px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase"
                      style={{
                        backgroundColor: `${tier.accent}20`,
                        color: tier.accent,
                      }}
                    >
                      {tier.badge}
                    </span>
                    <span className="text-xs font-mono text-emerald-400 font-bold">
                      SAVE {tier.savingsPercent}%
                    </span>
                  </div>

                  <h3 className="text-2xl font-black">{tier.name}</h3>
                  <div className="text-xs font-mono text-[#F5F1E8]/55 mt-1">
                    {tier.sheets} Gang Sheets (22&quot; × 36&quot;)
                  </div>

                  <div className="mt-5 flex items-baseline gap-1.5">
                    <span className="text-4xl font-black font-mono text-[#F5F1E8]">
                      ₹{tier.pricePerSheet}
                    </span>
                    <span className="text-xs text-[#F5F1E8]/50">/ sheet</span>
                  </div>

                  <ul className="mt-6 space-y-2.5 text-xs text-[#F5F1E8]/75">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 shrink-0" style={{ color: tier.accent }} />
                        <span>{perk}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectTier(tier);
                  }}
                  className="mt-6 w-full py-3 rounded-xl border border-white/15 bg-white/5 hover:bg-white/15 text-xs font-bold transition-colors cursor-pointer"
                >
                  Select {tier.sheets} Sheets
                </button>
              </motion.div>
            );
          })}
        </div>

        {/* Interactive Bulk Pricing Calculator */}
        <div className="rounded-3xl border border-white/15 bg-[#121212] p-6 sm:p-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex items-center gap-2 text-sm font-bold text-[#F5F1E8]">
                <Calculator className="w-4 h-4 text-[#FF4D00]" />
                <span>Live Bulk Pricing Calculator</span>
              </div>

              {/* Quantity Slider */}
              <div>
                <div className="flex items-center justify-between text-xs mb-2">
                  <span className="text-[#F5F1E8]/70 font-mono uppercase">Sheet Volume</span>
                  <span className="text-lg font-black font-mono text-[#FF4D00]">
                    {customSheets} Sheets
                  </span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="300"
                  step="5"
                  value={customSheets}
                  onChange={(e) => setCustomSheets(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF4D00]"
                />
                <div className="flex justify-between text-[10px] font-mono text-[#F5F1E8]/40 mt-1.5">
                  <span>5 Sheets</span>
                  <span>50 Sheets (Studio)</span>
                  <span>200+ Sheets (Factory)</span>
                </div>
              </div>

              {/* Film Selector */}
              <div>
                <div className="text-xs text-[#F5F1E8]/70 font-mono uppercase mb-2">
                  Film Specification
                </div>
                <div className="flex flex-wrap gap-2">
                  {(['Hot Peel', 'Cold Peel', 'UV DTF'] as const).map((ft) => (
                    <button
                      key={ft}
                      type="button"
                      onClick={() => setFilmType(ft)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                        filmType === ft
                          ? 'bg-[#F5F1E8] text-[#0A0A0A] border-[#F5F1E8]'
                          : 'bg-white/5 text-[#F5F1E8]/70 border-white/10 hover:border-white/30'
                      }`}
                    >
                      {ft}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right Total Summary Box */}
            <div className="lg:col-span-5 rounded-2xl bg-[#0A0A0A] border border-white/10 p-6 space-y-4">
              <div className="flex justify-between text-xs text-[#F5F1E8]/60">
                <span>Unit Rate ({filmType}):</span>
                <span className="font-mono font-bold text-[#F5F1E8]">₹{finalSheetPrice} / sheet</span>
              </div>
              <div className="flex justify-between text-xs text-emerald-400">
                <span>Volume Savings:</span>
                <span className="font-mono font-bold">-{formatINR(totalSavings)}</span>
              </div>
              <div className="h-[1px] bg-white/10" />
              <div className="flex justify-between items-baseline">
                <span className="text-xs font-mono uppercase text-[#F5F1E8]/70">Total Estimate</span>
                <span className="text-3xl font-black font-mono text-[#FF4D00]">
                  {formatINR(totalBulkPrice)}
                </span>
              </div>

              <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={() => onAddBulkToCart(customSheets, filmType, finalSheetPrice)}
                  className="flex-1 py-3 px-4 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-2 cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                >
                  <ShoppingBag className="w-4 h-4" />
                  Add Bulk Pack to Cart
                </button>
                <a
                  href={`https://wa.me/919999999999?text=${whatsappText}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="py-3 px-4 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  WhatsApp
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
