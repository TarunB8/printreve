'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getChapterLabel, voices } from '@/content/dtfLanding';

export function DtfVoices() {
  const sectionRef = useRef<HTMLElement>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => setInView(entries.some((e) => e.isIntersecting)),
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const renderCard = (item: (typeof voices.items)[number], key: string, ariaHidden = false) => (
    <figure
      key={key}
      aria-hidden={ariaHidden || undefined}
      className="tilt-card min-w-[78vw] sm:min-w-[46vw] lg:w-[290px] lg:min-w-[290px] snap-start rounded-2xl glass-dark-card p-6 flex flex-col justify-between gap-6 shrink-0"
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
  );

  return (
    <section
      ref={sectionRef}
      className="relative bg-[var(--page-bg)]/84 py-20 md:py-28 px-4 sm:px-6 md:px-[6vw] border-t border-[var(--hair)]"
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

        {/* Mobile / tablet snap carousel */}
        <div className="flex lg:hidden gap-5 overflow-x-auto snap-x snap-mandatory pb-2">
          {voices.items.map((item, idx) => renderCard(item, `m-${idx}`))}
        </div>

        {/* Desktop smooth CSS auto-marquee (paused off-screen and on hover) */}
        <div className="hidden lg:block voices-marquee-wrap overflow-hidden">
          <div className="voices-marquee-track gap-5 py-2" data-paused={inView ? 'false' : 'true'}>
            {voices.items.map((item, idx) => renderCard(item, `a-${idx}`))}
            {voices.items.map((item, idx) => renderCard(item, `b-${idx}`, true))}
          </div>
        </div>
      </div>
    </section>
  );
}
