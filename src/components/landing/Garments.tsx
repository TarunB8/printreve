'use client';

import React, { useId } from 'react';

interface GarmentProps {
  color?: string;
  className?: string;
  art?: React.ReactNode;
  noise?: boolean;
}

export function Tee({ color = '#111318', className = 'w-full h-full', art, noise = false }: GarmentProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className={`relative select-none ${className}`}>
      <svg viewBox="0 0 400 460" className="w-full h-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]" aria-hidden="true">
        <defs>
          {noise && (
            <filter id={`fabric-${uid}`}>
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" stitchTiles="stitch" result="n" />
              <feColorMatrix type="saturate" values="0" in="n" result="g" />
              <feBlend in="SourceGraphic" in2="g" mode="soft-light" />
            </filter>
          )}
          <linearGradient id={`tee-shade-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.11" />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0.02" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
          </linearGradient>
        </defs>

        {/* Main silhouette */}
        <path
          d="M150 38 C166 64 234 64 250 38 L314 58 L378 136 L332 184 L298 152 L298 424 L102 424 L102 152 L68 184 L22 136 L86 58 Z"
          fill={color}
          filter={noise ? `url(#fabric-${uid})` : undefined}
        />
        {/* Subtle shading */}
        <path
          d="M150 38 C166 64 234 64 250 38 L314 58 L378 136 L332 184 L298 152 L298 424 L102 424 L102 152 L68 184 L22 136 L86 58 Z"
          fill={`url(#tee-shade-${uid})`}
          stroke="rgba(233,237,245,0.14)"
          strokeWidth="1.5"
        />
        {/* Ribbed collar */}
        <path
          d="M150 38 C168 72 232 72 250 38 C234 56 166 56 150 38 Z"
          fill="rgba(0,0,0,0.38)"
          stroke="rgba(233,237,245,0.18)"
          strokeWidth="1.2"
        />
        {/* Hem & sleeve stitch lines */}
        <path d="M104 410 L296 410" stroke="rgba(233,237,245,0.12)" strokeWidth="1" strokeDasharray="3 3" />
        <path d="M30 130 L74 176" stroke="rgba(233,237,245,0.1)" strokeWidth="1" />
        <path d="M370 130 L326 176" stroke="rgba(233,237,245,0.1)" strokeWidth="1" />
      </svg>

      {art && (
        <div className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[38%] aspect-square flex items-center justify-center">
          {art}
        </div>
      )}
    </div>
  );
}

export function Hoodie({ color = '#1c2a4a', className = 'w-full h-full', art }: GarmentProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className={`relative select-none ${className}`}>
      <svg viewBox="0 0 400 460" className="w-full h-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]" aria-hidden="true">
        <defs>
          <linearGradient id={`hoodie-shade-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.01" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
          </linearGradient>
        </defs>

        {/* Hood */}
        <path
          d="M142 74 C144 26 168 14 200 14 C232 14 256 26 258 74 Z"
          fill={color}
          stroke="rgba(233,237,245,0.16)"
          strokeWidth="1.5"
        />
        {/* Body & long sleeves */}
        <path
          d="M142 68 C166 90 234 90 258 68 L322 88 L374 282 L334 294 L298 164 L298 416 L102 416 L102 164 L66 294 L26 282 L78 88 Z"
          fill={color}
        />
        <path
          d="M142 68 C166 90 234 90 258 68 L322 88 L374 282 L334 294 L298 164 L298 416 L102 416 L102 164 L66 294 L26 282 L78 88 Z"
          fill={`url(#hoodie-shade-${uid})`}
          stroke="rgba(233,237,245,0.15)"
          strokeWidth="1.5"
        />
        {/* Drawstrings */}
        <path d="M182 86 L180 142 M218 86 L220 142" stroke="rgba(233,237,245,0.55)" strokeWidth="2.5" strokeLinecap="round" />
        {/* Kangaroo pocket */}
        <path
          d="M132 290 L268 290 L282 374 L118 374 Z"
          fill="rgba(0,0,0,0.22)"
          stroke="rgba(233,237,245,0.14)"
          strokeWidth="1.2"
        />
        {/* Ribbed hem */}
        <rect x="102" y="394" width="196" height="22" rx="3" fill="rgba(0,0,0,0.28)" />
      </svg>

      {art && (
        <div className="pointer-events-none absolute left-1/2 top-[41%] -translate-x-1/2 -translate-y-1/2 w-[34%] aspect-square flex items-center justify-center">
          {art}
        </div>
      )}
    </div>
  );
}

export function Cap({ color = '#1f5a3a', className = 'w-full h-full', art }: GarmentProps) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className={`relative select-none ${className}`}>
      <svg viewBox="0 0 400 340" className="w-full h-full drop-shadow-[0_24px_48px_rgba(0,0,0,0.65)]" aria-hidden="true">
        <defs>
          <linearGradient id={`cap-shade-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.14" />
            <stop offset="60%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
          </linearGradient>
        </defs>

        {/* Top button */}
        <ellipse cx="200" cy="64" rx="11" ry="5" fill={color} stroke="rgba(233,237,245,0.25)" strokeWidth="1.2" />
        {/* Crown */}
        <path
          d="M78 214 C78 112 126 68 200 68 C274 68 322 112 322 214 Z"
          fill={color}
        />
        <path
          d="M78 214 C78 112 126 68 200 68 C274 68 322 112 322 214 Z"
          fill={`url(#cap-shade-${uid})`}
          stroke="rgba(233,237,245,0.16)"
          strokeWidth="1.5"
        />
        {/* Panel seams */}
        <path d="M200 68 L200 202 M146 78 C132 124 128 168 128 206 M254 78 C268 124 272 168 272 206" fill="none" stroke="rgba(233,237,245,0.12)" strokeWidth="1.2" />
        {/* Visor / Brim */}
        <path
          d="M76 212 C126 196 274 196 324 212 C346 226 350 250 328 262 C256 286 144 286 72 262 C50 250 54 226 76 212 Z"
          fill={color}
        />
        <path
          d="M76 212 C126 196 274 196 324 212 C346 226 350 250 328 262 C256 286 144 286 72 262 C50 250 54 226 76 212 Z"
          fill="rgba(0,0,0,0.24)"
          stroke="rgba(233,237,245,0.18)"
          strokeWidth="1.5"
        />
      </svg>

      {art && (
        <div className="pointer-events-none absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[26%] aspect-square flex items-center justify-center">
          {art}
        </div>
      )}
    </div>
  );
}

export function SoonShape({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <div className={`relative flex items-center justify-center select-none ${className}`}>
      <svg viewBox="0 0 400 460" className="w-full h-full" aria-hidden="true">
        <path
          d="M148 92 C148 52 172 34 200 34 C228 34 252 52 252 92 L310 116 L310 400 L90 400 L90 116 Z"
          fill="rgba(23,23,23,0.03)"
          stroke="rgba(23,23,23,0.28)"
          strokeWidth="2"
          strokeDasharray="8 8"
        />
        <text
          x="200"
          y="255"
          textAnchor="middle"
          fill="#D97745"
          fontFamily="Michroma, sans-serif"
          fontSize="68"
        >
          ?
        </text>
      </svg>
    </div>
  );
}

export function HeroCmykArtwork({ className = 'w-full h-full' }: { className?: string }) {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true">
      <defs>
        <linearGradient id={`cmyk-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#35e0ff" />
          <stop offset="50%" stopColor="#ff3d9a" />
          <stop offset="100%" stopColor="#ffd23d" />
        </linearGradient>
      </defs>
      <circle cx="110" cy="90" r="62" fill="none" stroke={`url(#cmyk-${uid})`} strokeWidth="5" opacity="0.95" />
      <circle cx="110" cy="90" r="42" fill="none" stroke={`url(#cmyk-${uid})`} strokeWidth="3" opacity="0.7" />
      <circle cx="110" cy="90" r="22" fill="none" stroke={`url(#cmyk-${uid})`} strokeWidth="2.5" opacity="0.55" />
      <path
        d="M126 32 L86 94 L112 94 L92 148 L138 82 L110 82 Z"
        fill={`url(#cmyk-${uid})`}
      />
      <text
        x="110"
        y="188"
        textAnchor="middle"
        fill="#e9edf5"
        fontFamily="Michroma, sans-serif"
        fontSize="16"
        letterSpacing="4"
      >
        PRINTREVE
      </text>
    </svg>
  );
}
