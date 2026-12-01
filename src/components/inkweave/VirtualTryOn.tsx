'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, Check, Layers, ShoppingBag } from 'lucide-react';
import { DTF_DESIGNS, DtfDesignAsset } from './data';

type TryOnGarment = 'T-Shirt' | 'Hoodie' | 'Tote Bag';

interface GarmentColorSwatch {
  name: 'Black' | 'White' | 'Sand' | 'Olive';
  hex: string;
  textDark?: boolean;
}

const GARMENT_SWATCHES: GarmentColorSwatch[] = [
  { name: 'Black', hex: '#141414' },
  { name: 'White', hex: '#F4F1EA', textDark: true },
  { name: 'Sand', hex: '#D6CBB8', textDark: true },
  { name: 'Olive', hex: '#434C39' },
];

const GARMENT_IMAGES: Record<TryOnGarment, string> = {
  'T-Shirt': 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
  'Hoodie': 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
  'Tote Bag': 'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=900&q=80',
};

interface VirtualTryOnProps {
  accentHex: string;
  onSendToGangSheet: (design: DtfDesignAsset) => void;
  onQuickAddDesign: (design: DtfDesignAsset) => void;
}

export default function VirtualTryOn({
  accentHex,
  onSendToGangSheet,
  onQuickAddDesign,
}: VirtualTryOnProps) {
  const [garment, setGarment] = useState<TryOnGarment>('T-Shirt');
  const [color, setColor] = useState<GarmentColorSwatch>(GARMENT_SWATCHES[0]);
  const [selectedDesign, setSelectedDesign] = useState<DtfDesignAsset>(DTF_DESIGNS[0]);

  return (
    <section id="try-on" className="py-24 bg-[#0A0A0A] text-[#F5F1E8] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF2E88] flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" />
              03 // REALISTIC FABRIC PREVIEW
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
              Try The Print.
            </h2>
            <p className="text-sm text-[#F5F1E8]/60 mt-2 max-w-xl">
              Preview how our 1440 DPI matte-finish DTF transfers settle into cotton grain, fleece, and heavy canvas before you press.
            </p>
          </div>

          {/* Garment Type Toggle */}
          <div className="inline-flex items-center p-1.5 rounded-full bg-white/5 border border-white/10">
            {(['T-Shirt', 'Hoodie', 'Tote Bag'] as TryOnGarment[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGarment(g)}
                className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                  garment === g
                    ? 'bg-[#F5F1E8] text-[#0A0A0A] shadow-md'
                    : 'text-[#F5F1E8]/70 hover:text-white'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        {/* Split Tool */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          {/* LEFT: Model / Garment Preview with SVG Wrinkle Warp */}
          <div className="lg:col-span-6 relative rounded-3xl overflow-hidden border border-white/10 bg-[#121212] min-h-[540px] flex flex-col justify-between p-6">
            {/* Hidden SVG Wrinkle Displacement Filter for Realistic Fabric Warp */}
            <svg className="hidden" aria-hidden="true">
              <defs>
                <filter id="fabric-wrinkle-warp">
                  <feTurbulence
                    type="fractalNoise"
                    baseFrequency="0.025 0.04"
                    numOctaves="2"
                    result="noise"
                  />
                  <feDisplacementMap
                    in="SourceGraphic"
                    in2="noise"
                    scale="5.5"
                    xChannelSelector="R"
                    yChannelSelector="G"
                  />
                </filter>
              </defs>
            </svg>

            {/* Top Controls: Garment Color Swatches */}
            <div className="relative z-20 flex items-center justify-between">
              <div className="flex items-center gap-2 bg-black/60 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/10">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#F5F1E8]/70 mr-1">
                  Fabric:
                </span>
                {GARMENT_SWATCHES.map((swatch) => (
                  <button
                    key={swatch.name}
                    type="button"
                    title={swatch.name}
                    onClick={() => setColor(swatch)}
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-transform cursor-pointer ${
                      color.name === swatch.name
                        ? 'scale-110 border-[#FF4D00]'
                        : 'border-white/30 hover:scale-105'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {color.name === swatch.name && (
                      <Check
                        className={`w-3 h-3 ${swatch.textDark ? 'text-black' : 'text-white'}`}
                      />
                    )}
                  </button>
                ))}
                <span className="text-xs font-semibold ml-1">{color.name}</span>
              </div>

              <span className="px-3 py-1 rounded-full bg-black/60 backdrop-blur-md border border-white/10 text-[10px] font-mono uppercase tracking-widest text-[#F5F1E8]/80">
                {garment}
              </span>
            </div>

            {/* Center Garment + Realistic Warped Print */}
            <div className="relative my-4 flex-1 flex items-center justify-center rounded-2xl overflow-hidden bg-[#0D0D0D]">
              {/* Base Blank Garment Photo */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={GARMENT_IMAGES[garment]}
                alt={`${color.name} ${garment}`}
                className="w-full h-[420px] object-cover opacity-85 transition-all duration-500"
              />
              {/* Color Tint Layer */}
              <div
                className="absolute inset-0 transition-colors duration-500 pointer-events-none mix-blend-multiply"
                style={{ backgroundColor: color.hex }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30 pointer-events-none" />

              {/* Placed DTF Design with Wrinkle / Warp Effect */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${selectedDesign.id}-${garment}`}
                  initial={{ opacity: 0, scale: 0.88, y: -12 }}
                  animate={{ opacity: 0.94, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.92 }}
                  transition={{ type: 'spring', stiffness: 280, damping: 22 }}
                  className="absolute z-10 flex items-center justify-center pointer-events-none"
                  style={{
                    top: garment === 'Tote Bag' ? '40%' : garment === 'Hoodie' ? '33%' : '29%',
                    width: garment === 'Tote Bag' ? '38%' : '42%',
                    filter: 'url(#fabric-wrinkle-warp) drop-shadow(0 6px 14px rgba(0,0,0,0.45))',
                    transform: 'perspective(600px) rotateX(4deg)',
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={selectedDesign.svgMarkup}
                    alt={selectedDesign.name}
                    className="w-full h-auto object-contain select-none"
                  />
                </motion.div>
              </AnimatePresence>
            </div>

            {/* Bottom Active Print Info Bar */}
            <div className="relative z-20 flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-white/10">
              <div>
                <div className="text-[10px] font-mono uppercase tracking-widest text-[#F5F1E8]/50">
                  ACTIVE TRANSFER
                </div>
                <div className="text-sm font-bold text-[#F5F1E8] flex items-center gap-2">
                  {selectedDesign.name}
                  <span className="text-xs font-mono text-[#FF4D00]">₹{selectedDesign.priceInr}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSendToGangSheet(selectedDesign)}
                  className="px-4 py-2 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Layers className="w-3.5 h-3.5 text-[#FF4D00]" />
                  Add to Gang Sheet
                </button>
                <button
                  type="button"
                  onClick={() => onQuickAddDesign(selectedDesign)}
                  className="px-4 py-2 rounded-full text-xs font-bold text-white flex items-center gap-1.5 transition-all cursor-pointer"
                  style={{ backgroundColor: accentHex }}
                >
                  <ShoppingBag className="w-3.5 h-3.5" />
                  Buy Transfer
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Grid of 8 DTF Designs */}
          <div className="lg:col-span-6 flex flex-col justify-between">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-4">
              {DTF_DESIGNS.map((design) => {
                const isSelected = selectedDesign.id === design.id;
                return (
                  <motion.button
                    key={design.id}
                    type="button"
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSelectedDesign(design)}
                    className={`p-4 rounded-2xl border text-left transition-all flex items-center gap-3.5 cursor-pointer ${
                      isSelected
                        ? 'bg-white/10 border-[#FF4D00] shadow-[0_0_24px_rgba(255,77,0,0.22)]'
                        : 'bg-[#121212] border-white/10 hover:border-white/25'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-xl bg-[#0A0A0A] border border-white/10 p-1.5 shrink-0 flex items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={design.svgMarkup}
                        alt={design.name}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <span
                        className="text-[10px] font-mono uppercase tracking-wider font-bold"
                        style={{ color: design.accentColor }}
                      >
                        {design.styleTag}
                      </span>
                      <div className="text-sm font-bold text-[#F5F1E8] truncate mt-0.5">
                        {design.name}
                      </div>
                      <div className="text-xs text-[#F5F1E8]/55 font-mono mt-1">
                        {design.sizeLabel} · ₹{design.priceInr}
                      </div>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
