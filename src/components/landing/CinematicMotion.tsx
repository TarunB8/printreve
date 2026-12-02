'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { clamp } from '@/lib/math';
import { getCachedBounds, getIsScrolling, onFrame, registerBounds } from '@/lib/scroll';
import { preloadGarmentModelsStaggered } from '@/components/studio/garments/ModelLoader';

export function CinematicMotion() {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // 1. Staggered idle preload for shared GLTF templates after initial Hero render
  useEffect(() => {
    preloadGarmentModelsStaggered();
  }, []);

  // 2. Scroll progress bar & parallax --py computed from cached bounds (0 layout reads in rAF)
  useEffect(() => {
    const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-glow]'));
    const cleanups = parallaxEls.map((el) => registerBounds(el));
    let lastP = -1;
    const lastShifts = new WeakMap<HTMLElement, number>();

    const unsub = onFrame((_t, frame) => {
      const p = clamp(frame.scrollY / frame.maxScroll);
      if (progressBarRef.current && Math.abs(p - lastP) > 0.0005) {
        lastP = p;
        progressBarRef.current.style.transform = `scaleX(${p.toFixed(4)})`;
      }

      if (!reduced && parallaxEls.length > 0) {
        for (const el of parallaxEls) {
          const b = getCachedBounds(el);
          const top = b.top - frame.scrollY;
          const bottom = top + b.height;
          if (bottom < -120 || top > frame.vh + 120) continue;
          const mid = (top + b.height * 0.5 - frame.vh * 0.5) / Math.max(1, frame.vh);
          const shift = Math.round(clamp(mid * -40, -40, 40) * 10) / 10;
          if (Math.abs((lastShifts.get(el) ?? 999) - shift) >= 0.4) {
            lastShifts.set(el, shift);
            el.style.setProperty('--py', `${shift}px`);
          }
        }
      }
    });

    return () => {
      unsub();
      cleanups.forEach((fn) => fn());
    };
  }, [reduced]);

  // 3. Fails-visible reveals (threshold: 0, rootMargin: -8%) for headings, eyebrows, rows, rings, seams
  useEffect(() => {
    const selector = '[data-word-heading], [data-eyebrow-reveal], [data-stagger-row], .ring-group, .seam-wipe';
    const targets = document.querySelectorAll<HTMLElement>(selector);
    if (reduced) {
      document.documentElement.classList.remove('motion-ok');
      targets.forEach((el) => el.classList.add('is-in'));
      return;
    }

    document.querySelectorAll<HTMLElement>('[data-word-heading]').forEach((h) => {
      if (h.dataset.wordsReady) return;
      h.dataset.wordsReady = '1';
      const text = h.textContent || '';
      const words = text.trim().split(/\s+/);
      h.textContent = '';
      words.forEach((w, idx) => {
        const mask = document.createElement('span');
        mask.className = 'word-mask';
        const inner = document.createElement('span');
        inner.className = 'word-inner';
        inner.style.setProperty('--wd', `${idx * 60}ms`);
        inner.textContent = w;
        mask.appendChild(inner);
        h.appendChild(mask);
        if (idx < words.length - 1) h.appendChild(document.createTextNode(' '));
      });
    });

    const vh = window.innerHeight;
    targets.forEach((t) => {
      if (t.getBoundingClientRect().top <= vh * 0.92) {
        t.classList.add('is-in');
      }
    });
    document.documentElement.classList.add('motion-ok');

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-in');
          io.unobserve(entry.target);
        });
      },
      { threshold: 0, rootMargin: '0px 0px -8% 0px' }
    );

    targets.forEach((t) => {
      if (!t.classList.contains('is-in')) io.observe(t);
    });
    return () => io.disconnect();
  }, [reduced]);

  // 4. Single delegated rAF-throttled pointer handler for .tilt-card & .magnetic-cta, paused during scroll
  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    let activeEl: HTMLElement | null = null;
    let activeKind: 'tilt' | 'mag' | null = null;
    let activeRect: DOMRect | null = null;
    let pendingX = 0;
    let pendingY = 0;
    let rafId = 0;

    const resetEl = (el: HTMLElement | null, kind: 'tilt' | 'mag' | null) => {
      if (!el || !kind) return;
      if (kind === 'tilt') {
        el.style.setProperty('--rx', '0deg');
        el.style.setProperty('--ry', '0deg');
      } else {
        el.style.setProperty('--tx', '0px');
        el.style.setProperty('--ty', '0px');
      }
    };

    const applyMove = () => {
      rafId = 0;
      if (!activeEl || !activeRect || getIsScrolling()) return;
      if (activeKind === 'tilt') {
        const x = (pendingX - activeRect.left) / Math.max(1, activeRect.width);
        const y = (pendingY - activeRect.top) / Math.max(1, activeRect.height);
        activeEl.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        activeEl.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        const ry = clamp((x - 0.5) * 8, -5, 5);
        const rx = clamp((0.5 - y) * 8, -5, 5);
        activeEl.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
        activeEl.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
      } else if (activeKind === 'mag') {
        const dx = clamp(((pendingX - activeRect.left) / Math.max(1, activeRect.width) - 0.5) * 12, -6, 6);
        const dy = clamp(((pendingY - activeRect.top) / Math.max(1, activeRect.height) - 0.5) * 12, -6, 6);
        activeEl.style.setProperty('--tx', `${dx.toFixed(1)}px`);
        activeEl.style.setProperty('--ty', `${dy.toFixed(1)}px`);
      }
    };

    const onPointerOver = (e: PointerEvent) => {
      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>('.tilt-card, .magnetic-cta');
      if (target === activeEl) return;
      resetEl(activeEl, activeKind);
      activeEl = target ?? null;
      activeKind = target ? (target.classList.contains('tilt-card') ? 'tilt' : 'mag') : null;
      activeRect = activeEl ? activeEl.getBoundingClientRect() : null;
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activeEl || getIsScrolling()) return;
      pendingX = e.clientX;
      pendingY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(applyMove);
      }
    };

    const onPointerOut = (e: PointerEvent) => {
      if (!activeEl) return;
      const related = e.relatedTarget as Node | null;
      if (!related || !activeEl.contains(related)) {
        resetEl(activeEl, activeKind);
        activeEl = null;
        activeKind = null;
        activeRect = null;
      }
    };

    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });

    return () => {
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerout', onPointerOut);
      resetEl(activeEl, activeKind);
    };
  }, [reduced]);

  return (
    <div
      ref={progressBarRef}
      aria-hidden="true"
      className="fixed top-[70px] inset-x-0 z-40 h-[2px] origin-left bg-[var(--brand-accent)] pointer-events-none"
      style={{ transform: 'scaleX(0)' }}
    />
  );
}
