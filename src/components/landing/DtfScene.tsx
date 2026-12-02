'use client';

import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { GarmentModelInstance, GarmentType } from '@/components/studio/garments/types';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { ArtworkItem, TextItem, renderUVTexture } from '@/components/studio/utils/textureGenerator';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Cap, Hoodie, Tee } from './Garments';
import { registerPerfRenderer } from '@/lib/perfTelemetry';

export type DtfGarment = 'tee' | 'hoodie' | 'cap';
export type DtfPrintSide = 'front' | 'back';

export interface DtfSceneRef {
  capturePng: () => string;
}

interface DtfSceneProps {
  garment: DtfGarment;
  colorHex: string;
  side: DtfPrintSide;
  artworkUrl: string | null;
  textOverlay: string;
  scale: number;
  posX: number;
  posY: number;
}

function mapGarmentType(g: DtfGarment): GarmentType {
  if (g === 'hoodie') return 'hoodies';
  if (g === 'cap') return 'caps';
  return 't-shirts';
}

const DtfScene = forwardRef<DtfSceneRef, DtfSceneProps>(
  ({ garment, colorHex, side, artworkUrl, textOverlay, scale, posX, posY }, ref) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const sceneRef = useRef<THREE.Scene | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const modelInstanceRef = useRef<GarmentModelInstance | null>(null);
    const garmentGroupRef = useRef<THREE.Group | null>(null);
    const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dynamicTextureRef = useRef<THREE.CanvasTexture | null>(null);
    const colorHexRef = useRef(colorHex);
    colorHexRef.current = colorHex;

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

    // 1. Initialize Three.js Scene & Lighting
    useEffect(() => {
      const container = mountRef.current;
      if (!container) return;
      const w = container.clientWidth || 560;
      const h = container.clientHeight || 480;

      const scene = new THREE.Scene();
      sceneRef.current = scene;

      const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 100);
      camera.position.set(0, 0, studioGarment === 'caps' ? 2.2 : 2.85);
      cameraRef.current = camera;

      let renderer: THREE.WebGLRenderer;
      try {
        renderer = new THREE.WebGLRenderer({
          antialias: true,
          alpha: true,
          preserveDrawingBuffer: true,
        });
      } catch {
        setContextLost(true);
        setIsLoading(false);
        return;
      }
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
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);
      rendererRef.current = renderer;

      const ambient = new THREE.AmbientLight('#ffffff', 0.75);
      scene.add(ambient);

      const keyLight = new THREE.DirectionalLight('#fffbf5', 1.4);
      keyLight.position.set(3, 5, 4);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight('#e9edf5', 0.65);
      fillLight.position.set(-4, 2, 3);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight('#35e0ff', 0.65);
      rimLight.position.set(0, 4, -4);
      scene.add(rimLight);

      const bounceLight = new THREE.HemisphereLight('#ffffff', '#111318', 0.55);
      scene.add(bounceLight);

      const textureCanvas = document.createElement('canvas');
      textureCanvas.width = 2048;
      textureCanvas.height = 2048;
      textureCanvasRef.current = textureCanvas;

      const dynamicTexture = new THREE.CanvasTexture(textureCanvas);
      dynamicTexture.flipY = false;
      dynamicTexture.generateMipmaps = true;
      dynamicTexture.minFilter = THREE.LinearMipmapLinearFilter;
      dynamicTexture.magFilter = THREE.LinearFilter;
      dynamicTexture.colorSpace = THREE.SRGBColorSpace;
      dynamicTextureRef.current = dynamicTexture;

      let animId = 0;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };
      animate();

      const ro = new ResizeObserver(() => {
        if (!container || !rendererRef.current || !cameraRef.current) return;
        const nw = container.clientWidth || 560;
        const nh = container.clientHeight || 480;
        cameraRef.current.aspect = nw / nh;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(nw, nh);
      });
      ro.observe(container);

      return () => {
        cancelAnimationFrame(animId);
        ro.disconnect();
        dynamicTexture.dispose();
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
        renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
        renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
        unregisterPerf();
        renderer.dispose();
      };
    }, []);

    // 2. Load Realistic GLB Model (matching 3D Custom Studio)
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
            studioGarment === 'caps' ? -0.45 : 0,
            0
          );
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
        model.updateTexture(null as any);
        model.updateColor(colorHex);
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
        },
      });

      return () => {
        cancelled = true;
      };
    }, [studioGarment, colorHex, side, artworkUrl, textOverlay, scale, posX, posY, isLoading]);

    // Drag to orbit (no wheel zoom so page scroll stays smooth)
    const draggingRef = useRef(false);
    const lastPosRef = useRef({ x: 0, y: 0 });

    const onPointerDown = (e: React.PointerEvent) => {
      draggingRef.current = true;
      lastPosRef.current = { x: e.clientX, y: e.clientY };
    };
    const onPointerMove = (e: React.PointerEvent) => {
      if (!draggingRef.current || !garmentGroupRef.current) return;
      const dx = e.clientX - lastPosRef.current.x;
      const dy = e.clientY - lastPosRef.current.y;
      garmentGroupRef.current.rotation.y += dx * 0.012;
      garmentGroupRef.current.rotation.x = Math.max(
        -0.45,
        Math.min(0.45, garmentGroupRef.current.rotation.x + dy * 0.008)
      );
      lastPosRef.current = { x: e.clientX, y: e.clientY };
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
          <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center bg-ink/80 backdrop-blur-md">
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
