'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getChapterLabel, voices } from '@/content/dtfLanding';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export function DtfVoices() {
  const sectionRef = useRef<HTMLElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const inViewRef = useRef(false);
  const [isHovered, setIsHovered] = useState(false);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Gentle right-to-left auto-scroll that users can also manually scroll or step with arrows
  useEffect(() => {
    if (reducedMotion) return;
    const scroller = scrollerRef.current;
    if (!scroller) return;

    let rafId = 0;
    let lastTime = 0;

    const tick = (time: number) => {
      rafId = requestAnimationFrame(tick);
      if (!lastTime) {
        lastTime = time;
        return;
      }
      const dt = Math.min(0.05, (time - lastTime) / 1000);
      lastTime = time;

      if (!inViewRef.current || pausedRef.current || document.hidden) return;
      const halfWidth = scroller.scrollWidth / 2;
      if (halfWidth <= 0) return;

      scroller.scrollLeft += 34 * dt;
      if (scroller.scrollLeft >= halfWidth) {
        scroller.scrollLeft -= halfWidth;
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [reducedMotion]);

  const scrollByCard = (dir: -1 | 1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    pausedRef.current = true;
    const halfWidth = scroller.scrollWidth / 2;
    if (dir === -1 && scroller.scrollLeft <= 10 && halfWidth > 0) {
      scroller.scrollLeft = halfWidth;
    }
    scroller.scrollBy({ left: dir * 360, behavior: 'smooth' });
    window.setTimeout(() => {
      if (!isHovered) pausedRef.current = false;
    }, 1200);
  };

  const renderCard = (item: (typeof voices.items)[number], key: string, ariaHidden = false) => (
    <figure
      key={key}
      aria-hidden={ariaHidden || undefined}
      className="tilt-card w-[80vw] sm:w-[330px] md:w-[350px] snap-start rounded-2xl glass-dark-card p-6 flex flex-col justify-between gap-6 shrink-0"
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

        <div className="mt-4 mb-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <h2 data-word-heading className="font-michroma text-dtf-display text-[var(--ink-primary)]">
            {voices.heading}
          </h2>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Scroll reviews left"
              className="w-10 h-10 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)] hover:border-[var(--brand-accent)] text-[var(--ink-primary)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Scroll reviews right"
              className="w-10 h-10 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)] hover:border-[var(--brand-accent)] text-[var(--ink-primary)] flex items-center justify-center transition-colors cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div
          ref={scrollerRef}
          onMouseEnter={() => {
            setIsHovered(true);
            pausedRef.current = true;
          }}
          onMouseLeave={() => {
            setIsHovered(false);
            pausedRef.current = false;
          }}
          onTouchStart={() => {
            pausedRef.current = true;
          }}
          onTouchEnd={() => {
            window.setTimeout(() => {
              pausedRef.current = false;
            }, 1500);
          }}
          className="flex gap-5 overflow-x-auto pb-3 pt-1 [scrollbar-width:thin] [mask-image:linear-gradient(90deg,transparent,black_3%,black_97%,transparent)]"
        >
          {voices.items.map((item, idx) => renderCard(item, `a-${idx}`))}
          {voices.items.map((item, idx) => renderCard(item, `b-${idx}`, true))}
        </div>
      </div>
    </section>
  );
}
