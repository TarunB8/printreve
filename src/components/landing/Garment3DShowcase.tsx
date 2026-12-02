'use client';

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GarmentModelInstance, GarmentType } from '@/components/studio/garments/types';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { renderUVTexture, TextItem } from '@/components/studio/utils/textureGenerator';
import { BrandLoader } from '@/components/ui/BrandLoader';
import { Cap, Hoodie, Tee } from './Garments';
import { registerPerfRenderer } from '@/lib/perfTelemetry';

let showcaseSeq = 0;

interface Garment3DShowcaseProps {
  garmentType: GarmentType;
  colorHex?: string;
  labelText?: string;
  textColor?: string;
  autoRotate?: boolean;
  initialYaw?: number;
  className?: string;
}

export function Garment3DShowcase({
  garmentType,
  colorHex = '#111318',
  labelText = 'PRINTREVE',
  textColor = '#35e0ff',
  autoRotate = true,
  initialYaw = 0.436, // ~25 deg front 3/4 view
  className = 'w-full h-full',
}: Garment3DShowcaseProps) {
  const mountRef = useRef<HTMLDivElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [contextLost, setContextLost] = useState(false);

  useEffect(() => {
    const el = mountRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        setIsVisible(entries.some((e) => e.isIntersecting));
      },
      { rootMargin: '300px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || !isVisible) return;

    let active = true;
    const w = container.clientWidth || 360;
    const h = container.clientHeight || 420;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 100);
    camera.position.set(0, 0, garmentType === 'caps' ? 2.15 : 2.75);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setContextLost(true);
      setIsLoading(false);
      return;
    }
    const unregisterPerf = registerPerfRenderer(`showcase-${garmentType}-${++showcaseSeq}`, renderer);
    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => {
      setContextLost(false);
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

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

    const texCanvas = document.createElement('canvas');
    texCanvas.width = 1024;
    texCanvas.height = 1024;
    const dynTex = new THREE.CanvasTexture(texCanvas);
    dynTex.flipY = false;
    dynTex.colorSpace = THREE.SRGBColorSpace;

    let modelInstance: GarmentModelInstance | null = null;
    let animId = 0;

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
      const pad = 1.24; // ~12% padding on each edge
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
          colorHex,
          texture: labelText ? dynTex : null,
        });
        if (!active) {
          instance.dispose();
          return;
        }
        modelInstance = instance;
        instance.group.rotation.set(garmentType === 'caps' ? 0.16 : 0.04, initialYaw, 0);
        scene.add(instance.group);
        frameModel(instance);
        if (active) setIsLoading(false);

        if (labelText) {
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
            garmentColorHex: colorHex,
            artworks: [],
            textItems,
            onRenderComplete: () => {
              if (!active) return;
              dynTex.needsUpdate = true;
              instance.updateTexture(dynTex);
              instance.updateColor('#FFFFFF');
            },
          });
        }
      } catch (err) {
        console.error('[Printreve Showcase 3D] Load error:', err);
      }
    }

    initModel();

    let lastTime = performance.now();
    const animate = () => {
      if (!active) return;
      animId = requestAnimationFrame(animate);
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (modelInstance && autoRotate) {
        const draggingReel = Boolean(container.closest('.is-dragging'));
        if (!draggingReel) {
          modelInstance.group.rotation.y += 0.15 * dt; // ~0.15 rad/s slow turntable
        }
      }
      renderer.render(scene, camera);
    };
    animate();

    const ro = new ResizeObserver(() => {
      if (!container) return;
      const nw = container.clientWidth || 360;
      const nh = container.clientHeight || 420;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      if (modelInstance) frameModel(modelInstance);
    });
    ro.observe(container);

    return () => {
      active = false;
      cancelAnimationFrame(animId);
      ro.disconnect();
      if (modelInstance) {
        scene.remove(modelInstance.group);
        modelInstance.dispose();
      }
      dynTex.dispose();
      if (renderer.domElement.parentElement) {
        renderer.domElement.parentElement.removeChild(renderer.domElement);
      }
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      unregisterPerf();
      renderer.dispose();
    };
  }, [isVisible, garmentType, colorHex, labelText, textColor, autoRotate, initialYaw]);

  const poster = (
    <div className="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
      <div className="w-[74%] max-w-[260px]">
        {garmentType === 't-shirts' && <Tee color={colorHex} />}
        {garmentType === 'hoodies' && <Hoodie color={colorHex} />}
        {garmentType === 'caps' && <Cap color={colorHex} />}
      </div>
    </div>
  );

  return (
    <div className={`relative ${className}`}>
      {(!isVisible || contextLost) && poster}
      {isVisible && !contextLost && isLoading && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
          <BrandLoader compact dark message="Loading 3D..." />
        </div>
      )}
      <div ref={mountRef} className="w-full h-full" aria-hidden="true" />
    </div>
  );
}
