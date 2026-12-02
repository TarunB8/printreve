'use client';

import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { getQualityTier, subscribeQuality } from '@/lib/adaptiveQuality';
import { clamp } from '@/lib/math';
import { getCachedBounds, getIsScrolling, onFrame, registerBounds } from '@/lib/scroll';

interface Speck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  a: number;
  c: string;
}

/**
 * Shared light-weight ambient backdrop across all non-story sections:
 * - Layer 1: two slow CMYK radial gradient glows (CSS 65s/85s transform drift)
 * - Layer 2: pre-rendered registration/crop mark + halftone dot SVG tile parallax
 * - Layer 3: <= 40 specks 2D canvas (30fps cap, paused off-screen / inside story zone / low tier)
 * Seamlessly fades out across Story Zone top/bottom seams so ambient & story canvases never run together.
 */
export function AmbientBackdrop() {
  const wrapRef = useRef<HTMLDivElement>(null);
  const marksRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const reducedRef = useRef(reduced);
  reducedRef.current = reduced;

  useEffect(() => {
    const wrap = wrapRef.current;
    const marks = marksRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !marks || !canvas) return;

    const storyEl = document.getElementById('story-zone');
    const unregStory = storyEl ? registerBounds(storyEl) : () => {};

    const ctx = canvas.getContext('2d');
    let specksVisible = !reduced && getQualityTier() !== 'low';
    const unsubQuality = subscribeQuality((p) => {
      specksVisible = !reducedRef.current && p.tier !== 'low';
      canvas.style.display = specksVisible ? 'block' : 'none';
    });
    canvas.style.display = specksVisible ? 'block' : 'none';

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas, { passive: true });

    let seed = 313;
    const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const colors = ['#D97745', '#35e0ff', '#ff3d9a', '#ffd23d'];
    const specks: Speck[] = Array.from({ length: 36 }, (_, i) => ({
      x: rand(),
      y: rand(),
      vx: (rand() - 0.5) * 0.008,
      vy: -0.004 - rand() * 0.006,
      r: 0.9 + rand() * 1.4,
      a: 0.14 + rand() * 0.22,
      c: colors[i % colors.length],
    }));

    let lastOpacity = -1;
    let lastMarksY = -999;
    let lastDrawTime = 0;

    const unsubFrame = onFrame((time, frame) => {
      // Fade smoothly out when viewport is inside #story-zone
      let ambientOpacity = 1;
      if (storyEl) {
        const sb = getCachedBounds(storyEl);
        const relTop = sb.top - frame.scrollY;
        const relBot = relTop + sb.height;
        const seam = frame.vh * 0.3;
        if (relTop < frame.vh && relBot > 0) {
          const fadeOut = clamp((relTop - (frame.vh - seam)) / Math.max(1, seam));
          const fadeIn = clamp((seam - relBot) / Math.max(1, seam));
          ambientOpacity = Math.max(fadeOut, fadeIn);
        }
      }

      if (Math.abs(ambientOpacity - lastOpacity) >= 0.02) {
        lastOpacity = ambientOpacity;
        wrap.style.opacity = ambientOpacity.toFixed(2);
      }

      if (ambientOpacity <= 0.02) return; // Never draw specks while inside Story Zone

      if (!reducedRef.current) {
        const shiftY = Math.round(((frame.scrollY / Math.max(1, frame.maxScroll)) * -48) * 10) / 10;
        if (Math.abs(shiftY - lastMarksY) >= 0.5) {
          lastMarksY = shiftY;
          marks.style.transform = `translate3d(0, ${shiftY}px, 0)`;
        }
      }

      // 30 fps capped 2D speck field (paused while actively scrolling so scroll stays 60fps)
      if (!specksVisible || document.hidden || !ctx || getIsScrolling()) return;
      if (time - lastDrawTime < 33) return;
      const dt = lastDrawTime ? Math.min(0.1, (time - lastDrawTime) / 1000) : 0.033;
      lastDrawTime = time;

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      for (const s of specks) {
        s.x += s.vx * dt;
        s.y += s.vy * dt;
        if (s.y < 0) s.y += 1;
        if (s.x < 0) s.x += 1;
        if (s.x > 1) s.x -= 1;
        ctx.globalAlpha = s.a;
        ctx.fillStyle = s.c;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    });

    return () => {
      unsubFrame();
      unregStory();
      unsubQuality();
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [reduced]);

  return (
    <div
      ref={wrapRef}
      aria-hidden="true"
      className="ambient-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
    >
      {/* Layer 1: two slow drifting radial CMYK/theme gradient fields */}
      <div className="ambient-glow ambient-glow-a" />
      <div className="ambient-glow ambient-glow-b" />

      {/* Layer 2: pre-rendered registration crop marks & halftone dots SVG tile */}
      <div ref={marksRef} className="ambient-print-marks absolute inset-[-80px]" />

      {/* Layer 3: subtle <=40 specks canvas (disabled on low tier & reduced-motion) */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" />
    </div>
  );
}
