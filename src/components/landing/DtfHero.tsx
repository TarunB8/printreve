'use client';

import React, { useEffect, useRef, useState } from 'react';
import { getChapterLabel, hero } from '@/content/dtfLanding';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { clamp, easeOutCubic, lerp, pinProgressAt, range } from '@/lib/math';
import { getCachedBounds, onFrame, registerBounds } from '@/lib/scroll';
import { HeroCmykArtwork } from './Garments';
import { Garment3DShowcase } from './Garment3DShowcase';

const STAGE_VH = 215;
type LayerName = 'backdrop' | 'glow' | 'garment' | 'artwork' | 'film';
type Mote = { x: number; y: number; r: number; s: number; a: number };

export function DtfHero() {
  const rootRef = useRef<HTMLElement>(null);
  const layerRefs = useRef<Partial<Record<LayerName, HTMLDivElement>>>({});
  const artworkClipRef = useRef<HTMLDivElement>(null);
  const scanlineRef = useRef<HTMLDivElement>(null);
  const veilRef = useRef<HTMLDivElement>(null);
  const dustRef = useRef<HTMLCanvasElement>(null);
  const titleRef = useRef<HTMLDivElement>(null);
  const title2Ref = useRef<HTMLSpanElement>(null);
  const hudRef = useRef<HTMLDivElement>(null);
  const tempRef = useRef<HTMLSpanElement>(null);
  const timeRef = useRef<HTMLSpanElement>(null);
  const [heroGarmentColor, setHeroGarmentColor] = useState('#111318');
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const root = document.documentElement;
    const syncThemeColor = () => {
      setHeroGarmentColor(root.dataset.theme === 'dark' ? '#535C68' : '#111318');
    };
    syncThemeColor();
    const observer = new MutationObserver(syncThemeColor);
    observer.observe(root, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const c = dustRef.current;
    if (!c) return;
    const sync = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      c.width = Math.round(c.clientWidth * dpr);
      c.height = Math.round(c.clientHeight * dpr);
    };
    sync();
    const ro = new ResizeObserver(sync);
    ro.observe(c);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = dustRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let seed = 11;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const motes: Mote[] = Array.from({ length: 64 }, () => ({
      x: rand(),
      y: rand(),
      r: 0.4 + rand() * 1.6,
      s: 0.3 + rand(),
      a: 0.2 + rand() * 0.6,
    }));

    let lastP = -1;
    let lastTime = 0;

    const setLayer = (name: LayerName, y: number, scale = 1, opacity = 1, rotDeg = 0) => {
      const el = layerRefs.current[name];
      if (!el) return;
      el.style.transform = `translate3d(0, ${y}vh, 0) scale(${scale})${rotDeg ? ` rotate(${rotDeg}deg)` : ''}`;
      el.style.opacity = String(opacity);
    };

    const rootEl = rootRef.current;
    const unreg = registerBounds(rootEl);

    const unsub = onFrame((time, frame) => {
      const dt = lastTime ? Math.min(0.1, (time - lastTime) / 1000) : 1 / 60;
      lastTime = time;
      const root = rootRef.current;
      if (!root) return;
      const b = getCachedBounds(root);
      const { p, relBottom } = pinProgressAt(b.top, b.height, frame.scrollY, frame.vh);
      if (relBottom < 0) return;

      const veil = 1 - range(p, 0, 0.18);
      if (veil > 0.001 && !document.hidden) {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        const dpr = canvas.width / Math.max(1, w);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, w, h);
        ctx.fillStyle = '#D97745';
        for (const m of motes) {
          if (!reducedRef.current) {
            m.x += 0.006 * m.s * dt;
            m.y -= 0.004 * m.s * dt;
            if (m.x > 1) m.x -= 1;
            if (m.y < 0) m.y += 1;
          }
          ctx.globalAlpha = m.a * veil;
          ctx.beginPath();
          ctx.arc(m.x * w, (m.y - p * 0.6) * h, m.r * (1 + p * 3.5), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      if (Math.abs(p - lastP) < 0.0005) return;
      lastP = p;

      const exit = range(p, 0.78, 1);
      const rise = easeOutCubic(range(p, 0.04, 0.5));

      // Veil clears upward (0.00 - 0.18)
      if (veilRef.current) {
        veilRef.current.style.opacity = String(veil);
        veilRef.current.style.transform = `translate3d(0, ${-range(p, 0, 0.18) * 24}vh, 0) scale(${1 + range(p, 0, 0.18) * 0.25})`;
      }
      canvas.style.opacity = String(veil);

      // Backdrop & glow
      setLayer('backdrop', lerp(0, -4, p), 1, 1);
      setLayer('glow', lerp(10, 0, rise) - exit * 15, lerp(0.9, 1.05, rise), clamp(rise * 1.2) * (1 - exit));

      // Garment rises +30vh -> 0 with slow 1.0 -> 1.04 push-in, multi-plane <=8px parallax
      const garmentY = lerp(30, 0, rise) - exit * 30;
      const garmentScale = lerp(0.92, 1.04, rise);
      setLayer('garment', garmentY, garmentScale, 1 - exit * 0.35);

      // Artwork tracks garment slightly faster on exit and subtle 8px foreground parallax
      const artY = lerp(30, 0, rise) - exit * 34 - p * 0.8;
      setLayer('artwork', artY, garmentScale, 1 - exit * 0.35);

      // Printer-head scanline (0.28 - 0.50)
      const scan = range(p, 0.28, 0.5);
      if (artworkClipRef.current) {
        const bottomInset = (1 - scan) * 100;
        artworkClipRef.current.style.clipPath = `inset(0 0 ${bottomInset}% 0)`;
      }
      if (scanlineRef.current) {
        const scanOpacity = scan > 0.005 && scan < 0.985 ? 1 : 0;
        scanlineRef.current.style.opacity = String(scanOpacity);
        scanlineRef.current.style.top = `${scan * 100}%`;
      }

      // Film peels upward (0.50 - 0.70)
      const peel = easeOutCubic(range(p, 0.5, 0.7));
      setLayer('film', garmentY - peel * 110, garmentScale, (1 - peel) * 0.95, -peel * 4);

      // Gentle tail fade as DtfIntro overlaps ~20svh into view (no blank apron wall)
      if (layerRefs.current.backdrop) {
        layerRefs.current.backdrop.style.opacity = String(1 - exit * 0.65);
      }

      // Title resolves 0.08 - 0.24, yields 0.50 - 0.60
      const tIn = easeOutCubic(range(p, 0.08, 0.24));
      const t2In = easeOutCubic(range(p, 0.24, 0.36));
      const tOut = range(p, 0.5, 0.6);
      if (titleRef.current) {
        titleRef.current.style.opacity = String(tIn * (1 - tOut));
        titleRef.current.style.transform = `translate3d(0, ${-p * 6}vh, 0) scale(${lerp(1.06, 1, tIn)})`;
      }
      if (title2Ref.current) {
        title2Ref.current.style.opacity = String(t2In * (1 - tOut));
      }

      // HUD telemetry (0.02 - 0.10 in, 0.62 - 0.72 out)
      if (hudRef.current) {
        hudRef.current.style.opacity = String(range(p, 0.02, 0.1) * (1 - range(p, 0.62, 0.72)));
      }
      if (tempRef.current) {
        const temp = Math.round(lerp(25, 160, range(p, 0.02, 0.5)));
        tempRef.current.textContent = `${temp}°C`;
      }
      if (timeRef.current) {
        const sec = Math.round(lerp(0, 15, range(p, 0.28, 0.62)));
        timeRef.current.textContent = `${String(sec).padStart(2, '0')}s`;
      }
    }, rootEl);

    return () => {
      unsub();
      unreg();
    };
  }, []);

  return (
    <section ref={rootRef} id="top" className="relative bg-[var(--page-bg)]" style={{ height: `${STAGE_VH}svh` }}>
      <div className="sticky top-0 h-screen-s w-full overflow-hidden bg-[var(--page-bg)]">
        {/* 1. Backdrop + perspective heat-press table grid */}
        <div
          ref={(el) => {
            if (el) layerRefs.current.backdrop = el;
          }}
          className="absolute inset-0 will-change-transform"
          style={{
            background:
              'radial-gradient(ellipse 80% 65% at 50% 42%, var(--surface-bg) 0%, var(--page-bg) 75%)',
          }}
        >
          <div
            className="absolute inset-x-0 bottom-0 h-[34vh] opacity-30"
            style={{
              backgroundImage:
                'linear-gradient(to right, var(--hair) 1px, transparent 1px), linear-gradient(to bottom, var(--hair) 1px, transparent 1px)',
              backgroundSize: '48px 48px',
              transform: 'perspective(520px) rotateX(62deg) scale(1.4)',
              transformOrigin: 'bottom center',
              maskImage: 'linear-gradient(to top, rgba(0,0,0,1), transparent)',
            }}
          />
        </div>

        {/* 2. Studio Glow behind garment */}
        <div
          ref={(el) => {
            if (el) layerRefs.current.glow = el;
          }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div data-parallax-glow className="parallax-glow relative w-[min(76vw,520px)] aspect-square">
            <div className="absolute -left-10 top-6 w-72 h-72 rounded-full bg-[var(--brand-accent)]/20 blur-[90px]" />
            <div className="absolute -right-8 bottom-8 w-72 h-72 rounded-full bg-dtfMagenta/15 blur-[95px]" />
          </div>
        </div>
        {/* Subtle film grain + vignette on hero stage only */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{ background: 'radial-gradient(ellipse at center, transparent 58%, rgba(0,0,0,0.22) 100%)' }}
        />
        <div aria-hidden="true" className="film-grain-overlay pointer-events-none absolute inset-0" />

        {/* 3. Realistic 3D Garment Model */}
        <div
          ref={(el) => {
            if (el) layerRefs.current.garment = el;
          }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="h-[58vh] md:h-[68vh] w-[min(92vw,520px)]">
            <Garment3DShowcase
              garmentType="t-shirts"
              colorHex={heroGarmentColor}
              labelText=""
              autoRotate={false}
              initialYaw={0}
              budgetPriority={5}
              className="hero-garment w-full h-full"
            />
          </div>
        </div>

        {/* 4. Artwork + Printer-head scanline */}
        <div
          ref={(el) => {
            if (el) layerRefs.current.artwork = el;
          }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div className="h-[54vh] md:h-[62vh] aspect-[400/460] relative">
            <div className="absolute left-1/2 top-[43%] -translate-x-1/2 -translate-y-1/2 w-[38%] aspect-square">
              <div
                ref={artworkClipRef}
                className="w-full h-full"
                style={{ clipPath: 'inset(0 0 100% 0)' }}
              >
                <HeroCmykArtwork className="w-full h-full" />
              </div>
              <div
                ref={scanlineRef}
                className="absolute left-[-8%] right-[-8%] h-[2px] bg-[var(--brand-accent)] shadow-[0_0_16px_3px_var(--brand-accent)] opacity-0"
              />
            </div>
          </div>
        </div>

        {/* 5. Translucent milky PET film sheet */}
        <div
          ref={(el) => {
            if (el) layerRefs.current.film = el;
          }}
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
        >
          <div
            className="hero-spec-sweep relative overflow-hidden w-[min(78vw,430px)] h-[56vh] md:h-[64vh] rounded-2xl border border-[var(--glass-border)]"
            style={{
              background:
                'linear-gradient(135deg, rgba(255,255,255,0.22) 0%, rgba(233,237,245,0.08) 48%, rgba(53,224,255,0.08) 100%)',
              boxShadow: '0 20px 60px rgba(0,0,0,0.2), inset 0 1px 0 rgba(255,255,255,0.35)',
            }}
          />
        </div>

        {/* 6. Title */}
        <div
          ref={titleRef}
          className="absolute inset-x-0 top-[15vh] md:top-[13vh] z-20 flex flex-col items-center text-center px-4 pointer-events-none select-none will-change-transform"
          style={{ opacity: 0 }}
        >
          <h1 className="font-michroma text-dtf-hero text-[var(--ink-primary)] uppercase">{hero.title}</h1>
          <span
            ref={title2Ref}
            className="mt-2 font-michroma text-[clamp(0.85rem,2vw,1.6rem)] tracking-[0.38em] text-[var(--brand-accent)] uppercase"
            style={{ opacity: 0 }}
          >
            {hero.title2}
          </span>
        </div>

        {/* 7. Telemetry HUD */}
        <div
          ref={hudRef}
          className="pointer-events-none absolute inset-4 top-20 md:inset-8 md:top-24 z-20 flex flex-col justify-between font-mono text-dtf-label text-[var(--ink-muted)] uppercase"
          style={{ opacity: 0 }}
          aria-hidden="true"
        >
          <div className="flex justify-between items-start gap-4">
            <div className="brackets px-3.5 py-2 text-[var(--ink-primary)]">
              <span className="text-[var(--ink-muted)] block">Press temp</span>
              <span ref={tempRef} className="text-[var(--brand-accent)] tabular-nums font-semibold">25°C</span>
            </div>
            <div className="brackets px-3.5 py-2 text-right text-[var(--ink-primary)]">
              <span className="text-[var(--ink-muted)] block">Press time</span>
              <span ref={timeRef} className="text-[var(--ink-primary)] tabular-nums font-semibold">00s</span>
            </div>
          </div>
          <div className="flex justify-between items-end gap-4">
            <span>{hero.site}</span>
            <span aria-hidden="true" className="text-[var(--ink-muted)]/60">{getChapterLabel('top')}</span>
            <span className="text-[var(--brand-accent)] font-semibold">Scroll ↓</span>
          </div>
        </div>

        {/* 8. Opening milky veil + seeded adhesive-powder canvas */}
        <div
          ref={veilRef}
          className="hero-veil absolute inset-0 z-30 flex flex-col items-center justify-center text-center px-6 pointer-events-none bg-[var(--page-bg)]/95"
        >
          <p className="font-mono text-dtf-label text-[var(--brand-accent)] font-semibold uppercase mb-4">{hero.kicker}</p>
          <p className="font-michroma text-[clamp(1.1rem,2.6vw,2rem)] tracking-[0.18em] text-[var(--ink-primary)] uppercase">
            Scroll to peel the film ↓
          </p>
        </div>
        <canvas
          ref={dustRef}
          className="absolute inset-0 z-30 w-full h-full pointer-events-none"
          aria-hidden="true"
        />
      </div>
    </section>
  );
}
