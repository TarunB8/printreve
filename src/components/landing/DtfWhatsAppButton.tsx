'use client';

import React, { useEffect, useRef } from 'react';
import { brand } from '@/content/dtfLanding';
import { clamp, range } from '@/lib/math';
import { getCachedBounds, onFrame, registerBounds } from '@/lib/scroll';
import { buildWhatsAppUrl } from '@/lib/whatsapp';

export function DtfWhatsAppButton() {
  const btnRef = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    const heroEl = document.getElementById('top');
    const unreg = heroEl ? registerBounds(heroEl) : () => {};
    let lastVis = -1;

    const unsub = onFrame((_t, frame) => {
      const btn = btnRef.current;
      if (!btn) return;
      if (!heroEl) {
        if (lastVis !== 1) {
          lastVis = 1;
          btn.style.opacity = '1';
          btn.style.pointerEvents = 'auto';
        }
        return;
      }
      const b = getCachedBounds(heroEl);
      const relTop = b.top - frame.scrollY;
      const span = Math.max(1, b.height - frame.vh);
      const p = clamp(-relTop / span);
      const vis = range(p, 0.16, 0.22);
      if (Math.abs(vis - lastVis) >= 0.02 || (vis === 0 && lastVis !== 0) || (vis === 1 && lastVis !== 1)) {
        lastVis = vis;
        btn.style.opacity = vis.toFixed(2);
        btn.style.pointerEvents = vis > 0.1 ? 'auto' : 'none';
      }
    });

    return () => {
      unsub();
      unreg();
    };
  }, []);

  return (
    <a
      ref={btnRef}
      href={buildWhatsAppUrl(brand.greeting)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with Printreve on WhatsApp"
      style={{ opacity: 0, pointerEvents: 'none' }}
      className="fixed bottom-5 right-5 z-50 w-[52px] h-[52px] rounded-full bg-[#25D366] text-white shadow-[0_8px_28px_rgba(37,211,102,0.4)] hover:scale-105 transition-transform flex items-center justify-center"
    >
      <span
        aria-hidden="true"
        className="wa-pulse-ring pointer-events-none absolute inset-0 rounded-full border-2 border-[#25D366]"
      />
      <svg viewBox="0 0 32 32" className="relative w-7 h-7 fill-current" aria-hidden="true">
        <path d="M16.01 4.5C9.66 4.5 4.5 9.66 4.5 16.01c0 2.02.53 4 1.54 5.74L4.4 27.5l5.9-1.55a11.46 11.46 0 0 0 5.71 1.52h.01c6.35 0 11.51-5.16 11.51-11.51 0-3.08-1.2-5.97-3.38-8.15a11.43 11.43 0 0 0-8.14-3.31zm6.71 16.36c-.28.79-1.65 1.51-2.29 1.6-.59.09-1.33.13-2.15-.13-.5-.16-1.14-.37-1.96-.72-3.45-1.49-5.7-4.96-5.87-5.19-.17-.23-1.4-1.86-1.4-3.55 0-1.69.89-2.52 1.2-2.86.31-.34.68-.43.91-.43h.65c.21 0 .49-.08.77.59.28.68.97 2.36 1.05 2.53.09.17.14.37.03.6-.11.23-.17.37-.34.57-.17.2-.36.44-.51.59-.17.17-.35.35-.15.69.2.34.89 1.47 1.91 2.38 1.32 1.18 2.43 1.54 2.77 1.71.34.17.54.14.74-.08.2-.23.85-.99 1.08-1.33.23-.34.45-.28.76-.17.31.11 1.99.94 2.33 1.11.34.17.57.25.65.39.09.14.09.82-.19 1.61z" />
      </svg>
    </a>
  );
}
