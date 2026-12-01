'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShoppingBag, Layers, Sparkles } from 'lucide-react';
import { DTF_DESIGNS, DtfDesignAsset } from './data';

type RailFilter = 'All' | 'Trending' | 'Anime' | 'Streetwear' | 'For Business';

interface OnTheRailGridProps {
  accentHex: string;
  onAddDesignToCart: (design: DtfDesignAsset) => void;
  onUseInGangSheet: (design: DtfDesignAsset) => void;
}

export default function OnTheRailGrid({
  accentHex,
  onAddDesignToCart,
  onUseInGangSheet,
}: OnTheRailGridProps) {
  const [filter, setFilter] = useState<RailFilter>('All');

  const filteredDesigns =
    filter === 'All' ? DTF_DESIGNS : DTF_DESIGNS.filter((d) => d.category === filter);

  const filters: RailFilter[] = ['All', 'Trending', 'Anime', 'Streetwear', 'For Business'];

  return (
    <section className="py-24 bg-[#0A0A0A] text-[#F5F1E8] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header & Filter Pills */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-14">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF4D00] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              05 // READY-TO-PRESS TRANSFERS
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
              Every Design, On The Rail.
            </h2>
            <p className="text-sm text-[#F5F1E8]/60 mt-2 max-w-xl">
              Best-selling pre-calibrated gang transfers hanging ready for 24-hour dispatch. Hover any sheet to inspect the peel release.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex flex-wrap items-center gap-2">
            {filters.map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  type="button"
                  onClick={() => setFilter(f)}
                  className={`px-4 py-2 rounded-full text-xs font-bold transition-all border cursor-pointer ${
                    active
                      ? 'bg-[#F5F1E8] text-[#0A0A0A] border-[#F5F1E8]'
                      : 'bg-white/5 text-[#F5F1E8]/70 border-white/10 hover:border-white/30 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        {/* Studio Metallic Garment Rail Bar */}
        <div className="relative pt-6">
          {/* Top Metallic Rail Rod */}
          <div className="hidden sm:block w-full h-2.5 rounded-full bg-gradient-to-b from-zinc-400 via-zinc-600 to-zinc-800 shadow-[0_6px_20px_rgba(0,0,0,0.9)] mb-8 relative">
            <div className="absolute -left-2 -top-1 w-4 h-4 rounded-full bg-zinc-300 border-2 border-zinc-700" />
            <div className="absolute -right-2 -top-1 w-4 h-4 rounded-full bg-zinc-300 border-2 border-zinc-700" />
          </div>

          {/* Grid of Hanging Transfer Sheets */}
          <motion.div layout className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <AnimatePresence mode="popLayout">
              {filteredDesigns.map((design) => (
                <motion.div
                  key={design.id}
                  layout
                  initial={{ opacity: 0, scale: 0.94 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.94 }}
                  whileHover={{ y: -12 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                  className="group relative flex flex-col items-center"
                >
                  {/* Hanger Hook / Clip connecting to rail */}
                  <div className="hidden sm:flex flex-col items-center -mt-10 mb-1 z-10 pointer-events-none">
                    <div className="w-1 h-4 bg-gradient-to-b from-zinc-300 to-zinc-600" />
                    <div className="w-10 h-3 rounded-t-md bg-zinc-700 border border-zinc-500 flex items-center justify-center">
                      <div className="w-4 h-0.5 bg-zinc-400 rounded-full" />
                    </div>
                  </div>

                  {/* Transfer Sheet Card */}
                  <div className="w-full rounded-2xl border border-white/12 bg-[#121212] overflow-hidden relative transition-all duration-300 group-hover:border-[#FF4D00]/60 group-hover:shadow-[0_20px_40px_-10px_rgba(255,77,0,0.28)]">
                    {/* Animated Corner Peel Effect on Hover */}
                    <div className="relative h-64 bg-[#0B0B0B] p-6 flex items-center justify-center overflow-hidden">
                      {/* Subtle transparent PET film grid */}
                      <div
                        className="absolute inset-0 opacity-15"
                        style={{
                          backgroundImage:
                            'radial-gradient(circle, rgba(245,241,232,0.35) 1px, transparent 1px)',
                          backgroundSize: '14px 14px',
                        }}
                      />

                      {/* Artwork SVG */}
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.svgMarkup}
                        alt={design.name}
                        className="relative z-10 w-40 h-44 object-contain transition-transform duration-500 group-hover:scale-105"
                      />

                      {/* Animated Peeling Corner Flap */}
                      <div className="absolute top-0 right-0 w-0 h-0 group-hover:w-14 group-hover:h-14 transition-all duration-300 ease-out z-20 pointer-events-none overflow-hidden">
                        <div
                          className="w-14 h-14 shadow-lg transform rotate-45 translate-x-7 -translate-y-7"
                          style={{
                            background: `linear-gradient(135deg, ${design.accentColor} 0%, #F5F1E8 100%)`,
                          }}
                        />
                      </div>

                      {/* Peel Hover Badge */}
                      <div className="absolute top-3 left-3 z-20 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                        <span className="px-2.5 py-1 rounded-full bg-black/80 border border-white/20 text-[9px] font-mono font-bold uppercase tracking-widest text-[#FF4D00]">
                          HOT PEEL READY
                        </span>
                      </div>
                    </div>

                    {/* Card Details */}
                    <div className="p-4 border-t border-white/10 bg-[#141414]">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-[#F5F1E8]/50">
                            {design.category} · {design.sizeLabel}
                          </div>
                          <h3 className="text-base font-bold text-[#F5F1E8] truncate mt-0.5">
                            {design.name}
                          </h3>
                        </div>
                        <span className="text-base font-black font-mono text-[#FF4D00] shrink-0">
                          ₹{design.priceInr}
                        </span>
                      </div>

                      {/* Action Buttons */}
                      <div className="mt-4 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onAddDesignToCart(design)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold text-white flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                          style={{ backgroundColor: accentHex }}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          Add to Cart
                        </button>
                        <button
                          type="button"
                          onClick={() => onUseInGangSheet(design)}
                          title="Add onto 22x36 Gang Sheet"
                          className="p-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[#F5F1E8] transition-colors cursor-pointer"
                        >
                          <Layers className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
