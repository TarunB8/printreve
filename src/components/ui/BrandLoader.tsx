'use client';

import React, { useEffect, useState } from 'react';

interface BrandLoaderProps {
  message?: string;
  compact?: boolean;
  dark?: boolean;
}

export function BrandLoader({
  message = 'Loading Printreve...',
  compact = false,
  dark = false,
}: BrandLoaderProps) {
  const [slowNetwork, setSlowNetwork] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlowNetwork(true), 4000);
    return () => clearTimeout(timer);
  }, []);

  if (compact) {
    return (
      <div
        className={`flex flex-col items-center justify-center gap-3 p-6 text-center ${
          dark ? 'text-film' : 'text-[#171717]'
        }`}
        role="status"
        aria-live="polite"
      >
        <div className="relative flex items-center justify-center w-16 h-16">
          <div className="absolute inset-0 rounded-full border-2 border-dtfCyan/25" />
          <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-dtfCyan border-r-dtfMagenta animate-spin" />
          <div className="w-11 h-11 rounded-full bg-black/90 flex items-center justify-center p-2 shadow-lg border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/printreve-logo.png"
              alt="Printreve Loading"
              className="w-full h-auto object-contain animate-pulse"
            />
          </div>
        </div>
        <div className="space-y-1">
          <p className="font-mono text-[11px] tracking-[0.14em] uppercase opacity-90">{message}</p>
          {slowNetwork && (
            <p className="font-manrope text-[11px] opacity-65 max-w-[220px]">
              Slow connection detected — preparing 3D assets, please wait...
            </p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center px-6 text-center backdrop-blur-xl ${
        dark ? 'bg-[#06070a]/92 text-film' : 'bg-[#F7F5F0]/92 text-[#171717]'
      }`}
      role="status"
      aria-live="polite"
    >
      <div className="relative flex items-center justify-center w-28 h-28 mb-6">
        <div className="absolute inset-0 rounded-full bg-dtfCyan/15 blur-2xl animate-pulse" />
        <div className="absolute inset-0 rounded-full border-2 border-white/10" />
        <div className="absolute inset-0 rounded-full border-2 border-transparent border-t-dtfCyan border-r-dtfMagenta animate-spin" />
        <div className="w-20 h-20 rounded-2xl bg-black flex items-center justify-center p-3 shadow-2xl border border-white/15">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/printreve-logo.png"
            alt="PRINTREVE"
            className="w-full h-auto object-contain animate-pulse"
          />
        </div>
      </div>

      <p className="font-michroma text-xs sm:text-sm tracking-[0.2em] uppercase">{message}</p>
      <p className="mt-2 font-manrope text-xs opacity-65 max-w-xs">
        {slowNetwork
          ? 'Your internet connection seems slow — still loading, thank you for your patience.'
          : 'Preparing your custom apparel experience...'}
      </p>
    </div>
  );
}
