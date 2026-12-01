'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Flame, ShieldCheck, Activity, Sparkles, Check } from 'lucide-react';
import { FILM_OPTIONS, FilmThemeId } from './data';

interface PickYourFilmProps {
  activeFilmId: FilmThemeId;
  onSelectFilm: (id: FilmThemeId) => void;
}

export default function PickYourFilm({ activeFilmId, onSelectFilm }: PickYourFilmProps) {
  const activeFilm = FILM_OPTIONS.find((f) => f.id === activeFilmId) || FILM_OPTIONS[0];

  return (
    <section
      className="py-24 text-[#F5F1E8] border-t border-white/10 transition-colors duration-700 relative overflow-hidden"
      style={{ backgroundColor: activeFilm.bgTint }}
    >
      {/* Ambient Radial Glow matching selected film */}
      <div
        className="absolute -top-40 left-1/2 -translate-x-1/2 w-[900px] h-[500px] rounded-full blur-[140px] pointer-events-none transition-all duration-700"
        style={{ backgroundColor: activeFilm.glowRgba }}
      />

      <div className="relative z-10 max-w-7xl mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14">
          <div>
            <span
              className="text-xs font-mono uppercase tracking-[0.25em] flex items-center gap-2 transition-colors duration-500"
              style={{ color: activeFilm.accentHex }}
            >
              <Flame className="w-3.5 h-3.5" />
              04 // FILM ENGINEERING
            </span>
            <h2 className="text-3xl sm:text-5xl font-black tracking-tight mt-2">
              Pick Your Film.
            </h2>
            <p className="text-sm text-[#F5F1E8]/65 mt-2 max-w-xl">
              Click a film architecture below to inspect peel mechanics, stretch recovery, and shift the studio atmosphere.
            </p>
          </div>

          <div className="px-4 py-2 rounded-full border border-white/15 bg-black/40 backdrop-blur-md text-xs font-mono">
            Active Theme:{' '}
            <span className="font-bold" style={{ color: activeFilm.accentHex }}>
              {activeFilm.name}
            </span>
          </div>
        </div>

        {/* 3 Selectable Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {FILM_OPTIONS.map((film) => {
            const isSelected = film.id === activeFilmId;
            return (
              <motion.div
                key={film.id}
                whileHover={{ y: -6 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => onSelectFilm(film.id)}
                className={`relative rounded-3xl p-6 border transition-all duration-500 cursor-pointer flex flex-col justify-between overflow-hidden ${
                  isSelected
                    ? 'bg-white/[0.08] shadow-2xl'
                    : 'bg-[#0A0A0A]/80 border-white/10 hover:border-white/25'
                }`}
                style={{
                  borderColor: isSelected ? film.accentHex : undefined,
                  boxShadow: isSelected ? `0 0 40px ${film.glowRgba}` : undefined,
                }}
              >
                <div>
                  {/* Card Top Header */}
                  <div className="flex items-center justify-between mb-5">
                    <span
                      className="text-xs font-mono font-bold px-3 py-1 rounded-full border"
                      style={{
                        color: film.accentHex,
                        borderColor: `${film.accentHex}50`,
                        backgroundColor: `${film.accentHex}15`,
                      }}
                    >
                      FILM {film.number}
                    </span>

                    <div
                      className={`w-7 h-7 rounded-full flex items-center justify-center border transition-all ${
                        isSelected ? 'text-white' : 'border-white/20 text-transparent'
                      }`}
                      style={{
                        backgroundColor: isSelected ? film.accentHex : 'transparent',
                        borderColor: isSelected ? film.accentHex : undefined,
                      }}
                    >
                      <Check className="w-4 h-4" />
                    </div>
                  </div>

                  {/* Peel Test Visual / Video Card */}
                  <div className="relative h-44 rounded-2xl overflow-hidden mb-5 border border-white/10 bg-black group">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={film.previewImage}
                      alt={film.name}
                      className="w-full h-full object-cover opacity-75 group-hover:scale-105 transition-transform duration-700"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                      <span className="px-2.5 py-1 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-mono uppercase tracking-wider text-white flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full animate-pulse"
                          style={{ backgroundColor: film.accentHex }}
                        />
                        PEEL TEST: {film.peelType}
                      </span>
                    </div>
                  </div>

                  {/* Title & Desc */}
                  <h3 className="text-2xl font-black tracking-tight">{film.name}</h3>
                  <p className="text-xs font-semibold mt-1" style={{ color: film.accentHex }}>
                    {film.tagline}
                  </p>
                  <p className="text-xs text-[#F5F1E8]/65 mt-3 leading-relaxed">
                    {film.description}
                  </p>
                </div>

                {/* Spec Badges: Stretch Test & Wash Durability */}
                <div className="mt-6 pt-5 border-t border-white/10 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-[#F5F1E8]/50 flex items-center gap-1.5">
                      <Activity className="w-3.5 h-3.5" style={{ color: film.accentHex }} />
                      Stretch Test
                    </span>
                    <span className="font-bold font-mono text-[#F5F1E8]">{film.stretchRating}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#F5F1E8]/50 flex items-center gap-1.5">
                      <ShieldCheck className="w-3.5 h-3.5" style={{ color: film.accentHex }} />
                      Wash Durability
                    </span>
                    <span className="font-bold font-mono text-[#F5F1E8]">{film.washDurability}</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#F5F1E8]/50 flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" style={{ color: film.accentHex }} />
                      Sheet Modifier
                    </span>
                    <span className="font-bold font-mono" style={{ color: film.accentHex }}>
                      {film.pricePerSheetModifier === 0 ? 'Base Included' : `+₹${film.pricePerSheetModifier}/sheet`}
                    </span>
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
