'use client';

import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { Upload, Layers, Flame, Sparkles, ArrowDown } from 'lucide-react';

interface HeroCurtainRevealProps {
  accentHex: string;
  onUploadArtClick: () => void;
  onBuildGangSheetClick: () => void;
}

function MagneticButton({
  children,
  onClick,
  className = '',
  style,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
}) {
  const ref = useRef<HTMLButtonElement>(null);
  const [pos, setPos] = useState({ x: 0, y: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const x = (e.clientX - rect.left - rect.width / 2) * 0.25;
    const y = (e.clientY - rect.top - rect.height / 2) * 0.25;
    setPos({ x, y });
  };

  const handleMouseLeave = () => {
    setPos({ x: 0, y: 0 });
  };

  return (
    <motion.button
      ref={ref}
      type="button"
      onClick={onClick}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      animate={{ x: pos.x, y: pos.y }}
      transition={{ type: 'spring', stiffness: 260, damping: 18, mass: 0.4 }}
      className={className}
      style={style}
    >
      {children}
    </motion.button>
  );
}

export default function HeroCurtainReveal({
  accentHex,
  onUploadArtClick,
  onBuildGangSheetClick,
}: HeroCurtainRevealProps) {
  const [curtainOpened, setCurtainOpened] = useState(false);

  return (
    <section className="relative w-full min-h-[calc(100vh-74px)] bg-[#0A0A0A] text-[#F5F1E8] overflow-hidden flex items-center justify-center">
      {/* Background Heat-Press Studio Visual + Animated Peel Glow */}
      <div className="absolute inset-0 z-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="https://images.unsplash.com/photo-1562157873-818bc0726f68?auto=format&fit=crop&w=1800&q=80"
          alt="Heat press DTF transfer studio"
          className="w-full h-full object-cover opacity-25 scale-105 filter contrast-125"
        />
        <div
          className="absolute inset-0"
          style={{
            background: `radial-gradient(circle at 50% 45%, ${accentHex}29 0%, rgba(10,10,10,0.88) 55%, #0A0A0A 100%)`,
          }}
        />
        {/* Subtle studio grid */}
        <div
          className="absolute inset-0 opacity-[0.06]"
          style={{
            backgroundImage:
              'linear-gradient(to right, #F5F1E8 1px, transparent 1px), linear-gradient(to bottom, #F5F1E8 1px, transparent 1px)',
            backgroundSize: '64px 64px',
          }}
        />
      </div>

      {/* TWO ANIMATED HEAT-PRESS CURTAIN PLATES (OPEN FROM CENTER ON LOAD) */}
      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: '-100%' }}
        transition={{ duration: 0.85, delay: 0.15, ease: [0.77, 0, 0.175, 1] }}
        onAnimationComplete={() => setCurtainOpened(true)}
        className={`fixed inset-y-0 left-0 w-1/2 z-50 bg-[#0D0D0D] border-r-2 flex items-center justify-end pr-6 ${
          curtainOpened ? 'pointer-events-none' : ''
        }`}
        style={{ borderColor: accentHex, boxShadow: `8px 0 40px ${accentHex}40` }}
      >
        <div className="text-right space-y-2 select-none">
          <div className="text-[11px] font-mono tracking-[0.35em] text-[#F5F1E8]/50 uppercase">
            160°C // PLATEN L
          </div>
          <div className="text-3xl sm:text-5xl font-black tracking-tighter text-[#F5F1E8]/90">
            INK
          </div>
        </div>
      </motion.div>

      <motion.div
        initial={{ x: '0%' }}
        animate={{ x: '100%' }}
        transition={{ duration: 0.85, delay: 0.15, ease: [0.77, 0, 0.175, 1] }}
        className={`fixed inset-y-0 right-0 w-1/2 z-50 bg-[#0D0D0D] border-l-2 flex items-center justify-start pl-6 ${
          curtainOpened ? 'pointer-events-none' : ''
        }`}
        style={{ borderColor: accentHex, boxShadow: `-8px 0 40px ${accentHex}40` }}
      >
        <div className="text-left space-y-2 select-none">
          <div className="text-[11px] font-mono tracking-[0.35em] text-[#F5F1E8]/50 uppercase">
            15 SEC // PLATEN R
          </div>
          <div className="text-3xl sm:text-5xl font-black tracking-tighter text-[#FF4D00]">
            WEAVE.
          </div>
        </div>
      </motion.div>

      {/* HERO CONTENT */}
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20 text-center flex flex-col items-center">
        {/* Top Studio Telemetry Badge */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.35 }}
          className="inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white/5 border border-white/15 backdrop-blur-md mb-8"
        >
          <Flame className="w-4 h-4 text-[#FF4D00] animate-pulse" />
          <span className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#F5F1E8]/90">
            INKWEAVE DTF LAB · BY PRINTREVE
          </span>
          <span className="px-2 py-0.5 rounded-full bg-[#FF4D00]/20 text-[#FF4D00] text-[10px] font-bold">
            1440 DPI
          </span>
        </motion.div>

        {/* Big Headline */}
        <motion.h1
          initial={{ opacity: 0, y: 24, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="text-5xl sm:text-7xl md:text-[108px] font-black tracking-tighter leading-[0.9] text-[#F5F1E8]"
        >
          PRINTED
          <br />
          <span
            className="bg-clip-text text-transparent"
            style={{
              backgroundImage: `linear-gradient(95deg, #FF4D00 0%, #FF2E88 55%, #2E5BFF 100%)`,
            }}
          >
            TO POP.
          </span>
        </motion.h1>

        {/* Subtext */}
        <motion.p
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.5 }}
          className="mt-6 text-base sm:text-xl text-[#F5F1E8]/75 max-w-2xl font-normal tracking-wide"
        >
          Premium DTF Transfers. No Minimums. Ships in 24H.
        </motion.p>

        {/* Magnetic CTA Buttons */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.58 }}
          className="mt-10 flex flex-col sm:flex-row items-center gap-4"
        >
          <MagneticButton
            onClick={onUploadArtClick}
            className="px-8 py-4 rounded-full bg-[#F5F1E8] text-[#0A0A0A] font-bold text-sm tracking-wide flex items-center gap-2.5 hover:bg-white transition-colors shadow-[0_0_30px_rgba(245,241,232,0.2)] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Upload Your Art
          </MagneticButton>

          <MagneticButton
            onClick={onBuildGangSheetClick}
            className="px-8 py-4 rounded-full text-white font-bold text-sm tracking-wide flex items-center gap-2.5 transition-all cursor-pointer border border-white/20"
            style={{
              background: `linear-gradient(135deg, #FF4D00 0%, #FF2E88 100%)`,
              boxShadow: `0 0 36px rgba(255, 77, 0, 0.45)`,
            }}
          >
            <Layers className="w-4 h-4" />
            Build a Gang Sheet
          </MagneticButton>
        </motion.div>

        {/* Live Telemetry Strip */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 1.45 }}
          className="mt-16 grid grid-cols-2 sm:grid-cols-4 gap-6 sm:gap-12 border-t border-white/10 pt-8 text-left"
        >
          {[
            { label: 'PEEL SPEED', val: '3 SEC HOT PEEL' },
            { label: 'WASH RATING', val: '50+ CYCLES' },
            { label: 'SHEET WIDTH', val: '22" × 36" PRO' },
            { label: 'DISPATCH', val: 'SHIPS IN 24H' },
          ].map((stat) => (
            <div key={stat.label}>
              <div className="text-[10px] font-mono tracking-[0.2em] text-[#F5F1E8]/45">
                {stat.label}
              </div>
              <div className="text-sm font-bold text-[#F5F1E8] mt-1 flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-[#FF4D00]" />
                {stat.val}
              </div>
            </div>
          ))}
        </motion.div>

        {/* Scroll Indicator */}
        <motion.div
          animate={{ y: [0, 8, 0] }}
          transition={{ repeat: Infinity, duration: 2 }}
          className="mt-10 text-[#F5F1E8]/40 flex flex-col items-center gap-1 text-[10px] font-mono tracking-widest uppercase"
        >
          <span>Scroll to Explore</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </motion.div>
      </div>
    </section>
  );
}
