'use client';

import React, { useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import { VIBE_CARDS } from './data';

interface VibesHorizontalScrollProps {
  onSelectVibe: (vibeId: string) => void;
}

export default function VibesHorizontalScroll({ onSelectVibe }: VibesHorizontalScrollProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const scrollByAmount = (dir: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const offset = dir === 'left' ? -380 : 380;
    scrollContainerRef.current.scrollBy({ left: offset, behavior: 'smooth' });
  };

  return (
    <section className="relative py-24 bg-[#0A0A0A] text-[#F5F1E8] border-t border-white/10 overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF4D00] flex items-center gap-2">
            <Sparkles className="w-3.5 h-3.5" />
            02 // CURATED PRINT STYLES
          </span>
          <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
            Six Vibes. Endless Prints.
          </h2>
          <p className="text-sm text-[#F5F1E8]/60 mt-2 max-w-xl">
            From enzyme-washed vintage crackle to razor-sharp Y2K chrome — every style is pressed at 1440 DPI with zero background halo.
          </p>
        </div>

        {/* Scroll Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByAmount('left')}
            aria-label="Scroll left"
            className="w-11 h-11 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollByAmount('right')}
            aria-label="Scroll right"
            className="w-11 h-11 rounded-full border border-white/15 bg-white/5 hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Horizontal Scroll Track */}
      <div
        ref={scrollContainerRef}
        className="flex gap-6 overflow-x-auto px-6 sm:px-[max(1.5rem,calc((100vw-80rem)/2))] pb-8 snap-x snap-mandatory scrollbar-hide"
        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
      >
        {VIBE_CARDS.map((card, idx) => (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, y: 24 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.5, delay: idx * 0.06 }}
            whileHover={{ y: -8 }}
            onClick={() => onSelectVibe(card.id)}
            className="group relative shrink-0 w-[300px] sm:w-[360px] h-[470px] rounded-3xl overflow-hidden border border-white/10 bg-[#121212] snap-start cursor-pointer"
          >
            {/* Mockup Image */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={card.image}
              alt={card.title}
              className="w-full h-full object-cover opacity-75 group-hover:scale-105 group-hover:opacity-90 transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#0A0A0A] via-[#0A0A0A]/30 to-transparent" />

            {/* Top Tag */}
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
              <span
                className="px-3 py-1 rounded-full text-[10px] font-mono font-bold tracking-widest uppercase border"
                style={{
                  color: card.accent,
                  borderColor: `${card.accent}55`,
                  backgroundColor: 'rgba(10,10,10,0.75)',
                }}
              >
                {card.tag}
              </span>
              <span className="text-xs font-mono text-[#F5F1E8]/50">0{idx + 1}</span>
            </div>

            {/* Simulated DTF Chest Print Overlay */}
            <div className="absolute inset-x-8 top-1/3 flex items-center justify-center pointer-events-none">
              <div
                className="px-4 py-2 border-2 font-black tracking-widest text-sm sm:text-base uppercase backdrop-blur-xs transform -rotate-3 group-hover:rotate-0 group-hover:scale-105 transition-all duration-500 shadow-2xl"
                style={{
                  borderColor: card.accent,
                  color: '#F5F1E8',
                  backgroundColor: 'rgba(10,10,10,0.65)',
                  boxShadow: `0 0 24px ${card.accent}40`,
                }}
              >
                {card.overlayText}
              </div>
            </div>

            {/* Bottom Content */}
            <div className="absolute bottom-0 inset-x-0 p-6">
              <h3 className="text-2xl font-black tracking-tight text-[#F5F1E8]">{card.title}</h3>
              <p className="text-xs text-[#F5F1E8]/70 mt-1.5 leading-relaxed">{card.subtitle}</p>
              <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#FF4D00] group-hover:gap-2.5 transition-all">
                <span>Try This Vibe</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}
