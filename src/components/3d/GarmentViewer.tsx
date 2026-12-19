'use client';

import React, { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import * as THREE from 'three';
import { RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { GarmentModelInstance } from '@/components/studio/garments/types';
import { useReducedMotion } from '@/hooks/useReducedMotion';

interface GarmentViewerProps {
  category: 't-shirts' | 'hoodies';
  colorHex?: string;
  fallbackImage: string;
  alt: string;
}

export function GarmentViewer({
  category,
  colorHex = '#171717',
  fallbackImage,
  alt,
}: GarmentViewerProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const modelRef = useRef<GarmentModelInstance | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const targetRotYRef = useRef(0.25);
  const currentRotYRef = useRef(0.25);
  const targetRotXRef = useRef(0.04);
  const currentRotXRef = useRef(0.04);
  const zoomRef = useRef(1);
  const draggingRef = useRef(false);
  const lastPointerRef = useRef({ x: 0, y: 0 });
  const inViewRef = useRef(true);

  const reducedMotion = useReducedMotion();
  const [webglFailed, setWebglFailed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [activeSide, setActiveSide] = useState<'front' | 'back'>('front');
  const [zoomLevel, setZoomLevel] = useState(1);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      setIsLoading(false);
      return;
    }

    const w = container.clientWidth || 500;
    const h = container.clientHeight || 500;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 100);
    camera.position.set(0, 0, 2.9);
    cameraRef.current = camera;

    scene.add(new THREE.AmbientLight(0xffffff, 1.25));
    const key = new THREE.DirectionalLight(0xfff8f2, 1.9);
    key.position.set(3.5, 4.5, 4);
    scene.add(key);
    const fill = new THREE.DirectionalLight(0xeef4ff, 0.95);
    fill.position.set(-3.5, 2.5, 2.5);
    scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 0.65);
    rim.position.set(0, 3, -4);
    scene.add(rim);

    let disposed = false;
    let baseDist = 2.9;

    const fitCamera = (group: THREE.Group) => {
      const box = new THREE.Box3().setFromObject(group);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * Math.max(0.5, camera.aspect));
      const pad = 1.32;
      const dV = (size.y * pad) / (2 * Math.tan(vFov / 2));
      const dH = (size.x * pad) / (2 * Math.tan(hFov / 2));
      baseDist = Math.max(dV, dH) + size.z * 0.55;
      camera.position.set(center.x, center.y, baseDist / zoomRef.current);
      camera.lookAt(center.x, center.y, 0);
    };

    loadGarmentModel(category, { colorHex, texture: null })
      .then((instance) => {
        if (disposed) {
          instance.dispose();
          return;
        }
        modelRef.current = instance;
        scene.add(instance.group);
        fitCamera(instance.group);
        setIsLoading(false);
      })
      .catch(() => {
        if (!disposed) {
          setWebglFailed(true);
          setIsLoading(false);
        }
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
      const nw = container.clientWidth || 500;
      const nh = container.clientHeight || 500;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (modelRef.current) fitCamera(modelRef.current.group);
    });
    ro.observe(container);

    let rafId = 0;
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (disposed || document.hidden || !inViewRef.current) return;

      if (!draggingRef.current && !reducedMotion) {
        targetRotYRef.current += 0.0028;
      }

      currentRotYRef.current += (targetRotYRef.current - currentRotYRef.current) * 0.12;
      currentRotXRef.current += (targetRotXRef.current - currentRotXRef.current) * 0.12;

      if (modelRef.current) {
        modelRef.current.group.rotation.y = currentRotYRef.current;
        modelRef.current.group.rotation.x = currentRotXRef.current;
        const desiredZ = baseDist / zoomRef.current;
        camera.position.z += (desiredZ - camera.position.z) * 0.15;
      }
      renderer.render(scene, camera);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      io.disconnect();
      ro.disconnect();
      modelRef.current?.dispose();
      modelRef.current = null;
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, [category, reducedMotion]);

  useEffect(() => {
    if (modelRef.current) {
      modelRef.current.updateColor(colorHex);
    }
  }, [colorHex]);

  const setView = (side: 'front' | 'back') => {
    setActiveSide(side);
    targetRotYRef.current = side === 'back' ? Math.PI : 0.2;
    targetRotXRef.current = 0.04;
  };

  const adjustZoom = (delta: number) => {
    const next = Math.min(1.45, Math.max(0.85, Number((zoomRef.current + delta).toFixed(2))));
    zoomRef.current = next;
    setZoomLevel(next);
  };

  if (webglFailed) {
    return (
      <div className="relative w-full h-full bg-[#F7F5F0] rounded-2xl overflow-hidden">
        <Image src={fallbackImage} alt={alt} fill className="object-cover" sizes="50vw" />
      </div>
    );
  }

  return (
    <div className="relative w-full h-full bg-[#F7F5F0] rounded-2xl overflow-hidden select-none">
      {isLoading && (
        <div className="absolute inset-0 z-10 flex items-center justify-center bg-[#F7F5F0]">
          <Image src={fallbackImage} alt={alt} fill className="object-cover opacity-80" sizes="50vw" />
        </div>
      )}

      <div
        ref={mountRef}
        onPointerDown={(e) => {
          draggingRef.current = true;
          lastPointerRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerMove={(e) => {
          if (!draggingRef.current) return;
          const dx = e.clientX - lastPointerRef.current.x;
          const dy = e.clientY - lastPointerRef.current.y;
          targetRotYRef.current += dx * 0.012;
          targetRotXRef.current = Math.max(-0.4, Math.min(0.4, targetRotXRef.current + dy * 0.008));
          lastPointerRef.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={() => {
          draggingRef.current = false;
        }}
        onPointerLeave={() => {
          draggingRef.current = false;
        }}
        className="w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
      />

      {/* Front / Back & Zoom Controls */}
      <div className="absolute bottom-3 left-3 right-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1 bg-[#FFFFFF]/95 border border-[#E5E7EB] rounded-xl p-1 shadow-xs">
          <button
            type="button"
            onClick={() => setView('front')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
              activeSide === 'front' ? 'bg-[#171717] text-white' : 'text-[#6B7280]'
            }`}
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => setView('back')}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
              activeSide === 'back' ? 'bg-[#171717] text-white' : 'text-[#6B7280]'
            }`}
          >
            Back
          </button>
        </div>

        <div className="pointer-events-auto flex items-center gap-1 bg-[#FFFFFF]/95 border border-[#E5E7EB] rounded-xl p-1 shadow-xs">
          <button
            type="button"
            onClick={() => adjustZoom(-0.15)}
            disabled={zoomLevel <= 0.85}
            aria-label="Zoom out"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => adjustZoom(0.15)}
            disabled={zoomLevel >= 1.45}
            aria-label="Zoom in"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#171717] disabled:opacity-40 cursor-pointer"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => {
              zoomRef.current = 1;
              setZoomLevel(1);
              setView('front');
            }}
            aria-label="Reset 3D view"
            className="w-7 h-7 rounded-lg flex items-center justify-center text-[#171717] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
