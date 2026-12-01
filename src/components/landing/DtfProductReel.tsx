'use client';

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { intro, range } from '@/content/dtfLanding';
import { clamp, pinProgress, range as mapRange } from '@/lib/math';
import { onFrame } from '@/lib/scroll';
import { SoonShape } from './Garments';
import { Garment3DShowcase } from './Garment3DShowcase';

const SECTION_VH = 220;

export function DtfProductReel() {
  const rootRef = useRef<HTMLElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLOListElement>(null);
  const cardRefs = useRef<HTMLLIElement[]>([]);
  const barRef = useRef<HTMLSpanElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let lastP = -1;
    return onFrame(() => {
      const root = rootRef.current;
      const viewport = viewportRef.current;
      const track = trackRef.current;
      if (!root || !viewport || !track) return;
      const { p, rect, vh } = pinProgress(root);
      if (rect.bottom < 0 || rect.top > vh) return;
      if (Math.abs(p - lastP) < 0.00005) return;
      lastP = p;

      const vw = window.innerWidth;
      const k = mapRange(p, 0.04, 0.96);
      const travel = Math.max(0, track.scrollWidth - viewport.clientWidth + 32);
      track.style.transform = `translate3d(${-k * travel}px, 0, 0)`;

      const vpRect = viewport.getBoundingClientRect();
      const focusCenter = vpRect.left + vpRect.width * 0.42;
      let nearest = 0;
      let best = Infinity;
      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const r = card.getBoundingClientRect();
        const off = (r.left + r.width / 2 - focusCenter) / Math.max(1, vpRect.width);
        const a = clamp(Math.abs(off) * 1.15);
        card.style.opacity = String(1 - a * 0.55);
        card.style.transform = `scale(${1 - a * 0.05})`;
        if (Math.abs(off) < best) {
          best = Math.abs(off);
          nearest = i;
        }
      });

      if (barRef.current) barRef.current.style.transform = `scaleX(${k})`;
      if (countRef.current) countRef.current.textContent = `0${nearest + 1}`;
    });
  }, []);

  return (
    <section
      ref={rootRef}
      id="range"
      aria-labelledby="range-title"
      className="relative bg-[var(--page-bg)] border-t border-[var(--hair)]"
      style={{ height: `${SECTION_VH}svh` }}
    >
      <div className="sticky top-0 flex h-screen-s flex-col justify-center overflow-hidden pt-20 md:flex-row md:items-center md:pt-0">
        <div className="relative z-20 shrink-0 bg-[var(--page-bg)] px-4 sm:px-6 md:w-[34vw] md:pl-[6vw] md:pr-8">
          <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">{intro.eyebrow}</p>
          <h2 id="range-title" className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)]">
            {intro.heading}
          </h2>
          <p className="mt-5 max-w-[26rem] font-manrope text-[0.95rem] leading-relaxed text-[var(--ink-muted)] max-md:hidden">
            {intro.body}
          </p>
          <div
            className="mt-8 flex items-center gap-4 font-mono text-dtf-label text-[var(--ink-muted)] uppercase max-md:hidden"
            aria-hidden="true"
          >
            <span>
              <span ref={countRef} className="text-[var(--ink-primary)] font-bold">
                01
              </span>{' '}
              / 0{range.length}
            </span>
            <span className="relative h-px w-32 bg-[var(--hair)]">
              <span
                ref={barRef}
                className="absolute inset-0 origin-left bg-[var(--brand-accent)]"
                style={{ transform: 'scaleX(0)' }}
              />
            </span>
          </div>
        </div>

        <div ref={viewportRef} className="mt-8 min-w-0 flex-1 overflow-hidden md:mt-0">
          <ol
            ref={trackRef}
            className="flex gap-5 pl-4 pr-8 will-change-transform sm:pl-6 md:gap-7 md:pl-4 md:pr-16"
          >
            {range.map((entry, i) => (
              <li
                key={entry.title}
                ref={(el) => {
                  if (el) cardRefs.current[i] = el;
                }}
                className="w-[74vw] shrink-0 origin-bottom sm:w-[46vw] md:w-[clamp(17rem,25vw,24rem)]"
              >
                <Link href={entry.href} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl glass-dark-card p-4 flex items-center justify-center">
                    <span className="absolute top-3.5 left-3.5 z-10 rounded-full bg-[#171717] px-3 py-1 font-mono text-[0.625rem] tracking-[0.14em] text-white uppercase">
                      {entry.soon ? 'COMING SOON' : entry.tag}
                    </span>
                    <span className="absolute bottom-3.5 right-3.5 z-10 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[10px] text-[#D97745] font-semibold border border-[rgba(23,23,23,0.08)] shadow-xs opacity-90 group-hover:opacity-100 transition-opacity">
                      Explore &rarr;
                    </span>

                    <div className="w-full h-full transition-transform duration-500 group-hover:scale-105">
                      {entry.garment === 'tee' && (
                        <Garment3DShowcase
                          garmentType="t-shirts"
                          colorHex="#1c202b"
                          labelText=""
                          autoRotate
                        />
                      )}
                      {entry.garment === 'hoodie' && (
                        <Garment3DShowcase
                          garmentType="hoodies"
                          colorHex={entry.color}
                          labelText=""
                          autoRotate
                        />
                      )}
                      {entry.garment === 'cap' && (
                        <Garment3DShowcase
                          garmentType="caps"
                          colorHex={entry.color}
                          labelText=""
                          autoRotate
                          initialYaw={-0.35}
                        />
                      )}
                      {entry.garment === 'soon' && <SoonShape />}
                    </div>
                  </div>

                  <div className="mt-4 flex gap-4">
                    <span className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold">0{i + 1}</span>
                    <div>
                      <h3 className="font-michroma text-[0.95rem] tracking-[0.08em] text-[var(--ink-primary)] uppercase group-hover:text-[var(--brand-accent)] transition-colors">
                        {entry.title}
                      </h3>
                      <p className="mt-1.5 font-manrope text-[0.875rem] leading-relaxed text-[var(--ink-muted)]">
                        {entry.body}
                      </p>
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
