'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GarmentModelInstance, GarmentType } from '@/components/studio/garments/types';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { ArtworkItem, TextItem, renderUVTexture } from '@/components/studio/utils/textureGenerator';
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
  scale: number;
  posX: number;
  posY: number;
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

const DtfScene = forwardRef<DtfSceneRef, DtfSceneProps>(
  ({ garment, colorHex, side, artworkUrl, textOverlay, scale, posX, posY, isInView = true, onSnapshot }, ref) => {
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
    const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dynamicTextureRef = useRef<THREE.CanvasTexture | null>(null);
    const invalidateRef = useRef<((spinMs?: number) => void) | null>(null);
    const colorHexRef = useRef(colorHex);
    colorHexRef.current = colorHex;
    const colorLerpActiveRef = useRef(false);
    const targetThreeColorRef = useRef(new THREE.Color(colorHex));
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

    // 1. Initialize Three.js Scene & Lighting (on-demand rendering)
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 480;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(35, w / h, 0.1, 100);
      camera.position.set(0, 0, 2.85);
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
      const onContextRestored = () => {
        setContextLost(false);
      };
      renderer.domElement.addEventListener('webglcontextlost', onContextLost);
      renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      scene.add(new THREE.AmbientLight('#ffffff', 0.9));
      const keyLight = new THREE.DirectionalLight('#fffbf5', 1.65);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight('#e9edf5', 0.85);
      fillLight.position.set(-4, 2, 3);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight('#35e0ff', 1.1);
      rimLight.position.set(0, 4, -4);
      scene.add(rimLight);

      scene.add(new THREE.HemisphereLight('#ffffff', '#1b2030', 0.65));

      const texCanvas = document.createElement('canvas');
      texCanvas.width = 1024;
      texCanvas.height = 1024;
      textureCanvasRef.current = texCanvas;

      const dynamicTexture = new THREE.CanvasTexture(texCanvas);
      dynamicTexture.flipY = false;
      dynamicTexture.colorSpace = THREE.SRGBColorSpace;
      dynamicTextureRef.current = dynamicTexture;

      let active = true;
      let rafId = 0;
      let spinUntil = 0;
      let dirty = true;

      const renderOnce = () => {
        rafId = 0;
        if (!active || document.hidden || !isInViewRef.current) return;
        const now = performance.now();
        let keepAnimating = false;
        if (now < spinUntil && garmentGroupRef.current && !draggingRef.current) {
          const rem = Math.min(1, (spinUntil - now) / 550);
          garmentGroupRef.current.rotation.y += 0.045 * rem;
          dirty = true;
          keepAnimating = true;
        }
        if (colorLerpActiveRef.current && modelInstanceRef.current) {
          const targetCol = targetThreeColorRef.current;
          let stillLerping = false;
          modelInstanceRef.current.materials.forEach((m) => {
            m.color.lerp(targetCol, 0.22);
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
        if (!rafId && active) {
          rafId = requestAnimationFrame(renderOnce);
        }
      };
      invalidateRef.current = invalidate;

      const ro = new ResizeObserver(() => {
        if (!container) return;
        const nw = container.clientWidth || 560;
        const nh = container.clientHeight || 480;
        camera.aspect = nw / nh;
        camera.updateProjectionMatrix();
        renderer.setSize(nw, nh);
        invalidate();
      });
      ro.observe(container);

      return () => {
        active = false;
        // Preserve snapshot poster before evicting/unmounting
        if (modelInstanceRef.current) {
          try {
            renderer.render(scene, camera);
            const snap = renderer.domElement.toDataURL('image/webp', 0.86);
            if (snap && snap.length > 100) onSnapshotRef.current?.(snap);
          } catch {}
        }
        if (rafId) cancelAnimationFrame(rafId);
        invalidateRef.current = null;
        ro.disconnect();
        unsubQuality();
        dynamicTexture.dispose();
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
        unregisterPerf();
        renderer.dispose();
      };
    }, []);

    // Trigger subtle spin-in settle when section enters viewport
    useEffect(() => {
      if (isInView) invalidateRef.current?.(550);
    }, [isInView]);

    // 2. Load Realistic GLB Model (cached cleanly via ModelLoader)
    useEffect(() => {
      let active = true;
      setIsLoading(true);

      async function switchModel() {
        if (!sceneRef.current || !dynamicTextureRef.current) return;

        if (modelInstanceRef.current) {
          sceneRef.current.remove(modelInstanceRef.current.group);
          modelInstanceRef.current.dispose();
          modelInstanceRef.current = null;
        }

        try {
          const modelInstance = await loadGarmentModel(studioGarment, {
            colorHex: colorHexRef.current,
            texture: dynamicTextureRef.current,
          });

          if (!active) {
            modelInstance.dispose();
            return;
          }

          modelInstanceRef.current = modelInstance;
          garmentGroupRef.current = modelInstance.group;
          sceneRef.current.add(modelInstance.group);

          if (cameraRef.current) {
            cameraRef.current.position.set(0, 0, studioGarment === 'caps' ? 2.2 : 2.85);
          }
          modelInstance.group.rotation.set(
            studioGarment === 'caps' ? 0.18 : 0,
            studioGarment === 'caps' ? -0.45 : -0.35,
            0
          );

          if (rendererRef.current && cameraRef.current && typeof rendererRef.current.compileAsync === 'function') {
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

    // 3. Rotate to selected print side (Front / Back)
    useEffect(() => {
      const group = garmentGroupRef.current;
      if (!group) return;
      if (studioGarment === 'caps') {
        group.rotation.set(0.18, -0.45, 0);
      } else {
        group.rotation.set(0, side === 'back' ? Math.PI : 0, 0);
      }
      invalidateRef.current?.();
    }, [side, studioGarment]);

    // 4. Project Artwork / Text onto Garment UV Texture
    useEffect(() => {
      const canvas = textureCanvasRef.current;
      const tex = dynamicTextureRef.current;
      const model = modelInstanceRef.current;
      if (!canvas || !tex || !model) return;

      const effectiveZone =
        studioGarment === 'caps'
          ? ('front_center_panel' as const)
          : side === 'back'
          ? ('back_center' as const)
          : ('front_chest' as const);

      const artworks: ArtworkItem[] = artworkUrl
        ? [
            {
              id: 'landing-art',
              url: artworkUrl,
              name: 'Custom Artwork',
              zone: effectiveZone,
              scale,
              posX,
              posY,
              rotation: 0,
              visible: true,
            },
          ]
        : [];

      const textItems: TextItem[] =
        !artworkUrl && textOverlay.trim()
          ? [
              {
                id: 'landing-txt',
                text: textOverlay.trim(),
                zone: effectiveZone,
                fontFamily: 'Michroma, sans-serif',
                color: colorHex.toLowerCase() === '#f4f4f2' ? '#111318' : '#e9edf5',
                scale,
                posX,
                posY,
                rotation: 0,
                align: 'center',
                isBold: true,
                isItalic: false,
                visible: true,
              },
            ]
          : [];

      const hasGraphics = artworks.length > 0 || textItems.length > 0;
      if (!hasGraphics) {
        model.updateTexture(null as unknown as THREE.CanvasTexture);
        targetThreeColorRef.current.set(colorHex);
        colorLerpActiveRef.current = true;
        invalidateRef.current?.();
        return;
      }

      let cancelled = false;
      renderUVTexture({
        canvas,
        garmentType: studioGarment,
        garmentColorHex: colorHex,
        artworks,
        textItems,
        onRenderComplete: () => {
          if (cancelled || !modelInstanceRef.current) return;
          tex.needsUpdate = true;
          model.updateTexture(tex);
          model.updateColor('#FFFFFF');
          invalidateRef.current?.();
        },
      });

      return () => {
        cancelled = true;
      };
    }, [studioGarment, colorHex, side, artworkUrl, textOverlay, scale, posX, posY, isLoading]);

    const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
      draggingRef.current = true;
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
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-[#0d0f14]/85">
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
          aria-label="Interactive 3D garment preview — drag to rotate"
        />
      </div>
    );
  }
);

DtfScene.displayName = 'DtfScene';
export default DtfScene;
