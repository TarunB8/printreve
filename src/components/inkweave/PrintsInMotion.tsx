'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, Eye, Film } from 'lucide-react';
import { REEL_ITEMS } from './data';

export default function PrintsInMotion() {
  const [activeReelId, setActiveReelId] = useState<string | null>(null);

  return (
    <section className="py-24 bg-[#0A0A0A] text-[#F5F1E8] border-t border-white/10">
      <div className="max-w-7xl mx-auto px-6">
        <div className="mb-12 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-[0.25em] text-[#FF2E88] flex items-center gap-2">
              <Film className="w-3.5 h-3.5" />
              08 // STUDIO REELS & UNBOXINGS
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
              Prints, In Motion.
            </h2>
          </div>
          <p className="text-xs font-mono text-[#F5F1E8]/55 uppercase tracking-wider">
            4K Press Checks · Real Brands · Zero Filters
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {REEL_ITEMS.map((reel, idx) => {
            const isPlaying = activeReelId === reel.id;
            return (
              <motion.div
                key={reel.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.45, delay: idx * 0.08 }}
                whileHover={{ y: -6 }}
                onClick={() => setActiveReelId(isPlaying ? null : reel.id)}
                className="group relative aspect-[9/16] rounded-3xl overflow-hidden border border-white/12 bg-[#121212] cursor-pointer"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={reel.image}
                  alt={reel.title}
                  className={`w-full h-full object-cover transition-transform duration-700 ${
                    isPlaying ? 'scale-110 opacity-95' : 'opacity-75 group-hover:scale-105'
                  }`}
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-black/30" />

                {/* Top Meta */}
                <div className="absolute top-4 left-4 right-4 flex items-center justify-between">
                  <span
                    className="px-2.5 py-1 rounded-full text-[9px] font-mono font-bold uppercase tracking-widest text-white"
                    style={{ backgroundColor: reel.accent }}
                  >
                    {reel.tag}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md text-[10px] font-mono text-white/80 flex items-center gap-1">
                    <Eye className="w-3 h-3" /> {reel.views}
                  </span>
                </div>

                {/* Center Play Indicator */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div
                    className={`w-14 h-14 rounded-full backdrop-blur-md border border-white/30 flex items-center justify-center transition-all duration-300 ${
                      isPlaying
                        ? 'bg-[#FF4D00] scale-110'
                        : 'bg-black/50 group-hover:scale-110 group-hover:bg-white/20'
                    }`}
                  >
                    <Play className="w-5 h-5 text-white fill-white ml-0.5" />
                  </div>
                </div>

                {/* Bottom Caption */}
                <div className="absolute bottom-0 inset-x-0 p-5">
                  <div className="text-[11px] font-mono text-[#F5F1E8]/60">{reel.creator}</div>
                  <h3 className="text-base font-bold text-[#F5F1E8] mt-0.5 leading-snug">
                    {reel.title}
                  </h3>
                  <div className="mt-2 flex items-center justify-between text-[10px] font-mono text-[#F5F1E8]/50">
                    <span>{isPlaying ? '● PLAYING PREVIEW' : 'TAP TO PREVIEW'}</span>
                    <span>{reel.duration}</span>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
