'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import * as THREE from 'three';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { GarmentModelInstance } from '@/components/studio/garments/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';

export default function Hero3DScene() {
  const containerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0 });
  const inViewRef = useRef(true);
  const reducedMotion = useReducedMotion();
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const cores = navigator.hardwareConcurrency || 8;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
    if (reducedMotion || cores <= 2 || mem <= 2) {
      setFallback(true);
      return;
    }

    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setFallback(true);
      return;
    }

    const w = container.clientWidth || 560;
    const h = container.clientHeight || 420;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, w / h, 0.1, 100);
    camera.position.set(0, 0.05, 4.3);

    scene.add(new THREE.AmbientLight(0xffffff, 1.25));
    const key = new THREE.DirectionalLight(0xfff6ed, 2.0);
    key.position.set(4, 5, 4.5);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xeef3ff, 1.0);
    fill.position.set(-4, 2.5, 3);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xd97745, 0.65);
    rim.position.set(0, 3, -4);
    scene.add(rim);

    let teeModel: GarmentModelInstance | null = null;
    let hoodieModel: GarmentModelInstance | null = null;
    let disposed = false;

    Promise.all([
      loadGarmentModel('t-shirts', { colorHex: '#F7F5F0', texture: null }),
      loadGarmentModel('hoodies', { colorHex: '#1C2A4A', texture: null }),
    ])
      .then(([tee, hoodie]) => {
        if (disposed) {
          tee.dispose();
          hoodie.dispose();
          return;
        }
        teeModel = tee;
        hoodieModel = hoodie;

        tee.group.position.set(-0.78, -0.05, 0.15);
        tee.group.scale.setScalar(0.92);
        hoodie.group.position.set(0.82, 0.02, -0.15);
        hoodie.group.scale.setScalar(0.88);

        scene.add(tee.group);
        scene.add(hoodie.group);
        setReady(true);
      })
      .catch(() => {
        if (!disposed) setFallback(true);
      });

    const io = new IntersectionObserver(
      (entries) => {
        inViewRef.current = entries.some((e) => e.isIntersecting);
      },
      { threshold: 0.01 }
    );
    io.observe(container);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = container.clientWidth || 560;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    });
    ro.observe(container);

    let rafId = 0;
    const start = performance.now();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (disposed || document.hidden || !inViewRef.current) return;

      const t = (performance.now() - start) / 1000;
      const px = pointerRef.current.x;
      const py = pointerRef.current.y;

      if (teeModel) {
        teeModel.group.rotation.y = Math.sin(t * 0.45) * 0.35 + px * 0.25 + 0.2;
        teeModel.group.position.y = -0.05 + Math.sin(t * 1.1) * 0.05 + py * 0.04;
      }
      if (hoodieModel) {
        hoodieModel.group.rotation.y = -Math.sin(t * 0.4) * 0.32 + px * 0.25 - 0.25;
        hoodieModel.group.position.y = 0.02 + Math.cos(t * 1.0) * 0.05 + py * 0.04;
      }

      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      teeModel?.dispose();
      hoodieModel?.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [reducedMotion]);

  if (fallback) {
    return (
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <div className="relative aspect-[4/4] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F7F5F0]">
          <Image
            src="/images/apparel/tee-combed-ivory.jpg"
            alt="Custom Combed Cotton T-Shirt"
            fill
            priority
            className="object-cover"
            sizes="25vw"
          />
        </div>
        <div className="relative aspect-[4/4] rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#F7F5F0]">
          <Image
            src="/images/apparel/hoodie-pullover-charcoal.jpg"
            alt="Custom Fleece Hoodie"
            fill
            priority
            className="object-cover"
            sizes="25vw"
          />
        </div>
      </div>
    );
  }

  return (
    <div
      onPointerMove={(e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        pointerRef.current.x = ((e.clientX - rect.left) / Math.max(1, rect.width) - 0.5) * 2;
        pointerRef.current.y = ((e.clientY - rect.top) / Math.max(1, rect.height) - 0.5) * -2;
      }}
      onPointerLeave={() => {
        pointerRef.current = { x: 0, y: 0 };
      }}
      className="relative w-full h-[360px] sm:h-[420px] lg:h-[460px] rounded-3xl bg-[#F7F5F0] border border-[#E5E7EB] overflow-hidden"
    >
      {/* Static studio preview underneath while 3D models load */}
      {!ready && (
        <div className="absolute inset-0 grid grid-cols-2 gap-3 p-4">
          <div className="relative rounded-2xl overflow-hidden">
            <Image
              src="/images/apparel/tee-combed-ivory.jpg"
              alt="Custom T-Shirt"
              fill
              priority
              className="object-cover"
              sizes="25vw"
            />
          </div>
          <div className="relative rounded-2xl overflow-hidden">
            <Image
              src="/images/apparel/hoodie-pullover-charcoal.jpg"
              alt="Custom Hoodie"
              fill
              priority
              className="object-cover"
              sizes="25vw"
            />
          </div>
        </div>
      )}

      <div ref={containerRef} className="relative z-10 w-full h-full" />

      <div className="pointer-events-none absolute bottom-3 left-4 right-4 z-20 flex items-center justify-between text-[11px] font-medium text-[#6B7280]">
        <span className="px-2.5 py-1 rounded-lg bg-[#FFFFFF]/90 border border-[#E5E7EB]">
          Interactive 3D T-Shirt &amp; Hoodie Preview
        </span>
      </div>
    </div>
  );
}
