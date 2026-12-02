'use client';

import React from 'react';
import { intro } from '@/content/dtfLanding';

export function DtfIntro() {
  return (
    <section
      className="relative z-20 -mt-[20svh] pt-28 pb-20 md:pt-36 md:pb-28 px-4 sm:px-6 md:px-[6vw]"
      style={{
        background: 'linear-gradient(to bottom, transparent 0%, var(--page-bg) 18%, var(--page-bg) 100%)',
      }}
    >
      <div
        aria-hidden="true"
        className="seam-wipe pointer-events-none absolute top-[14svh] inset-x-0 h-[1px] bg-gradient-to-r from-[var(--brand-accent)] via-[#ff3d9a]/40 to-transparent"
      />
      <div className="max-w-[1120px] mx-auto">
        <div className="flex items-center justify-between gap-4">
          <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
            {intro.eyebrow}
          </p>
          <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
            02 / 10
          </span>
        </div>
        <h2
          data-word-heading
          className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)] max-w-[16ch]"
        >
          {intro.heading}
        </h2>
        <p
          data-reveal
          className="mt-6 max-w-[38rem] font-manrope text-[clamp(1.05rem,1.4vw,1.3rem)] leading-relaxed text-[var(--ink-muted)]"
        >
          {intro.body}
        </p>
      </div>
    </section>
  );
}
