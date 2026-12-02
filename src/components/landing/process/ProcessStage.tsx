'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { getQualityProfile, subscribeQuality } from '@/lib/adaptiveQuality';
import { acquireWebGLSlot } from '@/lib/webglBudget';
import { registerPerfRenderer } from '@/lib/perfTelemetry';
import { createProcessScene, ProcessSceneHandle, ScrubDebugState } from './ProcessScene';

export interface ScrubFrameResult {
  t: number;
  meanRgb: [number, number, number];
  lumStddev: number;
  pctWithin25: number;
  flat: boolean;
  debug: ScrubDebugState;
}

declare global {
  interface Window {
    __printreveScrubTest?: {
      done: boolean;
      fixedT: number | null;
      flaggedCount: number;
      frames: ScrubFrameResult[];
    };
  }
}

interface ProcessStageProps {
  progressRef: React.MutableRefObject<number>;
  isInViewRef: React.MutableRefObject<boolean>;
  onWebGLError?: () => void;
  onSnapshot?: (url: string) => void;
}

export default function ProcessStage({ progressRef, isInViewRef, onWebGLError, onSnapshot }: ProcessStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });
  const pointerDirtyRef = useRef(false);
  const onSnapshotRef = useRef(onSnapshot);
  onSnapshotRef.current = onSnapshot;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const releaseSlot = acquireWebGLSlot('landing-process-stage', 4, () => {
      // Slot evicted cleanly if needed by higher-priority stage
    });

    const profile = getQualityProfile();
    let renderer: THREE.WebGLRenderer;
    let sceneHandle: ProcessSceneHandle;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: true,
        preserveDrawingBuffer: false,
      });
    } catch {
      releaseSlot();
      onWebGLError?.();
      return;
    }

    const unregisterPerf = registerPerfRenderer('process-stage', renderer);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLError?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const applyQuality = () => {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getQualityProfile().dprCap));
    };
    applyQuality();
    const unsubQuality = subscribeQuality(applyQuality);

    renderer.setSize(container.clientWidth || 800, container.clientHeight || 450);
    renderer.setClearColor('#06070a', 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    sceneHandle = createProcessScene(renderer, profile.particleCount);
    sceneHandle.compileAsync().catch(() => {});

    const params = new URLSearchParams(window.location.search);
    const isScrubTest = params.get('scrubtest') === '1';
    const rawT = params.get('t');
    const fixedT = rawT !== null && !Number.isNaN(Number(rawT)) ? Math.max(0, Math.min(1, Number(rawT))) : null;

    if (isScrubTest || fixedT !== null) {
      const sampleCanvas = document.createElement('canvas');
      sampleCanvas.width = 64;
      sampleCanvas.height = 36;
      const sCtx = sampleCanvas.getContext('2d', { willReadFrequently: true });

      const analyzeFrame = (tVal: number): ScrubFrameResult => {
        sceneHandle.update(tVal, 0, 0, 0);
        const debug = sceneHandle.inspectFrame();
        let meanR = 0;
        let meanG = 0;
        let meanB = 0;
        let lumStddev = 0;
        let pctWithin25 = 0;

        if (sCtx) {
          sCtx.clearRect(0, 0, 64, 36);
          sCtx.drawImage(renderer.domElement, 0, 0, 64, 36);
          const data = sCtx.getImageData(0, 0, 64, 36).data;
          const n = data.length / 4;
          const lums = new Float32Array(n);
          for (let i = 0; i < n; i++) {
            const r = data[i * 4];
            const g = data[i * 4 + 1];
            const b = data[i * 4 + 2];
            meanR += r;
            meanG += g;
            meanB += b;
            lums[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
          }
          meanR /= n;
          meanG /= n;
          meanB /= n;

          let meanLum = 0;
          for (let i = 0; i < n; i++) meanLum += lums[i];
          meanLum /= n;

          let varLum = 0;
          let within25 = 0;
          for (let i = 0; i < n; i++) {
            const dl = lums[i] - meanLum;
            varLum += dl * dl;
            const dr = Math.abs(data[i * 4] - meanR);
            const dg = Math.abs(data[i * 4 + 1] - meanG);
            const db = Math.abs(data[i * 4 + 2] - meanB);
            if (dr <= 25 && dg <= 25 && db <= 25) within25 += 1;
          }
          lumStddev = Number(Math.sqrt(varLum / n).toFixed(2));
          pctWithin25 = Number(((within25 / n) * 100).toFixed(1));
        }

        const flat = lumStddev < 6 || pctWithin25 > 70;
        return {
          t: Number(tVal.toFixed(2)),
          meanRgb: [Math.round(meanR), Math.round(meanG), Math.round(meanB)],
          lumStddev,
          pctWithin25,
          flat,
          debug,
        };
      };

      let cancelled = false;
      Promise.all([sceneHandle.ready, sceneHandle.compileAsync().catch(() => {})]).then(() => {
        if (cancelled) return;
        window.setTimeout(() => {
          if (cancelled) return;
          const frames: ScrubFrameResult[] = [];
          if (fixedT !== null) {
            frames.push(analyzeFrame(fixedT));
          } else {
            for (let step = 0; step <= 20; step++) {
              frames.push(analyzeFrame(step * 0.05));
            }
          }
          const flagged = frames.filter((f) => f.flat);
          window.__printreveScrubTest = {
            done: true,
            fixedT,
            flaggedCount: flagged.length,
            frames,
          };
          if (flagged.length > 0) {
            console.warn('[Printreve ScrubTest] Flagged flat frames:', flagged);
          }
        }, 120);
      });

      if (fixedT !== null) {
        return () => {
          cancelled = true;
          sceneHandle.dispose();
          renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
          if (renderer.domElement.parentElement) renderer.domElement.parentElement.removeChild(renderer.domElement);
          unregisterPerf();
          renderer.dispose();
          releaseSlot();
        };
      }
    }

    const startTime = performance.now();
    let rafId = 0;
    let active = true;
    let lastP = -1;
    let dirty = true;

    const renderNow = () => {
      if (!active || document.hidden || !isInViewRef.current) return;
      const elapsed = (performance.now() - startTime) / 1000;
      const pc = pointerCurrentRef.current;
      const pt = pointerTargetRef.current;
      const dx = pt.x - pc.x;
      const dy = pt.y - pc.y;
      if (Math.abs(dx) > 0.002 || Math.abs(dy) > 0.002) {
        pc.x += dx * 0.1;
        pc.y += dy * 0.1;
        pointerDirtyRef.current = true;
      } else {
        pointerDirtyRef.current = false;
      }
      sceneHandle.update(progressRef.current, elapsed, pc.x, pc.y);
      lastP = progressRef.current;
      dirty = false;
    };

    const tick = () => {
      rafId = 0;
      if (!active || document.hidden) return;
      const p = progressRef.current;
      const changed = Math.abs(p - lastP) > 0.0004 || pointerDirtyRef.current || dirty;
      if (isInViewRef.current && changed) {
        renderNow();
      }
      if (isInViewRef.current && (pointerDirtyRef.current || Math.abs(p - lastP) > 0.0004)) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      dirty = true;
      if (!rafId && active) rafId = requestAnimationFrame(tick);
    };

    const handleResize = () => {
      if (!container) return;
      sceneHandle.resize(container.clientWidth || 800, container.clientHeight || 450);
      schedule();
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    // Trigger check whenever scroll progress updates or stage enters view
    const pollInterval = window.setInterval(() => {
      if (!active || document.hidden || !isInViewRef.current) return;
      if (Math.abs(progressRef.current - lastP) > 0.0004 || pointerDirtyRef.current) {
        schedule();
      }
    }, 32);

    const onVisibility = () => {
      if (!document.hidden && isInViewRef.current) schedule();
    };
    document.addEventListener('visibilitychange', onVisibility);

    // Initial render
    schedule();

    return () => {
      active = false;
      window.clearInterval(pollInterval);
      document.removeEventListener('visibilitychange', onVisibility);
      if (rafId) cancelAnimationFrame(rafId);
      ro.disconnect();
      unsubQuality();
      try {
        renderer.render(
          // @ts-expect-error scene already updated
          undefined,
          undefined
        );
      } catch {}
      try {
        const snap = renderer.domElement.toDataURL('image/webp', 0.86);
        if (snap && snap.length > 100) onSnapshotRef.current?.(snap);
      } catch {}
      sceneHandle.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      unregisterPerf();
      renderer.dispose();
      releaseSlot();
    };
  }, [progressRef, isInViewRef, onWebGLError]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    pointerTargetRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
    pointerTargetRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * 2;
    pointerDirtyRef.current = true;
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current.x = 0;
    pointerTargetRef.current.y = 0;
    pointerDirtyRef.current = true;
  };

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="w-full h-full"
      aria-hidden="true"
    />
  );
}
