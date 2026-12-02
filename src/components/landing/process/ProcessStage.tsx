'use client';

import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { createProcessScene, ProcessSceneHandle } from './ProcessScene';
import { registerPerfRenderer } from '@/lib/perfTelemetry';

interface ProcessStageProps {
  progressRef: React.MutableRefObject<number>;
  isInViewRef: React.MutableRefObject<boolean>;
  onWebGLError?: () => void;
}

export default function ProcessStage({
  progressRef,
  isInViewRef,
  onWebGLError,
}: ProcessStageProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const pointerTargetRef = useRef({ x: 0, y: 0 });
  const pointerCurrentRef = useRef({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isMobile = window.innerWidth < 1024;
    let renderer: THREE.WebGLRenderer;
    let sceneHandle: ProcessSceneHandle;

    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        alpha: false,
      });
    } catch {
      onWebGLError?.();
      return;
    }
    const unregisterPerf = registerPerfRenderer('process-stage', renderer);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      onWebGLError?.();
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);

    const maxDpr = isMobile ? 1.25 : 1.5;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, maxDpr));
    renderer.setSize(container.clientWidth || 800, container.clientHeight || 450);
    renderer.setClearColor('#06070a', 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    sceneHandle = createProcessScene(renderer, isMobile);

    const handleResize = () => {
      if (!container) return;
      sceneHandle.resize(container.clientWidth || 800, container.clientHeight || 450);
    };
    const ro = new ResizeObserver(handleResize);
    ro.observe(container);

    const startTime = performance.now();
    let rafId = 0;

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      if (!isInViewRef.current) return; // Pause heavy GPU render when off-screen

      const elapsed = (performance.now() - startTime) / 1000;
      const pc = pointerCurrentRef.current;
      const pt = pointerTargetRef.current;
      pc.x += (pt.x - pc.x) * 0.08;
      pc.y += (pt.y - pc.y) * 0.08;

      sceneHandle.update(progressRef.current, elapsed, pc.x, pc.y);
    };
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      sceneHandle.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      unregisterPerf();
      renderer.dispose();
    };
  }, [progressRef, isInViewRef, onWebGLError]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (window.innerWidth < 1024) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
    const ny = -(((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 - 1);
    pointerTargetRef.current = { x: nx, y: ny };
  };

  const handlePointerLeave = () => {
    pointerTargetRef.current = { x: 0, y: 0 };
  };

  return (
    <div
      ref={mountRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-hidden="true"
      className="w-full h-full"
    />
  );
}
