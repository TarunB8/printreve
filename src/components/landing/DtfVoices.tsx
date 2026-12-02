'use client';

import React from 'react';
import { getChapterLabel, voices } from '@/content/dtfLanding';

export function DtfVoices() {
  return (
    <section
      className="relative z-20 py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
      style={{ backgroundColor: 'var(--page-bg)' }}
    >
      <div className="max-w-[1160px] mx-auto">
        <div className="heading-scanline pb-1 flex items-center justify-between gap-4">
          <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
            {voices.eyebrow}
          </p>
          <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
            {getChapterLabel('voices')}
          </span>
        </div>
        <h2 data-word-heading className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)] mb-12">
          {voices.heading}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {voices.items.map((item, idx) => (
            <figure
              key={idx}
              data-stagger-row
              style={{ transitionDelay: `${idx * 70}ms` }}
              className="tilt-card rounded-2xl glass-dark-card p-6 flex flex-col justify-between gap-6"
            >
              <div>
                {item.placeholder && (
                  <span className="inline-block mb-4 px-2.5 py-0.5 rounded-full border border-[var(--hair)] font-mono text-[10px] tracking-[0.12em] text-[var(--ink-muted)] uppercase bg-[var(--surface-bg)]/70">
                    Sample quote
                  </span>
                )}
                <blockquote className="font-manrope text-sm leading-relaxed text-[var(--ink-primary)]/85">
                  &ldquo;{item.quote}&rdquo;
                </blockquote>
              </div>
              <figcaption className="border-t border-[var(--hair)] pt-4">
                <div className="font-michroma text-xs tracking-[0.06em] text-[var(--ink-primary)] uppercase">
                  {item.name}
                </div>
                <div className="font-mono text-[11px] text-[var(--brand-accent)] mt-1">{item.role}</div>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}
