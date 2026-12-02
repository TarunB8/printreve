'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { getChapterLabel, process, why } from '@/content/dtfLanding';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { clamp, easeOutCubic, range } from '@/lib/math';
import { getCachedBounds, onFrame, registerBounds, scrollToHash } from '@/lib/scroll';

const LazyProcessStage = dynamic(() => import('./process/ProcessStage'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-[#06070a] text-[#e9edf5]/60 font-mono text-xs uppercase tracking-[0.16em]">
      Preparing 3D DTF stage…
    </div>
  ),
});

// Target story timeline progress t anchored to each [data-beat] panel center
const BEAT_T = [0.04, 0.25, 0.46, 0.66, 0.85, 0.94, 1.0];

export function DtfStoryZone() {
  const zoneRef = useRef<HTMLElement>(null);
  const beatRefs = useRef<Array<HTMLDivElement | null>>([]);
  const tempRef = useRef<HTMLSpanElement>(null);
  const recRef = useRef<HTMLSpanElement>(null);
  const letterboxTopRef = useRef<HTMLDivElement>(null);
  const letterboxBottomRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);
  const isInViewRef = useRef(false);

  const reducedMotion = useReducedMotion();
  const [activeBeat, setActiveBeat] = useState(0);
  const [nearViewport, setNearViewport] = useState(false);
  const [use3D, setUse3D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
    const isLowEnd = cores <= 2 || mem <= 2;
    if (!reducedMotion && !isLowEnd && !webglFailed) {
      setUse3D(true);
    } else {
      setUse3D(false);
    }
  }, [reducedMotion, webglFailed]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('scrubtest') === '1' || params.get('t') !== null) {
      setNearViewport(true);
      setUse3D(true);
      isInViewRef.current = true;
      return;
    }

    const el = zoneRef.current;
    if (!el) return;

    const mountIo = new IntersectionObserver(
      (entries) => setNearViewport(entries.some((e) => e.isIntersecting)),
      { rootMargin: '350px 0px' }
    );
    mountIo.observe(el);

    const viewIo = new IntersectionObserver(
      (entries) => {
        isInViewRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.01 }
    );
    viewIo.observe(el);

    return () => {
      mountIo.disconnect();
      viewIo.disconnect();
    };
  }, []);

  // Piecewise-linear t anchored to cached [data-beat] panel centers (zero per-frame layout reads)
  useEffect(() => {
    const zoneEl = zoneRef.current;
    if (!zoneEl) return;

    const cleanups: Array<() => void> = [registerBounds(zoneEl)];
    beatRefs.current.forEach((bEl) => {
      if (bEl) cleanups.push(registerBounds(bEl));
    });

    let lastP = -1;
    let lastActive = -1;
    let lastTemp = -1;
    let lastSecs = -1;

    const unsub = onFrame((_t, frame) => {
      const els = beatRefs.current;
      const count = els.length;
      if (count < 2) return;

      const viewCenter = frame.scrollY + frame.vh * 0.52;
      const firstEl = els[0];
      const lastEl = els[count - 1];
      const firstB = firstEl ? getCachedBounds(firstEl) : null;
      const lastB = lastEl ? getCachedBounds(lastEl) : null;
      const firstC = firstB ? firstB.top + firstB.height * 0.5 : 0;
      const lastC = lastB ? lastB.top + lastB.height * 0.5 : 0;

      let p = BEAT_T[0];
      if (viewCenter <= firstC) {
        p = BEAT_T[0];
      } else if (viewCenter >= lastC) {
        p = BEAT_T[BEAT_T.length - 1];
      } else {
        let prevC = firstC;
        for (let i = 0; i < count - 1; i++) {
          const nextEl = els[i + 1];
          const nextB = nextEl ? getCachedBounds(nextEl) : null;
          const nextC = nextB ? nextB.top + nextB.height * 0.5 : prevC;
          if (viewCenter >= prevC && viewCenter <= nextC) {
            const local = clamp((viewCenter - prevC) / Math.max(1, nextC - prevC));
            p = BEAT_T[i] + (BEAT_T[i + 1] - BEAT_T[i]) * local;
            break;
          }
          prevC = nextC;
        }
      }

      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;
      progressRef.current = p;

      const stepIdx = clamp(Math.floor(range(p, 0.04, 0.88) * process.legs.length), 0, process.legs.length - 1);
      if (stepIdx !== lastActive) {
        lastActive = stepIdx;
        setActiveBeat(stepIdx);
      }

      const pressProgress = easeOutCubic(range(p, 0.68, 0.88));
      const nextTemp = Math.round(pressProgress * 160);
      if (tempRef.current && nextTemp !== lastTemp) {
        lastTemp = nextTemp;
        tempRef.current.textContent = String(nextTemp);
      }

      const nextSecs = Math.round(p * 18);
      if (recRef.current && nextSecs !== lastSecs) {
        lastSecs = nextSecs;
        recRef.current.textContent = `00:${String(nextSecs).padStart(2, '0')}`;
      }

      const lb = range(p, 0.16, 0.24) * (1 - range(p, 0.94, 0.99));
      if (letterboxTopRef.current) {
        letterboxTopRef.current.style.transform = `scaleY(${lb.toFixed(3)})`;
      }
      if (letterboxBottomRef.current) {
        letterboxBottomRef.current.style.transform = `scaleY(${lb.toFixed(3)})`;
      }
    }, zoneEl);

    return () => {
      unsub();
      cleanups.forEach((fn) => fn());
    };
  }, []);

  const jumpToBeat = (index: number) => {
    const el = beatRefs.current[index];
    if (!el) return;
    el.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'center' });
  };

  const showCinematic3D = use3D && nearViewport;

  return (
    <section
      id="story-zone"
      ref={zoneRef}
      className="relative overflow-clip bg-[#06070a] text-[#e9edf5] contain-layout"
    >
      {/* Top 30svh gradient seam (page background <-> #06070a) */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[30svh] w-full"
        style={{
          background: 'linear-gradient(to bottom, var(--page-bg) 0%, #06070a 100%)',
        }}
      />

      {/* Sticky full-screen 3D backdrop (mobile: top 55svh; desktop: 100svh full-bleed) */}
      <div className="sticky top-0 z-0 h-[55svh] lg:h-[100svh] mb-[-55svh] lg:mb-[-100svh] w-full overflow-hidden bg-[#06070a]">
        {showCinematic3D && (
          <LazyProcessStage
            progressRef={progressRef}
            isInViewRef={isInViewRef}
            onWebGLError={() => setWebglFailed(true)}
          />
        )}

        {/* Neutral dark radial vignette + baked grain */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'radial-gradient(ellipse at center, transparent 48%, rgba(6,7,10,0.68) 100%)',
          }}
        />
        <div aria-hidden="true" className="film-grain-overlay pointer-events-none absolute inset-0" />

        {/* Thin #06070a letterbox bars (<= 4% height, never cyan) */}
        <div
          ref={letterboxTopRef}
          aria-hidden="true"
          className="pointer-events-none absolute top-0 inset-x-0 h-3.5 bg-[#06070a] origin-top"
          style={{ transform: 'scaleY(0)' }}
        />
        <div
          ref={letterboxBottomRef}
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 inset-x-0 h-3.5 bg-[#06070a] origin-bottom"
          style={{ transform: 'scaleY(0)' }}
        />

        {/* Minimal HUD: REC, Heat Press 0->160 C, Skip button & clickable step rail */}
        <div className="pointer-events-none absolute inset-x-4 sm:inset-x-8 top-[84px] flex items-start justify-between gap-4 font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#e9edf5]">
          <div className="brackets px-3 py-1.5 bg-[#06070a]/80 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
            <span>REC</span>
            <span ref={recRef} className="tabular-nums text-[#c9ccd3]">
              00:00
            </span>
          </div>

          <div className="flex items-center gap-3 pointer-events-auto">
            <div className="brackets px-3 py-1.5 bg-[#06070a]/80 text-right">
              <div className="text-[#c9ccd3]/75">{process.counterLabel}</div>
              <div className="text-sm sm:text-base font-bold text-[#E88758] tabular-nums">
                <span ref={tempRef}>0</span> °C
              </div>
            </div>
            <a
              href="#studio"
              onClick={(e) => {
                e.preventDefault();
                scrollToHash('#studio');
              }}
              className="rounded-full border border-white/20 bg-[#0d0f14]/90 px-3 py-1.5 font-mono text-[10px] tracking-[0.12em] text-[#e9edf5] hover:border-[#35e0ff] hover:text-[#35e0ff] uppercase transition-colors"
            >
              Skip animation &darr;
            </a>
          </div>
        </div>

        {/* Bottom Step Navigation Rail */}
        <nav
          aria-label="Process steps"
          className="hidden sm:flex pointer-events-auto absolute bottom-5 left-1/2 -translate-x-1/2 items-center gap-2 rounded-full border border-white/15 bg-[#0d0f14]/90 px-4 py-2"
        >
          {process.legs.map((step, i) => {
            const isCurrent = activeBeat === i;
            return (
              <button
                key={step.title}
                type="button"
                aria-current={isCurrent ? 'step' : undefined}
                onClick={() => jumpToBeat(i)}
                className={`px-2.5 py-1 rounded-full font-mono text-[10px] uppercase tracking-[0.12em] transition-colors ${
                  isCurrent
                    ? 'bg-[#35e0ff] text-[#06070a] font-bold'
                    : 'text-[#c9ccd3]/75 hover:text-white'
                }`}
              >
                0{i + 1} · {step.title}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Normal-flow Story Panels floating cleanly over the sticky backdrop */}
      <div className="relative z-10 max-w-[1200px] mx-auto px-4 sm:px-6 md:px-[6vw] pt-[46svh] lg:pt-[18svh] pb-20 space-y-[32svh] lg:space-y-[42svh] pointer-events-none">
        {/* Process Heading Anchor */}
        <div id="process" className="scroll-mt-24 max-w-[36rem] pointer-events-auto">
          <div className="rounded-2xl border border-white/15 bg-[#0d0f14]/95 p-6 sm:p-8 shadow-lg">
            <div className="flex items-center justify-between gap-3">
              <p data-eyebrow-reveal className="font-mono text-dtf-label text-[#E88758] font-semibold uppercase">
                {process.eyebrow}
              </p>
              <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[#c9ccd3]/70">
                {getChapterLabel('process')}
              </span>
            </div>
            <h2
              id="process-title"
              data-word-heading
              className="mt-3 font-michroma text-dtf-display text-[#e9edf5]"
            >
              {process.heading}
            </h2>
          </div>
        </div>

        {/* 5 Process Step Panels alternating left / right */}
        {process.legs.map((step, i) => {
          const isRight = i % 2 === 1;
          return (
            <div
              key={step.step}
              ref={(el) => {
                beatRefs.current[i] = el;
              }}
              data-beat={i}
              className={`max-w-[28rem] pointer-events-auto ${isRight ? 'lg:ml-auto' : 'lg:mr-auto'}`}
            >
              <article
                className={`rounded-2xl border p-6 sm:p-7 bg-[#0d0f14]/95 transition-colors ${
                  activeBeat === i ? 'border-[#35e0ff]/75' : 'border-white/15'
                }`}
              >
                <div className="flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.16em]">
                  <span className="text-[#E88758] font-semibold">{step.step}</span>
                  <span className="text-[#35e0ff]">0{i + 1} / 05</span>
                </div>
                <h3 className="mt-3 font-michroma text-lg text-[#e9edf5] uppercase tracking-[0.06em]">
                  {step.title}
                </h3>
                <p className="mt-2.5 font-manrope text-sm leading-relaxed text-[#c9ccd3]">
                  {step.body}
                </p>
              </article>
            </div>
          );
        })}

        {/* Hero Beat (Beat 5): Tee turning + "What is DTF printing?" intro */}
        <div
          id="why-dtf"
          ref={(el) => {
            beatRefs.current[5] = el;
          }}
          data-beat="5"
          className="scroll-mt-24 max-w-[44rem] pointer-events-auto"
        >
          <div className="rounded-2xl border border-white/15 bg-[#0d0f14]/95 p-6 sm:p-9 space-y-5">
            <div className="flex items-center justify-between gap-4">
              <p data-eyebrow-reveal className="font-mono text-dtf-label text-[#E88758] font-semibold uppercase">
                {why.eyebrow}
              </p>
              <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[#c9ccd3]/70">
                {getChapterLabel('why-dtf')}
              </span>
            </div>
            <h2 data-word-heading className="font-michroma text-dtf-display text-[#e9edf5]">
              {why.heading}
            </h2>
            <p data-reveal className="font-manrope text-base leading-relaxed text-[#c9ccd3]">
              {why.body}
            </p>
          </div>
        </div>

        {/* Macro Beat (Beat 6): Print close-up backdrop with DTF Glossary, 6 Benefits, Good to Know, Studio CTA */}
        <div
          ref={(el) => {
            beatRefs.current[6] = el;
          }}
          data-beat="6"
          className="pointer-events-auto space-y-10 pb-12"
        >
          {/* 5-Term Glossary */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {why.terms.map((item) => (
              <div
                key={item.term}
                data-reveal
                className="rounded-2xl border border-white/15 bg-[#0d0f14]/95 p-5 space-y-2"
              >
                <h3 className="font-mono text-dtf-label text-[#E88758] font-semibold uppercase">
                  {item.term}
                </h3>
                <p className="font-manrope text-sm leading-relaxed text-[#c9ccd3]">{item.def}</p>
              </div>
            ))}
          </div>

          {/* 6 Benefit Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {why.benefits.map((b) => (
              <div
                key={b.title}
                data-reveal
                className="rounded-2xl border border-white/15 bg-[#0d0f14]/95 p-6 space-y-2"
              >
                <h3 className="font-michroma text-xs tracking-[0.08em] text-[#35e0ff] uppercase">
                  {b.title}
                </h3>
                <p className="font-manrope text-sm leading-relaxed text-[#c9ccd3]">{b.body}</p>
              </div>
            ))}
          </div>

          {/* Good to know + Design yours CTA */}
          <div className="rounded-2xl border border-white/15 bg-[#0d0f14]/95 p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
            <div className="space-y-4 max-w-[44rem]">
              <h3 className="font-michroma text-sm tracking-[0.08em] text-[#e9edf5] uppercase">
                Good to know
              </h3>
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-5 font-manrope text-sm">
                {why.goodToKnow.map((row) => (
                  <div key={row.label} className="space-y-1">
                    <dt className="font-mono text-dtf-label text-[#E88758] uppercase font-semibold">
                      {row.label}
                    </dt>
                    <dd className="text-[#c9ccd3] leading-relaxed">{row.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <Link
              href="/studio"
              className="magnetic-cta shrink-0 h-12 px-7 rounded-full bg-[#E88758] hover:bg-[#D97745] text-white font-manrope text-sm font-bold inline-flex items-center justify-center transition-colors"
            >
              Design yours in the 3D Studio &rarr;
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom 30svh gradient seam (#06070a <-> page background) */}
      <div
        aria-hidden="true"
        className="pointer-events-none h-[30svh] w-full"
        style={{
          background: 'linear-gradient(to bottom, #06070a 0%, var(--page-bg) 100%)',
        }}
      />
    </section>
  );
}
