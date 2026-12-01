'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Package, Play, Volume2, Sparkles } from 'lucide-react';

interface FeelThePeelProps {
  accentHex: string;
  onOrderSamplePack: () => void;
}

export default function FeelThePeel({ accentHex, onOrderSamplePack }: FeelThePeelProps) {
  const [peelProgress, setPeelProgress] = useState(38);

  return (
    <section className="relative py-28 bg-[#070707] text-[#F5F1E8] border-t border-white/10 overflow-hidden">
      {/* Macro Studio Background */}
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=1800&q=80"
          alt="Close-up DTF transfer peel"
          className="w-full h-full object-cover opacity-20 scale-105"
        />
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(180deg, #0A0A0A 0%, rgba(10,10,10,0.65) 50%, #0A0A0A 100%)`,
          }}
        />
      </div>

      <div className="relative z-10 max-w-6xl mx-auto px-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Interactive ASMR Peel Card */}
          <div className="lg:col-span-6">
            <div className="relative rounded-3xl overflow-hidden border border-white/15 bg-[#121212] p-6 shadow-2xl">
              <div className="flex items-center justify-between mb-4">
                <span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-widest text-[#FF4D00]">
                  <Volume2 className="w-3.5 h-3.5 animate-pulse" />
                  ASMR MACRO // 160°C HOT PEEL
                </span>
                <span className="text-[10px] font-mono text-[#F5F1E8]/50">00:14 / 4K</span>
              </div>

              {/* Interactive Peel Simulation Box */}
              <div className="relative h-72 rounded-2xl overflow-hidden bg-[#171717] border border-white/10 flex items-center justify-center">
                {/* Base Shirt Print */}
                <div className="text-center px-6">
                  <div className="text-3xl sm:text-4xl font-black tracking-tighter text-[#F5F1E8]">
                    INKWEAVE
                  </div>
                  <div className="text-xs font-mono tracking-[0.35em] text-[#FF4D00] mt-1">
                    MATTE SOFT-HAND
                  </div>
                </div>

                {/* Translucent PET Carrier Film Layer peeling off based on slider */}
                <motion.div
                  className="absolute inset-y-0 right-0 bg-gradient-to-l from-white/25 via-white/10 to-transparent backdrop-blur-[2px] border-l-2 flex items-center justify-start pl-3"
                  style={{
                    width: `${100 - peelProgress}%`,
                    borderColor: accentHex,
                    boxShadow: `-12px 0 30px ${accentHex}50`,
                  }}
                >
                  <span className="px-2 py-1 rounded bg-black/80 text-[9px] font-mono text-white uppercase tracking-widest -rotate-90 origin-left whitespace-nowrap">
                    PET CARRIER FILM
                  </span>
                </motion.div>

                <div className="absolute bottom-3 left-3 px-3 py-1 rounded-full bg-black/70 border border-white/15 text-[10px] font-mono text-[#F5F1E8]/80 flex items-center gap-1.5">
                  <Play className="w-3 h-3 text-[#FF4D00]" />
                  Drag slider to simulate peel
                </div>
              </div>

              {/* Peel Slider */}
              <div className="mt-4">
                <div className="flex justify-between text-[11px] font-mono text-[#F5F1E8]/60 mb-1.5">
                  <span>PRESSED</span>
                  <span style={{ color: accentHex }}>{peelProgress}% PEELED</span>
                  <span>CLEAN RELEASE</span>
                </div>
                <input
                  type="range"
                  min="5"
                  max="95"
                  value={peelProgress}
                  onChange={(e) => setPeelProgress(Number(e.target.value))}
                  className="w-full h-2 bg-white/10 rounded-lg appearance-none cursor-pointer accent-[#FF4D00]"
                />
              </div>
            </div>
          </div>

          {/* Right: Headline & Sample Pack CTA */}
          <div className="lg:col-span-6 space-y-6">
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF4D00] flex items-center gap-2">
              <Flame className="w-3.5 h-3.5" />
              06 // ZERO RESIDUE. ZERO WEEDING.
            </span>
            <h2 className="text-4xl sm:text-6xl font-black tracking-tight leading-[0.95]">
              That Satisfying Peel.
            </h2>
            <p className="text-base text-[#F5F1E8]/70 leading-relaxed">
              Press for 12 seconds at 160°C, wait 3 seconds, and rip the carrier film clean. What stays behind is a breathable, ultra-stretchy ink layer that feels like it was woven into the cotton.
            </p>

            <div className="grid grid-cols-3 gap-3 pt-2">
              {[
                { k: 'TEMP', v: '160°C' },
                { k: 'TIME', v: '12 SEC' },
                { k: 'PRESSURE', v: 'MEDIUM' },
              ].map((spec) => (
                <div
                  key={spec.k}
                  className="p-3 rounded-2xl bg-white/5 border border-white/10 text-center"
                >
                  <div className="text-[10px] font-mono text-[#F5F1E8]/50">{spec.k}</div>
                  <div className="text-sm font-black text-[#F5F1E8] mt-0.5">{spec.v}</div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <motion.button
                type="button"
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
                onClick={onOrderSamplePack}
                className="px-8 py-4 rounded-full text-white font-bold text-sm tracking-wide inline-flex items-center gap-3 shadow-2xl cursor-pointer"
                style={{
                  background: `linear-gradient(135deg, ${accentHex} 0%, #FF2E88 100%)`,
                  boxShadow: `0 0 36px ${accentHex}55`,
                }}
              >
                <Package className="w-4 h-4" />
                Order a Sample Pack — ₹299
                <Sparkles className="w-4 h-4" />
              </motion.button>
              <p className="text-xs text-[#F5F1E8]/50 mt-3 font-mono">
                Includes 6 test transfers (Hot Peel, Cold Peel, UV DTF) · Free Pan-India shipping
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
