'use client';

import React, { useState } from 'react';
import { faq, getChapterLabel } from '@/content/dtfLanding';

export function DtfFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="relative z-20 py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
      style={{ backgroundColor: 'color-mix(in srgb, var(--page-bg) 94%, transparent)' }}
    >
      <div className="max-w-[880px] mx-auto">
        <div className="heading-scanline pb-1 flex items-center justify-between gap-4">
          <p data-eyebrow-reveal className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
            {faq.eyebrow}
          </p>
          <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
            {getChapterLabel('faq')}
          </span>
        </div>
        <h2 id="faq-title" data-word-heading className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)] mb-10">
          {faq.heading}
        </h2>

        <div className="divide-y divide-[var(--hair)] border-y border-[var(--hair)]">
          {faq.items.map((item, idx) => {
            const isOpen = openIndex === idx;
            const panelId = `faq-panel-${idx}`;
            return (
              <div
                key={item.q}
                data-stagger-row
                style={{ '--sd': `${idx * 55}ms` } as React.CSSProperties}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  className="w-full py-5 flex items-center justify-between gap-6 text-left group"
                >
                  <span className="font-manrope text-base md:text-lg font-semibold text-[var(--ink-primary)] group-hover:text-[var(--brand-accent)] transition-colors">
                    {item.q}
                  </span>
                  <span
                    className={`font-mono text-lg text-[var(--brand-accent)] shrink-0 transition-transform duration-300 ${
                      isOpen ? 'rotate-45' : ''
                    }`}
                    aria-hidden="true"
                  >
                    +
                  </span>
                </button>
                <div
                  id={panelId}
                  role="region"
                  data-open={isOpen ? 'true' : 'false'}
                  className="faq-accordion-content"
                >
                  <div className="faq-accordion-inner pb-5 pr-8 font-manrope text-sm leading-relaxed text-[var(--ink-muted)]">
                    {item.a}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
