'use client';

import React from 'react';
import { intro } from '@/content/dtfLanding';

export function DtfIntro() {
  return (
    <section className="relative bg-[var(--page-bg)] py-20 md:py-28 px-4 sm:px-6 md:px-[6vw]">
      <div
        aria-hidden="true"
        className="seam-wipe pointer-events-none absolute top-0 inset-x-0 h-[1px] bg-gradient-to-r from-[var(--brand-accent)] via-[#ff3d9a]/40 to-transparent"
      />
      <div className="max-w-[1120px] mx-auto">
        <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
          {intro.eyebrow}
        </p>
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
