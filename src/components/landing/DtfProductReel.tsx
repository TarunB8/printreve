'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { getChapterLabel, intro, range } from '@/content/dtfLanding';
import { clamp, lerp, pinProgressAt, range as mapRange } from '@/lib/math';
import { getCachedBounds, onFrame, registerBounds } from '@/lib/scroll';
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
  const hintRef = useRef<HTMLDivElement>(null);

  const [activeCardIdx, setActiveCardIdx] = useState(0);
  const metricsRef = useRef({ vpWidth: 960, span: 1, cardCenters: [0, 0, 0, 0] });

  // Single-position model refs (no React state per frame)
  const scrollPosRef = useRef(0);
  const offsetRef = useRef(0);
  const currentRef = useRef(0);
  const spanRef = useRef(1);
  const velRef = useRef(0);
  const isDraggingRef = useRef(false);
  const movedRef = useRef(false);
  const dragStartRef = useRef({ x: 0, startOffset: 0, lastX: 0, lastTime: 0 });
  const interactedRef = useRef(false);

  const dismissHint = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      if (hintRef.current) {
        hintRef.current.style.opacity = '0';
        hintRef.current.style.pointerEvents = 'none';
      }
    }
  };

  const stepCard = (dir: -1 | 1) => {
    dismissHint();
    const firstCard = cardRefs.current[0];
    const stepSize = firstCard ? firstCard.offsetWidth + 24 : 340;
    const span = spanRef.current;
    const scrollPos = scrollPosRef.current;
    offsetRef.current = clamp(offsetRef.current + dir * stepSize, -scrollPos, span - scrollPos);
    velRef.current = 0;
  };

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    const handleWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 0) {
        e.preventDefault();
        dismissHint();
        const span = spanRef.current;
        const scrollPos = scrollPosRef.current;
        offsetRef.current = clamp(offsetRef.current + e.deltaX, -scrollPos, span - scrollPos);
        velRef.current = 0;
      }
    };

    viewport.addEventListener('wheel', handleWheel, { passive: false });
    return () => viewport.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const rootEl = rootRef.current;
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    if (!rootEl || !viewportEl || !trackEl) return;

    const measureReel = () => {
      const vpWidth = viewportEl.clientWidth || 960;
      const span = Math.max(1, trackEl.scrollWidth - vpWidth + 32);
      const cardCenters = cardRefs.current.map((card) =>
        card ? card.offsetLeft + card.offsetWidth * 0.5 : 0
      );
      metricsRef.current = { vpWidth, span, cardCenters };
      spanRef.current = span;
    };
    measureReel();

    const ro = new ResizeObserver(measureReel);
    ro.observe(viewportEl);
    ro.observe(trackEl);
    const unreg = registerBounds(rootEl);

    let lastCount = -1;
    let lastSmoothed = -9999;

    const unsub = onFrame((_t, frame) => {
      const root = rootRef.current;
      const track = trackRef.current;
      if (!root || !track) return;

      const b = getCachedBounds(root);
      const { p, relTop, relBottom } = pinProgressAt(b.top, b.height, frame.scrollY, frame.vh);
      if (relBottom < 0 || relTop > frame.vh) return;

      const { vpWidth, span, cardCenters } = metricsRef.current;

      const k = mapRange(p, 0.04, 0.96);
      const scrollPos = k * span;
      scrollPosRef.current = scrollPos;

      // Inertia when not actively dragging
      if (!isDraggingRef.current && Math.abs(velRef.current) >= 0.05) {
        offsetRef.current = clamp(
          offsetRef.current + velRef.current,
          -scrollPos,
          span - scrollPos
        );
        velRef.current *= 0.92;
      } else if (!isDraggingRef.current && Math.abs(velRef.current) < 0.05) {
        velRef.current = 0;
      }

      offsetRef.current = clamp(offsetRef.current, -scrollPos, span - scrollPos);

      const finalPos = clamp(scrollPos + offsetRef.current, 0, span);
      const smoothed = Math.abs(finalPos - currentRef.current) < 0.1
        ? finalPos
        : lerp(currentRef.current, finalPos, 0.12);
      currentRef.current = smoothed;

      // Skip DOM writes when change is sub-epsilon
      if (Math.abs(smoothed - lastSmoothed) < 0.25 && lastCount !== -1) return;
      lastSmoothed = smoothed;

      // Velocity-proportional skewX (±4 deg max, compositor-only) + 3D perspective depth
      const rawSkew = clamp(frame.velocity * -1.4 + velRef.current * -0.18, -4, 4);
      const skew = Math.abs(rawSkew) < 0.08 ? 0 : rawSkew;
      track.style.transform = `translate3d(${-smoothed.toFixed(1)}px, 0, 0) skewX(${skew.toFixed(2)}deg)`;

      const focusCenter = vpWidth * 0.42;
      let nearest = 0;
      let best = Infinity;

      cardRefs.current.forEach((card, i) => {
        if (!card) return;
        const centerX = (cardCenters[i] ?? 0) - smoothed;
        const off = (centerX - focusCenter) / Math.max(1, vpWidth);
        const a = clamp(Math.abs(off) * 1.15);
        const rotY = clamp(-off * 12, -6, 6);
        const zShift = -a * 40;
        card.style.opacity = (1 - a * 0.52).toFixed(3);
        card.style.transform = `perspective(1000px) rotateY(${rotY.toFixed(2)}deg) translate3d(0, 0, ${zShift.toFixed(1)}px) scale(${(1 - a * 0.05).toFixed(4)})`;
        if (Math.abs(off) < best) {
          best = Math.abs(off);
          nearest = i;
        }
      });

      const combinedProgress = span > 0 ? clamp(smoothed / span) : 0;
      if (barRef.current) barRef.current.style.transform = `scaleX(${combinedProgress.toFixed(4)})`;
      if (nearest !== lastCount) {
        lastCount = nearest;
        if (countRef.current) countRef.current.textContent = `0${nearest + 1}`;
        setActiveCardIdx(nearest);
      }
    }, rootEl);

    return () => {
      unsub();
      unreg();
      ro.disconnect();
    };
  }, []);

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const viewport = viewportRef.current;
    if (!viewport) return;

    dismissHint();
    isDraggingRef.current = true;
    movedRef.current = false;
    velRef.current = 0;
    dragStartRef.current = {
      x: e.clientX,
      startOffset: offsetRef.current,
      lastX: e.clientX,
      lastTime: performance.now(),
    };

    try {
      viewport.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unavailable
    }
    viewport.style.cursor = 'grabbing';
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    const viewport = viewportRef.current;
    const dx = e.clientX - dragStartRef.current.x;

    if (Math.abs(dx) > 6 && !movedRef.current) {
      movedRef.current = true;
      viewport?.classList.add('is-dragging');
    }

    const span = spanRef.current;
    const scrollPos = scrollPosRef.current;
    offsetRef.current = clamp(
      dragStartRef.current.startOffset - dx,
      -scrollPos,
      span - scrollPos
    );

    const now = performance.now();
    const dt = Math.max(8, now - dragStartRef.current.lastTime);
    const stepDx = e.clientX - dragStartRef.current.lastX;
    velRef.current = (-stepDx / dt) * 16;
    dragStartRef.current.lastX = e.clientX;
    dragStartRef.current.lastTime = now;
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    const viewport = viewportRef.current;
    if (viewport) {
      try {
        if (viewport.hasPointerCapture(e.pointerId)) {
          viewport.releasePointerCapture(e.pointerId);
        }
      } catch {
        // ignore
      }
      viewport.style.cursor = 'grab';
      viewport.classList.remove('is-dragging');
    }
  };

  const handleClickCapture = (e: React.MouseEvent<HTMLDivElement>) => {
    if (movedRef.current) {
      e.preventDefault();
      e.stopPropagation();
      movedRef.current = false;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      stepCard(1);
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      stepCard(-1);
    }
  };

  return (
    <section
      ref={rootRef}
      id="range"
      aria-labelledby="range-title"
      className="relative -mt-[16svh] bg-transparent border-t border-[var(--hair)]"
      style={{
        height: `${SECTION_VH}svh`,
        background: 'linear-gradient(to bottom, transparent 0%, color-mix(in srgb, var(--page-bg) 88%, transparent) 12%, color-mix(in srgb, var(--page-bg) 88%, transparent) 100%)',
      }}
    >
      <div className="sticky top-0 flex h-screen-s flex-col justify-center overflow-hidden pt-20 md:flex-row md:items-center md:pt-0">
        <div
          className="relative z-20 shrink-0 rounded-r-2xl px-4 py-4 sm:px-6 md:w-[34vw] md:pl-[6vw] md:pr-8"
          style={{ backgroundColor: 'color-mix(in srgb, var(--surface-bg) 92%, transparent)' }}
        >
          <div className="heading-scanline pb-1 flex items-center justify-between gap-3">
            <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase" data-reveal>
              {intro.eyebrow}
            </p>
            <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
              {getChapterLabel('range')}
            </span>
          </div>
          <h2 id="range-title" className="mt-4 font-michroma text-dtf-display text-[var(--ink-primary)]" data-reveal>
            {intro.heading}
          </h2>
          <p className="mt-5 max-w-[26rem] font-manrope text-[0.95rem] leading-relaxed text-[var(--ink-muted)] max-md:hidden">
            {intro.body}
          </p>

          <div className="mt-6 md:mt-8 flex items-center gap-4 font-mono text-dtf-label text-[var(--ink-muted)] uppercase">
            <span>
              <span ref={countRef} className="text-[var(--ink-primary)] font-bold">
                01
              </span>{' '}
              / 0{range.length}
            </span>
            <span className="relative h-px w-24 sm:w-32 bg-[var(--hair)]" aria-hidden="true">
              <span
                ref={barRef}
                className="absolute inset-0 origin-left bg-[var(--brand-accent)]"
                style={{ transform: 'scaleX(0)' }}
              />
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => stepCard(-1)}
                aria-label="Previous garment"
                className="w-8 h-8 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => stepCard(1)}
                aria-label="Next garment"
                className="w-8 h-8 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)] text-[var(--ink-primary)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)] flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        <div
          ref={viewportRef}
          tabIndex={0}
          role="region"
          aria-roledescription="carousel"
          aria-label="Product range"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onClickCapture={handleClickCapture}
          onKeyDown={handleKeyDown}
          className="relative mt-8 min-w-0 flex-1 overflow-hidden md:mt-0 cursor-grab select-none touch-pan-y focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-accent)] rounded-2xl"
        >
          {/* Interaction hint chip */}
          <div
            ref={hintRef}
            aria-hidden="true"
            className="pointer-events-none absolute top-3 right-6 z-30 rounded-full border border-[var(--hair)] bg-[var(--surface-bg)]/95 px-3 py-1 font-mono text-[10px] tracking-[0.14em] text-[var(--ink-muted)] uppercase transition-opacity duration-500"
          >
            Drag or scroll &harr;
          </div>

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
                <Link href={entry.href} draggable={false} className="group block">
                  <div className="relative aspect-[4/5] overflow-hidden rounded-2xl glass-dark-card p-4 flex items-center justify-center">
                    <span
                      className={`absolute top-3.5 left-3.5 z-10 rounded-full px-3 py-1 font-mono text-[0.625rem] tracking-[0.14em] uppercase transition-all duration-300 ${
                        activeCardIdx === i
                          ? 'bg-[var(--brand-accent)] text-white translate-y-0'
                          : 'bg-[#171717] text-white'
                      }`}
                    >
                      {entry.soon ? 'COMING SOON' : entry.tag}
                    </span>
                    <span className="absolute bottom-3.5 right-3.5 z-10 rounded-full bg-white/90 px-2.5 py-1 font-mono text-[10px] text-[#D97745] font-semibold border border-[rgba(23,23,23,0.08)] shadow-xs opacity-90 group-hover:opacity-100 transition-opacity">
                      Explore &rarr;
                    </span>

                    <div className="reel-card-3d w-full h-full transition-transform duration-500 group-hover:scale-105">
                      {entry.garment === 'tee' && (
                        <Garment3DShowcase
                          garmentType="t-shirts"
                          colorHex="#1c202b"
                          labelText=""
                          autoRotate
                          initialYaw={0.436}
                          preferLive={activeCardIdx === i}
                          budgetPriority={4}
                        />
                      )}
                      {entry.garment === 'hoodie' && (
                        <Garment3DShowcase
                          garmentType="hoodies"
                          colorHex={entry.color}
                          labelText=""
                          autoRotate
                          initialYaw={0.436}
                          preferLive={activeCardIdx === i}
                          budgetPriority={4}
                        />
                      )}
                      {entry.garment === 'cap' && (
                        <Garment3DShowcase
                          garmentType="caps"
                          colorHex={entry.color}
                          labelText=""
                          autoRotate
                          initialYaw={0.436}
                          preferLive={activeCardIdx === i}
                          budgetPriority={4}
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
