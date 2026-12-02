'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GarmentModelInstance, GarmentType } from '@/components/studio/garments/types';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { applyProjectedDecals, PrintSide } from '@/components/studio/garments/printAreas';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { getQualityProfile, subscribeQuality } from '@/lib/adaptiveQuality';
import { registerPerfRenderer } from '@/lib/perfTelemetry';
import { Cap, Hoodie, Tee } from './Garments';

export type DtfGarment = 'tee' | 'hoodie' | 'cap';
export type DtfPrintSide = 'front' | 'back';

export interface DtfSceneProps {
  garment: DtfGarment;
  colorHex: string;
  side: DtfPrintSide;
  artworkUrl: string | null;
  textOverlay: string;
  sizePct: number;
  posX: number;
  posY: number;
  showGuide?: boolean;
  isInView?: boolean;
  onSnapshot?: (url: string) => void;
}

export interface DtfSceneRef {
  capturePng: () => string;
}

function mapGarmentType(g: DtfGarment): GarmentType {
  if (g === 'tee') return 't-shirts';
  if (g === 'cap') return 'caps';
  return 'hoodies';
}

function fitWholeGarment(group: THREE.Group, camera: THREE.PerspectiveCamera) {
  const prevRot = group.rotation.clone();
  const prevPos = group.position.clone();
  group.rotation.set(0, 0, 0);
  group.position.set(0, 0, 0);
  group.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(group);
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());

  group.rotation.copy(prevRot);
  group.position.copy(prevPos);
  group.updateMatrixWorld(true);

  const vFov = THREE.MathUtils.degToRad(camera.fov);
  const aspect = Math.max(0.45, camera.aspect);
  const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
  const pad = 1.22; // ~10% margin on every side so hood, hem & brim are never cropped
  const distV = (size.y * pad) / (2 * Math.tan(vFov / 2));
  const distH = (size.x * pad) / (2 * Math.tan(hFov / 2));
  const dist = Math.max(distV, distH) + size.z * 0.55;

  camera.position.set(center.x, center.y, dist);
  camera.lookAt(center.x, center.y, 0);
}

const DtfScene = forwardRef<DtfSceneRef, DtfSceneProps>(
  (
    {
      garment,
      colorHex,
      side,
      artworkUrl,
      textOverlay,
      sizePct,
      posX,
      posY,
      showGuide = false,
      isInView = true,
      onSnapshot,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const draggingRef = useRef(false);
    const lastPosRef = useRef({ x: 0, y: 0 });
    const isInViewRef = useRef(isInView);
    isInViewRef.current = isInView;

    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const modelInstanceRef = useRef<GarmentModelInstance | null>(null);
    const garmentGroupRef = useRef<THREE.Group | null>(null);
    const invalidateRef = useRef<((spinMs?: number) => void) | null>(null);
    const targetRotYRef = useRef<number | null>(null);
    const colorHexRef = useRef(colorHex);
    colorHexRef.current = colorHex;
    const colorLerpActiveRef = useRef(false);
    const targetThreeColorRef = useRef(new THREE.Color(colorHex));
    const cleanupDecalsRef = useRef<(() => void) | null>(null);
    const onSnapshotRef = useRef(onSnapshot);
    onSnapshotRef.current = onSnapshot;

    const [isLoading, setIsLoading] = useState(true);
    const [contextLost, setContextLost] = useState(false);
    const studioGarment = mapGarmentType(garment);

    useImperativeHandle(ref, () => ({
      capturePng: () => {
        if (rendererRef.current && sceneRef.current && cameraRef.current) {
          rendererRef.current.render(sceneRef.current, cameraRef.current);
          return rendererRef.current.domElement.toDataURL('image/png', 0.95);
        }
        return '';
      },
    }));

    // 1. Initialize Three.js Scene & Lighting (on-demand rendering, no zoom)
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 480;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
      camera.position.set(0, 0, 3.2);
      cameraRef.current = camera;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: false,
        });
      } catch {
        setContextLost(true);
        setIsLoading(false);
        return;
      }

      const applyQuality = () => {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, getQualityProfile().dprCap));
      };
      applyQuality();
      const unsubQuality = subscribeQuality(applyQuality);

      renderer.setSize(w, h);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      rendererRef.current = renderer;

      const unregisterPerf = registerPerfRenderer('studio-preview', renderer);
      const onContextLost = (e: Event) => {
        e.preventDefault();
        setContextLost(true);
      };
      const onContextRestored = () => setContextLost(false);
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight('#ffffff', 0.9));
      const keyLight = new THREE.DirectionalLight('#fffbf5', 1.6);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight('#e9edf5', 0.85);
      fillLight.position.set(-4, 2, 3);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight('#6fd9ff', 0.9);
      rimLight.position.set(0, 4, -4);
      scene.add(rimLight);

      scene.add(new THREE.HemisphereLight('#ffffff', '#1b2030', 0.65));

      let active = true;
      let rafId = 0;
      let spinUntil = 0;
      let dirty = true;

      const renderOnce = () => {
        rafId = 0;
        if (!active || document.hidden || !isInViewRef.current) return;
        const now = performance.now();
        let keepAnimating = false;

        if (targetRotYRef.current !== null && garmentGroupRef.current && !draggingRef.current) {
          const curY = garmentGroupRef.current.rotation.y;
          const diff = targetRotYRef.current - curY;
          if (Math.abs(diff) > 0.008) {
            garmentGroupRef.current.rotation.y += diff * 0.2;
            dirty = true;
            keepAnimating = true;
          } else {
            garmentGroupRef.current.rotation.y = targetRotYRef.current;
            targetRotYRef.current = null;
            dirty = true;
          }
        } else if (now < spinUntil && garmentGroupRef.current && !draggingRef.current) {
          const rem = Math.min(1, (spinUntil - now) / 550);
          garmentGroupRef.current.rotation.y += 0.03 * rem;
          dirty = true;
          keepAnimating = true;
        }

        if (colorLerpActiveRef.current && modelInstanceRef.current) {
          const targetCol = targetThreeColorRef.current;
          let stillLerping = false;
          modelInstanceRef.current.materials.forEach((m) => {
            m.color.lerp(targetCol, 0.24);
            if (
              Math.abs(m.color.r - targetCol.r) +
                Math.abs(m.color.g - targetCol.g) +
                Math.abs(m.color.b - targetCol.b) >
              0.015
            ) {
              stillLerping = true;
            }
          });
          colorLerpActiveRef.current = stillLerping;
          dirty = true;
          if (stillLerping) keepAnimating = true;
        }

        if (dirty) {
          dirty = false;
          renderer.render(scene, camera);
        }
        if (keepAnimating) {
          rafId = requestAnimationFrame(renderOnce);
        }
      };

      const invalidate = (spinMs = 0) => {
        dirty = true;
        if (spinMs > 0) spinUntil = Math.max(spinUntil, performance.now() + spinMs);
        if (!rafId && active) rafId = requestAnimationFrame(renderOnce);
      };
      invalidateRef.current = invalidate;

      const ro = new ResizeObserver(() => {
        if (!container) return;
        const nw = container.clientWidth || 560;
        const nh = container.clientHeight || 480;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        if (garmentGroupRef.current) fitWholeGarment(garmentGroupRef.current, camera);
        invalidate();
      });
      ro.observe(container);

      return () => {
        active = false;
        if (modelInstanceRef.current) {
          try {
            renderer.render(scene, camera);
            const snap = renderer.domElement.toDataURL('image/webp', 0.86);
            if (snap && snap.length > 100) onSnapshotRef.current?.(snap);
          } catch {}
        }
        if (rafId) cancelAnimationFrame(rafId);
        invalidateRef.current = null;
        cleanupDecalsRef.current?.();
        cleanupDecalsRef.current = null;
        ro.disconnect();
        unsubQuality();
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        if (renderer.domElement.parentElement) renderer.domElement.parentElement.removeChild(renderer.domElement);
        unregisterPerf();
        renderer.dispose();
      };
    }, []);

    // Trigger subtle settle when entering viewport
    useEffect(() => {
      if (isInView) invalidateRef.current?.(450);
    }, [isInView]);

    // 2. Load Realistic GLB Model (plain fabric color only — never map artwork over whole garment)
    useEffect(() => {
      let active = true;
      setIsLoading(true);

      async function switchModel() {
        if (!sceneRef.current || !cameraRef.current) return;

        cleanupDecalsRef.current?.();
        cleanupDecalsRef.current = null;

        if (modelInstanceRef.current) {
          sceneRef.current.remove(modelInstanceRef.current.group);
          modelInstanceRef.current.dispose();
          modelInstanceRef.current = null;
        }

        try {
          const modelInstance = await loadGarmentModel(studioGarment, {
            colorHex: colorHexRef.current,
            texture: null,
          });

          if (!active) {
            modelInstance.dispose();
            return;
          }

          modelInstanceRef.current = modelInstance;
          garmentGroupRef.current = modelInstance.group;
          sceneRef.current.add(modelInstance.group);

          // Whole-garment front-on default framing with ~10% padding
          modelInstance.group.rotation.set(
            studioGarment === 'caps' ? 0.16 : 0,
            studioGarment === 'caps' ? -0.25 : 0,
            0
          );
          fitWholeGarment(modelInstance.group, cameraRef.current);

          if (rendererRef.current && typeof rendererRef.current.compileAsync === 'function') {
            await rendererRef.current.compileAsync(sceneRef.current, cameraRef.current).catch(() => {});
          }
          invalidateRef.current?.();
        } catch (err) {
          console.error('[Printreve Landing 3D] Model load error:', err);
        } finally {
          if (active) setIsLoading(false);
        }
      }

      switchModel();
      return () => {
        active = false;
      };
    }, [studioGarment]);

    // 3. Smoothly rotate garment 180° when switching Front <-> Back
    useEffect(() => {
      const group = garmentGroupRef.current;
      if (!group) return;
      if (studioGarment === 'caps') {
        group.rotation.x = 0.16;
        targetRotYRef.current = -0.25;
      } else {
        group.rotation.x = 0;
        targetRotYRef.current = side === 'back' ? Math.PI : 0;
      }
      invalidateRef.current?.();
    }, [side, studioGarment, isLoading]);

    // 4. Plain garment fabric color update (smooth RGB lerp)
    useEffect(() => {
      const model = modelInstanceRef.current;
      if (!model) return;
      model.updateTexture(null);
      targetThreeColorRef.current.set(colorHex);
      colorLerpActiveRef.current = true;
      invalidateRef.current?.();
    }, [colorHex, isLoading]);

    // 5. Projected 3D Decal onto valid PRINT_AREAS only (chest / upper back / cap front)
    useEffect(() => {
      const model = modelInstanceRef.current;
      const renderer = rendererRef.current;
      if (!model || !renderer || isLoading) return;

      let cancelled = false;
      const effectiveSide: PrintSide = studioGarment === 'caps' ? 'front' : side;

      applyProjectedDecals(
        model.group,
        [
          {
            garmentType: studioGarment,
            side: effectiveSide,
            sizePct,
            posX,
            posY,
            text: artworkUrl ? '' : textOverlay,
            textColor: colorHex.toLowerCase() === '#f4f4f2' ? '#111318' : '#e9edf5',
            fontFamily: 'Michroma, Poppins, sans-serif',
            isBold: true,
            artworkUrl,
          },
        ],
        renderer,
        showGuide ? effectiveSide : null
      ).then((disposeDecals) => {
        if (cancelled) {
          disposeDecals();
          return;
        }
        cleanupDecalsRef.current?.();
        cleanupDecalsRef.current = disposeDecals;
        invalidateRef.current?.();
      });

      return () => {
        cancelled = true;
      };
    }, [studioGarment, side, artworkUrl, textOverlay, sizePct, posX, posY, showGuide, colorHex, isLoading]);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      draggingRef.current = true;
      targetRotYRef.current = null;
      lastPosRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
      if (!draggingRef.current || !garmentGroupRef.current) return;
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      garmentGroupRef.current.rotation.y += dx * 0.012;
      garmentGroupRef.current.rotation.x = Math.max(
        -0.45,
        Math.min(0.45, garmentGroupRef.current.rotation.x + dy * 0.008)
      );
      lastPosRef.current = { x: e.clientX, y: e.clientY };
      invalidateRef.current?.();
    };
    const onPointerUp = () => {
      draggingRef.current = false;
    };

    return (
      <div className="relative w-full h-full">
        {contextLost && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-8">
            <div className="w-[65%] max-w-[280px]">
              {garment === 'tee' && <Tee color={colorHex} />}
              {garment === 'hoodie' && <Hoodie color={colorHex} />}
              {garment === 'cap' && <Cap color={colorHex} />}
            </div>
          </div>
        )}
        {!contextLost && isLoading && (
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#06070a]/90">
            <BrandLoader compact dark message={`Loading 3D ${garment}...`} />
          </div>
        )}
        <div
          ref={mountRef}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="w-full h-full cursor-grab active:cursor-grabbing touch-pan-y"
          aria-label="Interactive 3D garment preview — drag to orbit"
        />
      </div>
    );
  }
);

DtfScene.displayName = 'DtfScene';
export default DtfScene;
