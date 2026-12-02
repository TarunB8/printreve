'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { process } from '@/content/dtfLanding';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { clamp, easeOutCubic, pinProgressAt, range } from '@/lib/math';
import { getCachedBounds, onFrame, registerBounds, scrollToHash } from '@/lib/scroll';

const LazyProcessStage = dynamic(() => import('./process/ProcessStage'), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-[380px] flex items-center justify-center bg-[#06070a] text-[#e9edf5]/60 font-mono text-xs uppercase tracking-[0.16em]">
      Preparing 3D DTF stage…
    </div>
  ),
});

const SECTION_VH = 480;
const FALLBACK_VH = 260;
const WINDOW = [0.06, 0.92] as const;

const NODES: [number, number][] = [
  [120, 420],
  [340, 200],
  [600, 420],
  [860, 200],
  [1080, 420],
];

const LEGS = NODES.slice(0, -1).map(([x0, y0], i) => {
  const [x1, y1] = NODES[i + 1];
  return `M ${x0} ${y0} C ${x0 + 90} ${y0}, ${x1 - 90} ${y1}, ${x1} ${y1}`;
});

export function DtfProcess() {
  const rootRef = useRef<HTMLElement>(null);
  const legRefs = useRef<SVGPathElement[]>([]);
  const nodeRefs = useRef<SVGGElement[]>([]);
  const filmRef = useRef<SVGGElement>(null);
  const tempRef = useRef<HTMLSpanElement>(null);
  const tempBarRef = useRef<HTMLSpanElement>(null);
  const recRef = useRef<HTMLSpanElement>(null);
  const readyCaptionRef = useRef<HTMLDivElement>(null);
  const letterboxTopRef = useRef<HTMLDivElement>(null);
  const letterboxBottomRef = useRef<HTMLDivElement>(null);
  const beatFlashRef = useRef<HTMLDivElement>(null);

  const progressRef = useRef(0);
  const isInViewRef = useRef(false);

  const reducedMotion = useReducedMotion();
  const [leg, setLeg] = useState(0);
  const [nearViewport, setNearViewport] = useState(false);
  const [use3D, setUse3D] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Detect capability once on mount (fallback on low-end or reduced-motion)
  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
    const isLowEnd = cores <= 4 || mem <= 4;
    if (!reducedMotion && !isLowEnd && !webglFailed) {
      setUse3D(true);
    } else {
      setUse3D(false);
    }
  }, [reducedMotion, webglFailed]);

  // Continuous near-viewport mount/evict + strict in-view pause for WebGL budget <= 2
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('scrubtest') === '1' || params.get('t') !== null) {
      setNearViewport(true);
      setUse3D(true);
      isInViewRef.current = true;
      return;
    }

    const el = rootRef.current;
    if (!el) return;

    const mountIo = new IntersectionObserver(
      (entries) => {
        setNearViewport(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: '180px 0px' }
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

  // Single rAF scroll subscription (cached bounds, skips SVG work when 3D stage is active)
  useEffect(() => {
    let lastP = -1;
    let current = 0;
    const rootEl = rootRef.current;
    const unreg = registerBounds(rootEl);

    const pathLengths = !use3D
      ? legRefs.current.map((p) => (p ? p.getTotalLength() : 0))
      : [];

    const unsub = onFrame((_t, frame) => {
      const root = rootRef.current;
      if (!root) return;
      const b = getCachedBounds(root);
      const { p, relTop, relBottom } = pinProgressAt(b.top, b.height, frame.scrollY, frame.vh);
      if (relBottom < 0 || relTop > frame.vh) return;
      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;

      progressRef.current = p;

      const u = range(p, ...WINDOW) * process.legs.length;
      const activeStep = clamp(Math.floor(u), 0, process.legs.length - 1);
      if (activeStep !== current) {
        current = activeStep;
        setLeg(activeStep);
        if (beatFlashRef.current) {
          beatFlashRef.current.style.opacity = '0.16';
          window.setTimeout(() => {
            if (beatFlashRef.current) beatFlashRef.current.style.opacity = '0';
          }, 120);
        }
      }

      const letterbox = range(p, 0.16, 0.24) * (1 - range(p, 0.94, 0.99));
      if (letterboxTopRef.current) {
        letterboxTopRef.current.style.transform = `scaleY(${letterbox.toFixed(3)})`;
      }
      if (letterboxBottomRef.current) {
        letterboxBottomRef.current.style.transform = `scaleY(${letterbox.toFixed(3)})`;
      }

      if (!use3D) {
        const activeCurve = clamp(Math.floor(u), 0, LEGS.length - 1);
        legRefs.current.forEach((path, i) => {
          if (!path) return;
          const k = easeOutCubic(clamp(u - i));
          path.style.strokeDashoffset = String(1 - k);
          if (i === activeCurve && filmRef.current) {
            const len = pathLengths[i] || 1;
            const pt = path.getPointAtLength(len * k);
            filmRef.current.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
          }
        });

        nodeRefs.current.forEach((node, i) => {
          if (!node) return;
          const nProgress = clamp((u - i + 0.35) * 1.4);
          node.style.opacity = String(0.32 + nProgress * 0.68);
        });
      }

      // Heat press 0->160 C mapping during beats 4-5 via refs only
      const pressProgress = easeOutCubic(clamp(u - 3));
      if (tempRef.current) {
        tempRef.current.textContent = String(Math.round(pressProgress * 160));
      }
      if (tempBarRef.current) {
        tempBarRef.current.style.transform = `scaleX(${pressProgress.toFixed(4)})`;
      }
      if (recRef.current) {
        const secs = Math.round(p * 18);
        recRef.current.textContent = `00:${String(secs).padStart(2, '0')}`;
      }
      if (readyCaptionRef.current) {
        readyCaptionRef.current.style.opacity = String(range(p, 0.91, 0.95));
      }
    }, rootEl);

    return () => {
      unsub();
      unreg();
    };
  }, [use3D]);

  const currentLeg = process.legs[leg];
  const showCinematic3D = use3D && nearViewport;

  return (
    <section
      ref={rootRef}
      id="process"
      aria-labelledby="process-title"
      className="relative bg-[var(--page-bg)] border-t border-[var(--hair)]"
      style={{ height: `${use3D ? SECTION_VH : FALLBACK_VH}svh` }}
    >
      <div className="sticky top-0 flex h-screen-s flex-col overflow-hidden px-4 pt-20 pb-6 sm:px-6 md:px-[6vw] md:pt-22">
        {/* Header Row */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-3">
              <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase" data-reveal>
                {process.eyebrow}
              </p>
              <span aria-hidden="true" className="font-mono text-[11px] tracking-[0.18em] text-[var(--ink-muted)]/70">
                04 / 10
              </span>
            </div>
            <h2
              id="process-title"
              className="mt-1.5 max-w-[26ch] font-michroma text-[clamp(1.25rem,2.6vw,2.2rem)] leading-tight text-[var(--ink-primary)]"
              data-reveal
            >
              {process.heading}
            </h2>
          </div>

          <div className="flex items-center gap-4">
            {!use3D && (
              <p className="font-mono text-dtf-label text-[var(--ink-muted)] uppercase" aria-live="off">
                {process.counterLabel}{' '}
                <span ref={tempRef} className="text-[var(--brand-accent)] tabular-nums font-bold">
                  0
                </span>{' '}
                °C
              </p>
            )}
            <a
              href="#why-dtf"
              onClick={(e) => {
                e.preventDefault();
                scrollToHash('#why-dtf');
              }}
              className="rounded-full border border-[var(--hair)] bg-[var(--surface-bg)]/80 px-3 py-1 font-mono text-[10px] tracking-[0.12em] text-[var(--ink-muted)] hover:border-[var(--brand-accent)] hover:text-[var(--brand-accent)] uppercase transition-colors"
            >
              Skip animation &darr;
            </a>
          </div>
        </div>

        {use3D ? (
          /* CINEMATIC 3D STAGE + SLIM PROGRESS RAIL */
          <div className="mt-4 flex flex-1 min-h-0 flex-col justify-between gap-3">
            {/* Dark Studio Stage Card */}
            <div className="relative w-full min-h-[380px] h-[54svh] lg:h-[64svh] rounded-2xl border border-white/15 bg-[#06070a] overflow-hidden shadow-2xl">
              {showCinematic3D && (
                <LazyProcessStage
                  progressRef={progressRef}
                  isInViewRef={isInViewRef}
                  onWebGLError={() => setWebglFailed(true)}
                />
              )}

              {/* Subtle vignette + film grain overlay */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0"
                style={{
                  background: 'radial-gradient(ellipse at center, transparent 52%, rgba(0,0,0,0.62) 100%)',
                }}
              />
              <div aria-hidden="true" className="film-grain-overlay pointer-events-none absolute inset-0" />
              {/* Cinematic letterbox bars & beat transition flash (compositor-only) */}
              <div
                ref={letterboxTopRef}
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-5 bg-black/85 origin-top"
                style={{ transform: 'scaleY(0)' }}
              />
              <div
                ref={letterboxBottomRef}
                aria-hidden="true"
                className="pointer-events-none absolute bottom-0 inset-x-0 h-5 bg-black/85 origin-bottom"
                style={{ transform: 'scaleY(0)' }}
              />
              <div
                ref={beatFlashRef}
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-[#35e0ff] transition-opacity duration-200"
                style={{ opacity: 0 }}
              />

              {/* HUD Corner Brackets + REC Timecode + Heat Press Counter */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 sm:inset-4 flex flex-col justify-between font-mono text-[10px] sm:text-[11px] tracking-[0.14em] uppercase text-[#e9edf5]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="brackets px-3 py-1.5 bg-black/70 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    <span>REC</span>
                    <span ref={recRef} className="tabular-nums text-[#c9ccd3]">
                      00:00
                    </span>
                  </div>

                  <div className="brackets px-3 py-1.5 bg-black/70 text-right">
                    <div className="text-[#8b909b]">{process.counterLabel}</div>
                    <div className="text-[#35e0ff] tabular-nums font-bold text-xs">
                      <span ref={tempRef}>0</span> °C
                    </div>
                    <div className="mt-1 h-1 w-24 rounded-full bg-white/15 overflow-hidden">
                      <span
                        ref={tempBarRef}
                        className="block h-full w-full origin-left bg-gradient-to-r from-[#35e0ff] via-[#ff3d9a] to-[#ff6a2b]"
                        style={{ transform: 'scaleX(0)' }}
                      />
                    </div>
                  </div>
                </div>

                {/* Ready to wear caption */}
                <div
                  ref={readyCaptionRef}
                  style={{ opacity: 0 }}
                  className="self-center mb-12 lg:mb-4 px-3 py-1 rounded-full bg-black/60 border border-white/15 text-[#35e0ff] font-michroma text-[10px] tracking-[0.18em]"
                >
                  Ready to wear.
                </div>
              </div>

              {/* Desktop Lower-Left Step Overlay */}
              <div
                key={leg}
                aria-live="polite"
                className="hidden lg:block pointer-events-none absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/85 via-black/45 to-transparent p-6 pt-12 animate-[leg-in_0.45s_cubic-bezier(0.2,0.7,0.1,1)]"
              >
                <p className="font-mono text-[11px] tracking-[0.16em] text-[#35e0ff] uppercase">
                  {currentLeg.step} · 0{leg + 1} / 0{process.legs.length}
                </p>
                <h3 className="mt-1 font-michroma text-lg tracking-[0.06em] text-white uppercase">
                  {currentLeg.title}
                </h3>
                <p className="mt-1 max-w-[38rem] font-manrope text-sm text-[#e9edf5]/85">
                  {currentLeg.body}
                </p>
              </div>
            </div>

            {/* Mobile Step Bottom Sheet */}
            <div className="lg:hidden rounded-xl border border-[var(--hair)] bg-[var(--surface-bg)] p-3.5" aria-live="polite">
              <div className="flex items-center justify-between font-mono text-[10px] text-[var(--brand-accent)] uppercase">
                <span>
                  {currentLeg.step} · 0{leg + 1}/0{process.legs.length}
                </span>
                <span className="text-[var(--ink-muted)]">{process.counterNote}</span>
              </div>
              <h3 className="mt-0.5 font-michroma text-xs tracking-[0.08em] text-[var(--ink-primary)] uppercase">
                {currentLeg.title}
              </h3>
              <p className="mt-1 font-manrope text-xs leading-snug text-[var(--ink-muted)]">{currentLeg.body}</p>
            </div>

            {/* Slim SVG Progress Rail (reusing 5 nodes) */}
            <div className="order-first lg:order-last flex items-center justify-between gap-2 px-1 py-1">
              {process.legs.map((item, i) => {
                const isActive = i === leg;
                const isDone = i < leg;
                return (
                  <div
                    key={item.step}
                    aria-current={isActive ? 'step' : undefined}
                    className="flex flex-1 items-center gap-2"
                  >
                    <span
                      className={`w-6 h-6 rounded-full font-mono text-[10px] font-bold flex items-center justify-center shrink-0 border transition-colors ${
                        isActive
                          ? 'bg-[var(--brand-accent)] text-[var(--accent-fg)] border-[var(--brand-accent)]'
                          : isDone
                          ? 'bg-[var(--ink-primary)] text-[var(--page-bg)] border-[var(--ink-primary)]'
                          : 'bg-[var(--surface-bg)] text-[var(--ink-muted)] border-[var(--hair)]'
                      }`}
                    >
                      {i + 1}
                    </span>
                    <span
                      className={`hidden sm:inline font-mono text-[10px] tracking-[0.12em] uppercase truncate ${
                        isActive ? 'text-[var(--brand-accent)] font-semibold' : 'text-[var(--ink-muted)]'
                      }`}
                    >
                      {item.title}
                    </span>
                    {i < process.legs.length - 1 && (
                      <span
                        className={`h-px flex-1 transition-colors ${
                          isDone ? 'bg-[var(--brand-accent)]' : 'bg-[var(--hair)]'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* PROGRESSIVE ENHANCEMENT FALLBACK: ORIGINAL 2D SVG ROADMAP */
          <>
            <div className="mt-4 md:hidden border-b border-[var(--hair)] pb-3">
              <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
                {currentLeg.step} · {leg + 1}/{process.legs.length}
              </p>
              <h3 className="mt-1 font-michroma text-sm tracking-[0.08em] text-[var(--ink-primary)] uppercase">
                {currentLeg.title}
              </h3>
              <p className="mt-1 font-manrope text-xs leading-relaxed text-[var(--ink-muted)]">{currentLeg.body}</p>
            </div>

            <div className="relative flex min-h-0 flex-1 items-center">
              <svg
                viewBox="0 0 1200 640"
                preserveAspectRatio="xMidYMid meet"
                className="h-auto max-h-full w-full"
                role="img"
                aria-label="Five-step DTF printing process from artwork to heat press and peel"
              >
                <defs>
                  <linearGradient id="dtf-process-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#D97745" />
                    <stop offset="50%" stopColor="#ff3d9a" />
                    <stop offset="100%" stopColor="#35e0ff" />
                  </linearGradient>
                </defs>

                {LEGS.map((d, i) => (
                  <path
                    key={`g-${i}`}
                    d={d}
                    fill="none"
                    stroke="var(--ink-primary)"
                    strokeOpacity="0.14"
                    strokeWidth="2"
                    strokeDasharray="4 7"
                  />
                ))}

                {LEGS.map((d, i) => (
                  <path
                    key={`l-${i}`}
                    ref={(el) => {
                      if (el) legRefs.current[i] = el;
                    }}
                    d={d}
                    pathLength={1}
                    fill="none"
                    stroke="url(#dtf-process-grad)"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeDasharray="1 1"
                    strokeDashoffset="1"
                  />
                ))}

                {NODES.map(([cx, cy], i) => (
                  <g
                    key={i}
                    ref={(el) => {
                      if (el) nodeRefs.current[i] = el;
                    }}
                    transform={`translate(${cx} ${cy})`}
                    style={{ opacity: i === 0 ? 1 : 0.35 }}
                  >
                    <circle r="34" fill="var(--surface-bg)" stroke="var(--hair)" strokeWidth="1.5" />
                    <circle r="42" fill="none" stroke="var(--brand-accent)" strokeOpacity="0.3" strokeWidth="1" />

                    {i === 0 && (
                      <path d="M-10 -12 H4 L10 -6 V12 H-10 Z M2 -12 V-6 H10" fill="none" stroke="#D97745" strokeWidth="2" />
                    )}
                    {i === 1 && (
                      <path d="M-13 -4 H13 V8 H-13 Z M-8 -12 H8 V-4 H-8 Z M-7 8 V13 H7 V8" fill="none" stroke="var(--ink-primary)" strokeWidth="2" />
                    )}
                    {i === 2 && (
                      <g fill="#D97745">
                        <circle cx="-7" cy="-6" r="2.2" />
                        <circle cx="5" cy="-8" r="2" />
                        <circle cx="0" cy="0" r="2.5" />
                        <circle cx="-6" cy="7" r="2" />
                        <circle cx="7" cy="6" r="2.2" />
                      </g>
                    )}
                    {i === 3 && (
                      <path d="M-10 8 C-10 -2 -2 -2 -2 -10 M0 10 C0 0 8 0 8 -8 M-14 12 H14" fill="none" stroke="#ff3d9a" strokeWidth="2" strokeLinecap="round" />
                    )}
                    {i === 4 && (
                      <path d="M-13 -8 H13 M-10 -2 H10 V10 H-10 Z" fill="none" stroke="var(--ink-primary)" strokeWidth="2" />
                    )}

                    <text
                      y="62"
                      textAnchor="middle"
                      fill="var(--ink-primary)"
                      fontFamily="IBM Plex Mono, monospace"
                      fontSize="12"
                      fontWeight="600"
                      letterSpacing="2"
                    >
                      {process.legs[i].title.toUpperCase()}
                    </text>
                  </g>
                ))}

                <g ref={filmRef} transform={`translate(${NODES[0][0]} ${NODES[0][1]})`}>
                  <rect
                    x="-14"
                    y="-10"
                    width="28"
                    height="20"
                    rx="4"
                    fill="var(--surface-bg)"
                    fillOpacity="0.92"
                    stroke="var(--brand-accent)"
                    strokeWidth="2"
                  />
                </g>
              </svg>
            </div>

            <div className="hidden md:grid gap-4 border-t border-[var(--hair)] pt-5 md:grid-cols-[auto_1fr_auto] md:items-end md:gap-10">
              <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase">
                {currentLeg.step} · {leg + 1}/{process.legs.length}
              </p>
              <div key={leg} className="animate-[leg-in_0.6s_cubic-bezier(0.2,0.7,0.1,1)]" aria-live="polite">
                <h3 className="font-michroma text-[1.25rem] tracking-[0.08em] text-[var(--ink-primary)] uppercase">
                  {currentLeg.title}
                </h3>
                <p className="mt-1.5 max-w-[42rem] font-manrope text-[0.95rem] leading-relaxed text-[var(--ink-muted)]">
                  {currentLeg.body}
                </p>
              </div>
              <div className="flex gap-1.5" aria-hidden="true">
                {process.legs.map((_, i) => (
                  <span
                    key={i}
                    className={`h-1 w-8 rounded-full transition-colors duration-500 ${
                      i <= leg ? 'bg-[var(--brand-accent)]' : 'bg-[var(--hair)]'
                    }`}
                  />
                ))}
              </div>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
