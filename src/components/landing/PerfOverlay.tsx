'use client';

import React, { useEffect, useState } from 'react';
import { getScrollSubscriberCount } from '@/lib/scroll';
import { getContextLostCount, getPerfRenderers } from '@/lib/perfTelemetry';

export interface PerfSnapshot {
  fps: number;
  maxFrameMs: number;
  domCanvases: number;
  webglRenderers: ReturnType<typeof getPerfRenderers>;
  scrollSubscribers: number;
  contextLost: number;
}

declare global {
  interface Window {
    __printrevePerf?: PerfSnapshot;
  }
}

export default function PerfOverlay() {
  const [snap, setSnap] = useState<PerfSnapshot>({
    fps: 0,
    maxFrameMs: 0,
    domCanvases: 0,
    webglRenderers: [],
    scrollSubscribers: 0,
    contextLost: 0,
  });

  useEffect(() => {
    let raf = 0;
    let lastTime = performance.now();
    const frameTimes: { t: number; dt: number }[] = [];
    let lastReport = lastTime;

    const tick = (now: number) => {
      const dt = now - lastTime;
      lastTime = now;
      if (dt > 0 && dt < 1000) {
        frameTimes.push({ t: now, dt });
      }
      while (frameTimes.length > 0 && now - frameTimes[0].t > 2000) {
        frameTimes.shift();
      }

      if (now - lastReport >= 250) {
        lastReport = now;
        const count = frameTimes.length;
        const avgDt = count > 0 ? frameTimes.reduce((s, f) => s + f.dt, 0) / count : 16.67;
        const maxDt = count > 0 ? Math.max(...frameTimes.map((f) => f.dt)) : 0;
        const fps = Math.round(1000 / Math.max(1, avgDt));
        const domCanvases = document.querySelectorAll('canvas').length;
        const next: PerfSnapshot = {
          fps,
          maxFrameMs: Math.round(maxDt * 10) / 10,
          domCanvases,
          webglRenderers: getPerfRenderers(),
          scrollSubscribers: getScrollSubscriberCount(),
          contextLost: getContextLostCount(),
        };
        window.__printrevePerf = next;
        setSnap(next);
      }

      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <aside
      aria-label="Performance Telemetry Overlay"
      className="fixed top-[78px] left-3 z-[90] max-w-[340px] rounded-xl border border-cyan-400/35 bg-black/85 px-3 py-2.5 font-mono text-[11px] leading-snug text-cyan-100 shadow-xl pointer-events-auto"
    >
      <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-1.5 mb-1.5 font-semibold text-cyan-300">
        <span>PRINTREVE PERF (?perf=1)</span>
        <span>
          {snap.fps} FPS · max {snap.maxFrameMs}ms
        </span>
      </div>
      <div className="grid grid-cols-3 gap-x-2 gap-y-1 text-white/85">
        <span>Canvases: {snap.domCanvases}</span>
        <span>WebGL: {snap.webglRenderers.length}</span>
        <span>rAF sub: {snap.scrollSubscribers}</span>
        <span className={snap.contextLost > 0 ? 'text-red-400 col-span-3' : 'col-span-3 text-emerald-300'}>
          webglcontextlost: {snap.contextLost}
        </span>
      </div>
      {snap.webglRenderers.length > 0 && (
        <div className="mt-2 border-t border-white/10 pt-1.5 space-y-1 text-[10px] text-white/75">
          {snap.webglRenderers.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2">
              <span className="truncate max-w-[120px] text-cyan-200">{r.id}</span>
              <span>
                {r.calls}dc · {r.triangles}tri · {r.textures}tex
              </span>
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
