'use client';

import React, { useEffect, useId, useRef, useState } from 'react';
import * as THREE from 'three';
import { GarmentModelInstance, GarmentType } from '@/components/studio/garments/types';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { renderUVTexture, TextItem } from '@/components/studio/utils/textureGenerator';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { getQualityProfile, subscribeQuality } from '@/lib/adaptiveQuality';
import { acquireWebGLSlot, canAcquireWebGLSlot, releaseWebGLSlot, subscribeSlotChange } from '@/lib/webglBudget';
import { registerPerfRenderer } from '@/lib/perfTelemetry';
import { Cap, Hoodie, Tee } from './Garments';

interface Garment3DShowcaseProps {
  garmentType: GarmentType;
  colorHex?: string;
  labelText?: string;
  textColor?: string;
  autoRotate?: boolean;
  initialYaw?: number;
  preferLive?: boolean;
  budgetPriority?: number;
  className?: string;
}

export function Garment3DShowcase({
  garmentType,
  colorHex = '#111318',
  labelText = 'PRINTREVE',
  textColor = '#35e0ff',
  autoRotate = true,
  initialYaw = 0.436,
  preferLive = true,
  budgetPriority = 2,
  className = 'w-full h-full',
}: Garment3DShowcaseProps) {
  const reactId = useId();
  const slotId = `showcase-${garmentType}-${reactId}`;
  const rootRef = useRef<HTMLDivElement>(null);
  const mountRef = useRef<HTMLDivElement>(null);

  const [isNear, setIsNear] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [contextLost, setContextLost] = useState(false);
  const [slotActive, setSlotActive] = useState(false);
  const [posterUrl, setPosterUrl] = useState<string | null>(null);
  const isInViewRef = useRef(true);
  const colorHexRef = useRef(colorHex);
  colorHexRef.current = colorHex;
  const modelRef = useRef<GarmentModelInstance | null>(null);
  const invalidateRef = useRef<(() => void) | null>(null);

  // Near-viewport mount/evict + strict in-view pause observer
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const nearIo = new IntersectionObserver(
      (entries) => setIsNear(entries.some((e) => e.isIntersecting)),
      { rootMargin: '320px 0px' }
    );
    nearIo.observe(el);

    const viewIo = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        isInViewRef.current = visible;
        if (visible) invalidateRef.current?.();
      },
      { threshold: 0.01 }
    );
    viewIo.observe(el);

    return () => {
      nearIo.disconnect();
      viewIo.disconnect();
    };
  }, []);

  // Budget arbitration: claim WebGL slot when near viewport & preferLive
  useEffect(() => {
    const wantLive = isNear && preferLive && !contextLost;
    if (!wantLive) {
      setSlotActive(false);
      releaseWebGLSlot(slotId);
      return;
    }

    let cleanupSlot: (() => void) | null = null;
    const tryClaim = () => {
      if (cleanupSlot) return;
      if (!canAcquireWebGLSlot(slotId, budgetPriority)) {
        setSlotActive(false);
        return;
      }
      cleanupSlot = acquireWebGLSlot(slotId, budgetPriority, () => {
        cleanupSlot = null;
        setSlotActive(false);
      });
      setSlotActive(true);
    };
    tryClaim();
    const unsubBudget = subscribeSlotChange(tryClaim);

    return () => {
      unsubBudget();
      cleanupSlot?.();
    };
  }, [isNear, preferLive, contextLost, slotId, budgetPriority]);

  // Update color cheaply without recreating renderer/model
  useEffect(() => {
    if (!labelText && modelRef.current) {
      modelRef.current.updateColor(colorHex);
      invalidateRef.current?.();
    }
  }, [colorHex, labelText]);

  useEffect(() => {
    if (!slotActive) return;
    const container = mountRef.current;
    if (!container) return;

    let active = true;
    const w = container.clientWidth || 360;
    const h = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(34, w / h, 0.1, 100);
    camera.position.set(0, 0, garmentType === 'caps' ? 2.15 : 2.75);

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
      const profile = getQualityProfile();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, profile.dprCap));
    };
    applyQuality();
    const unsubQuality = subscribeQuality(applyQuality);

    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    const unregisterPerf = registerPerfRenderer(slotId, renderer);
    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onLost);
    renderer.domElement.addEventListener('webglcontextrestored', onRestored);

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight('#ffffff', 1.05));
    const key = new THREE.DirectionalLight('#fffbf5', 1.85);
    key.position.set(3, 5, 4);
    scene.add(key);

    const fill = new THREE.DirectionalLight('#e9edf5', 0.95);
    fill.position.set(-4, 2, 3);
    scene.add(fill);

    const rim = new THREE.DirectionalLight('#35e0ff', 1.15);
    rim.position.set(0, 4, -4);
    scene.add(rim);

    scene.add(new THREE.HemisphereLight('#ffffff', '#1b2030', 0.7));

    let texCanvas: HTMLCanvasElement | null = null;
    let dynTex: THREE.CanvasTexture | null = null;
    if (labelText) {
      texCanvas = document.createElement('canvas');
      texCanvas.width = 1024;
      texCanvas.height = 1024;
      dynTex = new THREE.CanvasTexture(texCanvas);
      dynTex.flipY = false;
      dynTex.colorSpace = THREE.SRGBColorSpace;
    }

    let modelInstance: GarmentModelInstance | null = null;
    let rafId = 0;
    let dirty = true;
    let capturedInitialSnapshot = false;

    const captureSnapshot = () => {
      if (!active) return;
      try {
        renderer.render(scene, camera);
        const url = renderer.domElement.toDataURL('image/webp', 0.88);
        if (url && url.length > 100) {
          setPosterUrl(url);
        }
      } catch {
        // Ignore security/context snapshots if unavailable
      }
    };

    const scheduleRender = () => {
      if (!active || rafId) return;
      rafId = requestAnimationFrame(tick);
    };
    invalidateRef.current = () => {
      dirty = true;
      scheduleRender();
    };

    const frameModel = (inst: GarmentModelInstance) => {
      inst.group.position.set(0, 0, 0);
      inst.group.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(inst.group);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      inst.group.position.sub(center);

      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const aspect = Math.max(0.4, camera.aspect);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * aspect);
      const pad = 1.24;
      const distV = (size.y * pad) / (2 * Math.tan(vFov / 2));
      const distH = (size.x * pad) / (2 * Math.tan(hFov / 2));
      const dist = Math.max(distV, distH) + size.z * 0.55;
      camera.position.set(0, 0, dist);
      camera.lookAt(0, 0, 0);
    };

    async function initModel() {
      try {
        if (active) setIsLoading(true);
        const instance = await loadGarmentModel(garmentType, {
          colorHex: colorHexRef.current,
          texture: dynTex,
        });
        if (!active) {
          instance.dispose();
          return;
        }
        modelInstance = instance;
        modelRef.current = instance;
        instance.group.rotation.set(garmentType === 'caps' ? 0.16 : 0.04, initialYaw, 0);
        scene.add(instance.group);
        frameModel(instance);

        // Compile shaders once before first visible frame
        if (typeof renderer.compileAsync === 'function') {
          await renderer.compileAsync(scene, camera).catch(() => {});
        }
        if (!active) return;

        setIsLoading(false);
        dirty = true;
        scheduleRender();

        if (labelText && texCanvas && dynTex) {
          const textItems: TextItem[] = [
            {
              id: 'showcase-txt',
              text: labelText,
              zone: garmentType === 'caps' ? 'front_center_panel' : 'front_chest',
              fontFamily: 'Michroma, sans-serif',
              color: textColor,
              scale: 0.9,
              posX: 0,
              posY: 0,
              rotation: 0,
              align: 'center',
              isBold: true,
              isItalic: false,
              visible: true,
            },
          ];
          renderUVTexture({
            canvas: texCanvas,
            garmentType,
            garmentColorHex: colorHexRef.current,
            artworks: [],
            textItems,
            onRenderComplete: () => {
              if (!active || !dynTex) return;
              dynTex.needsUpdate = true;
              instance.updateTexture(dynTex);
              instance.updateColor('#FFFFFF');
              dirty = true;
              capturedInitialSnapshot = false;
              scheduleRender();
            },
          });
        }
      } catch (err) {
        console.error('[Printreve Showcase 3D] Load error:', err);
        if (active) setIsLoading(false);
      }
    }

    initModel();

    let lastTime = performance.now();
    const tick = (now: number) => {
      rafId = 0;
      if (!active || document.hidden || !isInViewRef.current) return;

      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const shouldRotate = autoRotate && getQualityProfile().enableAutoRotate;

      if (modelInstance && shouldRotate) {
        modelInstance.group.rotation.y += dt * 0.42;
        dirty = true;
      }

      if (dirty && modelInstance) {
        dirty = false;
        renderer.render(scene, camera);
        if (!capturedInitialSnapshot) {
          capturedInitialSnapshot = true;
          try {
            const url = renderer.domElement.toDataURL('image/webp', 0.86);
            if (url && url.length > 100) setPosterUrl(url);
          } catch {}
        }
      }

      if (modelInstance && shouldRotate) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onVisibility = () => {
      if (!document.hidden && isInViewRef.current) {
        lastTime = performance.now();
        dirty = true;
        scheduleRender();
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibility);

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (modelInstance) frameModel(modelInstance);
      dirty = true;
      scheduleRender();
    });
    ro.observe(container);

    return () => {
      // Snapshot latest rendered frame before releasing WebGL context so poster-swap looks identical
      if (modelInstance) captureSnapshot();
      active = false;
      invalidateRef.current = null;
      modelRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      document.removeEventListener('visibilitychange', onVisibility);
      ro.disconnect();
      unsubQuality();
      if (modelInstance) {
        scene.remove(modelInstance.group);
        modelInstance.dispose();
      }
      dynTex?.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onRestored);
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      unregisterPerf();
      renderer.dispose();
    };
  }, [slotActive, garmentType, labelText, textColor, autoRotate, initialYaw, slotId]);

  const fallbackPoster = posterUrl ? (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={posterUrl} alt="" className="w-full h-full object-contain" />
    </div>
  ) : (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
      <div className="w-[74%] max-w-[260px]">
        {garmentType === 't-shirts' && <Tee color={colorHex} />}
        {garmentType === 'hoodies' && <Hoodie color={colorHex} />}
        {garmentType === 'caps' && <Cap color={colorHex} />}
      </div>
    </div>
  );

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      {(!slotActive || contextLost || isLoading) && fallbackPoster}
      {slotActive && !contextLost && isLoading && !posterUrl && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <BrandLoader compact dark message="Loading 3D..." />
        </div>
      )}
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />
    </div>
  );
}
