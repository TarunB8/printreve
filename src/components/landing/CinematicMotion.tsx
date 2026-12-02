'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { clamp } from '@/lib/math';
import { onFrame } from '@/lib/scroll';

export function CinematicMotion() {
  const progressBarRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();

  // 1. Scroll progress bar & parallax --py driven strictly via existing rAF loop
  useEffect(() => {
    const parallaxEls = Array.from(document.querySelectorAll<HTMLElement>('[data-parallax-glow]'));
    return onFrame(() => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const p = clamp(window.scrollY / maxScroll);
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${p})`;
      }

      if (!reduced) {
        const vh = window.innerHeight;
        for (const el of parallaxEls) {
          const r = el.getBoundingClientRect();
          if (r.bottom < -120 || r.top > vh + 120) continue;
          const mid = (r.top + r.height * 0.5 - vh * 0.5) / vh;
          const shift = clamp(mid * -40, -40, 40);
          el.style.setProperty('--py', `${shift.toFixed(1)}px`);
        }
      }
    });
  }, [reduced]);

  // 2. Fails-visible reveals (threshold: 0, rootMargin: -8%) for headings, eyebrows, rows, rings, seams
  useEffect(() => {
    const selector = '[data-word-heading], [data-eyebrow-reveal], [data-stagger-row], .ring-group, .seam-wipe';
    const targets = document.querySelectorAll<HTMLElement>(selector);
    if (reduced) {
      document.documentElement.classList.remove('motion-ok');
      targets.forEach((el) => el.classList.add('is-in'));
      return;
    }

    // Wrap words inside [data-word-heading] once cleanly without altering text copy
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

    // Reveal initial-fold elements BEFORE enabling CSS hide-before-reveal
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

  // 3. Cursor-aware 3D tilt cards (max 5 deg) & Magnetic CTAs (up to 6px) on desktop fine pointers
  useEffect(() => {
    if (reduced) return;
    if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;

    const tiltCards = Array.from(document.querySelectorAll<HTMLElement>('.tilt-card'));
    const magnetics = Array.from(document.querySelectorAll<HTMLElement>('.magnetic-cta'));

    const cleanups: Array<() => void> = [];

    tiltCards.forEach((card) => {
      const onMove = (e: MouseEvent) => {
        const r = card.getBoundingClientRect();
        const x = (e.clientX - r.left) / Math.max(1, r.width);
        const y = (e.clientY - r.top) / Math.max(1, r.height);
        card.style.setProperty('--mx', `${(x * 100).toFixed(1)}%`);
        card.style.setProperty('--my', `${(y * 100).toFixed(1)}%`);
        const ry = (x - 0.5) * 8; // max ~4-5 deg
        const rx = (0.5 - y) * 8;
        card.style.setProperty('--rx', `${clamp(rx, -5, 5).toFixed(2)}deg`);
        card.style.setProperty('--ry', `${clamp(ry, -5, 5).toFixed(2)}deg`);
      };
      const onLeave = () => {
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      };
      card.addEventListener('mousemove', onMove);
      card.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        card.removeEventListener('mousemove', onMove);
        card.removeEventListener('mouseleave', onLeave);
      });
    });

    magnetics.forEach((btn) => {
      const onMove = (e: MouseEvent) => {
        const r = btn.getBoundingClientRect();
        const dx = ((e.clientX - r.left) / Math.max(1, r.width) - 0.5) * 12;
        const dy = ((e.clientY - r.top) / Math.max(1, r.height) - 0.5) * 12;
        btn.style.setProperty('--tx', `${clamp(dx, -6, 6).toFixed(1)}px`);
        btn.style.setProperty('--ty', `${clamp(dy, -6, 6).toFixed(1)}px`);
      };
      const onLeave = () => {
        btn.style.setProperty('--tx', '0px');
        btn.style.setProperty('--ty', '0px');
      };
      btn.addEventListener('mousemove', onMove);
      btn.addEventListener('mouseleave', onLeave);
      cleanups.push(() => {
        btn.removeEventListener('mousemove', onMove);
        btn.removeEventListener('mouseleave', onLeave);
      });
    });

    return () => cleanups.forEach((fn) => fn());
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
