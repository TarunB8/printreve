'use client';

import React, { useRef, useEffect, useState, useImperativeHandle, forwardRef } from 'react';
import * as THREE from 'three';
import {
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Minimize2,
  RefreshCcw,
  Sparkles,
} from 'lucide-react';
import { GarmentType, GarmentModelInstance } from './garments/types';
import { loadGarmentModel } from './garments/ModelLoader';
import { ArtworkItem, TextItem, renderUVTexture, PrintZone } from './utils/textureGenerator';

export interface ThreeGarmentCanvasRef {
  captureSnapshot: () => string;
  resetView: () => void;
  setAngle: (angle: 'front' | 'back' | 'left' | 'right' | 'top') => void;
}

interface ThreeGarmentCanvasProps {
  garmentType: GarmentType;
  colorHex: string;
  artworks: ArtworkItem[];
  textItems: TextItem[];
  activeZone: PrintZone;
  selectedElementId?: string | null;
  onZoneChange?: (zone: PrintZone) => void;
}

const ThreeGarmentCanvas = forwardRef<ThreeGarmentCanvasRef, ThreeGarmentCanvasProps>(
  (
    {
      garmentType,
      colorHex,
      artworks,
      textItems,
      activeZone,
      selectedElementId = null,
      onZoneChange,
    },
    ref
  ) => {
    const mountRef = useRef<HTMLDivElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);

    const sceneRef = useRef<THREE.Scene | null>(null);
    const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
    const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
    const modelInstanceRef = useRef<GarmentModelInstance | null>(null);
    const garmentGroupRef = useRef<THREE.Group | null>(null);

    const textureCanvasRef = useRef<HTMLCanvasElement | null>(null);
    const dynamicTextureRef = useRef<THREE.CanvasTexture | null>(null);
    const colorHexRef = useRef(colorHex);
    colorHexRef.current = colorHex;

    // Interactive states
    const [isPointerDown, setIsPointerDown] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [activeAngle, setActiveAngle] = useState<'front' | 'back' | 'left' | 'right' | 'top'>('front');
    const [isLoadingModel, setIsLoadingModel] = useState(true);

    const pointerStartRef = useRef({ x: 0, y: 0 });
    const zoomLevel = useRef(garmentType === 'caps' ? 2.2 : 2.85);

    // 1. Initialize Three.js Scene, Camera, Lighting & Renderer
    useEffect(() => {
      if (!mountRef.current) return;
      const width = mountRef.current.clientWidth || 600;
      const height = mountRef.current.clientHeight || 520;

      // Scene
      const scene = new THREE.Scene();
      sceneRef.current = scene;

      // Camera
      const initialZ = garmentType === 'caps' ? 2.2 : 2.85;
      zoomLevel.current = initialZ;
      const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
      camera.position.set(0, 0, initialZ);
      cameraRef.current = camera;

      // Renderer with high dynamic range and screenshot capability
      const renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        preserveDrawingBuffer: true,
      });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.08;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      rendererRef.current = renderer;

      mountRef.current.innerHTML = '';
      mountRef.current.appendChild(renderer.domElement);

      // Studio Multi-Source Lighting
      const ambientLight = new THREE.AmbientLight(0xffffff, 1.25);
      scene.add(ambientLight);

      // Key light
      const keyLight = new THREE.DirectionalLight(0xfff8f2, 2.0);
      keyLight.position.set(4, 5, 4);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.width = 1024;
      keyLight.shadow.mapSize.height = 1024;
      scene.add(keyLight);

      // Fill light
      const fillLight = new THREE.DirectionalLight(0xe8f0fe, 1.1);
      fillLight.position.set(-4, 3, 2);
      scene.add(fillLight);

      // Rim light
      const rimLight = new THREE.DirectionalLight(0xffffff, 0.7);
      rimLight.position.set(0, 4, -4);
      scene.add(rimLight);

      // Ground bounce
      const bounceLight = new THREE.HemisphereLight(0xffffff, 0xe0d8cf, 0.55);
      scene.add(bounceLight);

      // 2048x2048 Dynamic Canvas Texture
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

      // Animation Loop
      let animId: number;
      const animate = () => {
        animId = requestAnimationFrame(animate);
        renderer.render(scene, camera);
      };
      animate();

      // Window / Container Resize Handler
      const handleResize = () => {
        if (!mountRef.current || !rendererRef.current || !cameraRef.current) return;
        const w = mountRef.current.clientWidth;
        const h = mountRef.current.clientHeight;
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      };
      window.addEventListener('resize', handleResize);

      return () => {
        cancelAnimationFrame(animId);
        window.removeEventListener('resize', handleResize);
        if (renderer.domElement.parentElement) {
          renderer.domElement.parentElement.removeChild(renderer.domElement);
        }
        renderer.dispose();
      };
    }, []);

    // 2. Load and Switch 3D Garment Models
    useEffect(() => {
      let isMounted = true;
      setIsLoadingModel(true);

      async function switchModel() {
        if (!sceneRef.current || !dynamicTextureRef.current) return;

        // Dispose existing model
        if (modelInstanceRef.current) {
          sceneRef.current.remove(modelInstanceRef.current.group);
          modelInstanceRef.current.dispose();
          modelInstanceRef.current = null;
        }

        try {
          const hasGraphics =
            artworks.some((a) => a.visible !== false) ||
            textItems.some((t) => t.visible !== false && t.text.trim().length > 0);

          const modelInstance = await loadGarmentModel(garmentType, {
            colorHex: hasGraphics ? '#FFFFFF' : colorHex,
            texture: hasGraphics ? dynamicTextureRef.current : (null as any),
          });

          if (!isMounted) {
            modelInstance.dispose();
            return;
          }

          modelInstanceRef.current = modelInstance;
          garmentGroupRef.current = modelInstance.group;
          sceneRef.current.add(modelInstance.group);

          // Apply latest color and texture on load
          const currentColor = colorHexRef.current;
          if (hasGraphics && dynamicTextureRef.current) {
            modelInstance.updateTexture(dynamicTextureRef.current);
            modelInstance.updateColor('#FFFFFF');
          } else {
            modelInstance.updateTexture(null as any);
            modelInstance.updateColor(currentColor);
          }

          // Position camera based on garment dimensions
          const targetZ = garmentType === 'caps' ? 2.2 : 2.85;
          zoomLevel.current = targetZ;
          if (cameraRef.current) {
            cameraRef.current.position.set(0, 0, targetZ);
          }

          // Initial rotation
          if (garmentType === 'caps') {
            modelInstance.group.rotation.set(0.18, -0.55, 0);
          } else {
            modelInstance.group.rotation.set(0, 0, 0);
          }
          setActiveAngle('front');
        } catch (err) {
          console.error('[Printreve 3D Studio] Error switching model:', err);
        } finally {
          if (isMounted) setIsLoadingModel(false);
        }
      }

      switchModel();

      return () => {
        isMounted = false;
      };
    }, [garmentType]);

    // 3. Update Garment Material Color & Texture Live
    useEffect(() => {
      const canvas = textureCanvasRef.current;
      if (!canvas) return;

      const hasGraphics =
        artworks.some((a) => a.visible !== false) ||
        textItems.some((t) => t.visible !== false && t.text.trim().length > 0);

      renderUVTexture({
        canvas,
        garmentType,
        garmentColorHex: colorHex,
        artworks,
        textItems,
        selectedElementId,
        onRenderComplete: () => {
          if (dynamicTextureRef.current) {
            dynamicTextureRef.current.needsUpdate = true;
          }
        },
      });

      if (dynamicTextureRef.current) {
        dynamicTextureRef.current.needsUpdate = true;
      }

      if (modelInstanceRef.current) {
        if (hasGraphics && dynamicTextureRef.current) {
          modelInstanceRef.current.updateTexture(dynamicTextureRef.current);
          modelInstanceRef.current.updateColor('#FFFFFF');
        } else {
          modelInstanceRef.current.updateTexture(null as any);
          modelInstanceRef.current.updateColor(colorHex);
        }
      }
    }, [garmentType, colorHex, artworks, textItems, selectedElementId]);

    // 4. Automatic Camera Angle Alignment when active print zone changes
    useEffect(() => {
      if (!garmentGroupRef.current) return;

      switch (activeZone) {
        case 'front_chest':
        case 'center_chest':
        case 'left_chest':
        case 'right_chest':
        case 'full_front':
        case 'upper_front':
        case 'lower_front':
        case 'pocket_area':
        case 'front_panel':
        case 'front_center_panel':
        case 'left_front_panel':
        case 'right_front_panel':
          rotateToAngle('front');
          break;
        case 'back':
        case 'back_center':
        case 'upper_back':
        case 'lower_back':
        case 'back_panel':
          rotateToAngle('back');
          break;
        case 'left_sleeve':
        case 'left_side':
        case 'side_panel':
          rotateToAngle('left');
          break;
        case 'right_sleeve':
        case 'right_side':
          rotateToAngle('right');
          break;
        default:
          break;
      }
    }, [activeZone]);

    // Camera presets
    const rotateToAngle = (angle: 'front' | 'back' | 'left' | 'right' | 'top') => {
      if (!garmentGroupRef.current) return;
      setActiveAngle(angle);

      switch (angle) {
        case 'front':
          if (garmentType === 'caps') {
            garmentGroupRef.current.rotation.set(0.18, -0.55, 0);
          } else {
            garmentGroupRef.current.rotation.set(0, 0, 0);
          }
          break;
        case 'back':
          garmentGroupRef.current.rotation.set(0, Math.PI, 0);
          break;
        case 'left':
          garmentGroupRef.current.rotation.set(0, Math.PI / 2.2, 0);
          break;
        case 'right':
          garmentGroupRef.current.rotation.set(0, -Math.PI / 2.2, 0);
          break;
        case 'top':
          garmentGroupRef.current.rotation.set(Math.PI / 3.2, 0, 0);
          break;
      }
    };

    // Zoom handler
    const handleZoom = (delta: number) => {
      if (!cameraRef.current) return;
      const minZ = garmentType === 'caps' ? 1.4 : 1.8;
      const maxZ = garmentType === 'caps' ? 3.6 : 4.4;
      zoomLevel.current = Math.max(minZ, Math.min(maxZ, zoomLevel.current + delta));
      cameraRef.current.position.z = zoomLevel.current;
    };

    // Reset View
    const handleReset = () => {
      rotateToAngle('front');
      const targetZ = garmentType === 'caps' ? 2.2 : 2.85;
      zoomLevel.current = targetZ;
      if (cameraRef.current) cameraRef.current.position.set(0, 0, targetZ);
    };

    // Toggle Fullscreen
    const toggleFullscreen = () => {
      if (!containerRef.current) return;
      if (!document.fullscreenElement) {
        containerRef.current.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
      } else {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
      }
    };

    // 5. Pointer Interactions (3D Garment 360 Orbit Only — direct artwork dragging disabled)
    const handlePointerDown = (e: React.PointerEvent) => {
      setIsPointerDown(true);
      pointerStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerMove = (e: React.PointerEvent) => {
      if (!isPointerDown || !garmentGroupRef.current) return;

      const deltaX = e.clientX - pointerStartRef.current.x;
      const deltaY = e.clientY - pointerStartRef.current.y;

      garmentGroupRef.current.rotation.y += deltaX * 0.012;
      garmentGroupRef.current.rotation.x = Math.max(
        -0.5,
        Math.min(0.5, garmentGroupRef.current.rotation.x + deltaY * 0.008)
      );

      pointerStartRef.current = { x: e.clientX, y: e.clientY };
    };

    const handlePointerUp = () => {
      setIsPointerDown(false);
    };

    // Wheel Zoom handler
    const handleWheel = (e: React.WheelEvent) => {
      e.preventDefault();
      handleZoom(e.deltaY * 0.002);
    };

    // Expose imperative methods to parent via Ref
    useImperativeHandle(ref, () => ({
      captureSnapshot: () => {
        if (!rendererRef.current) return '';
        return rendererRef.current.domElement.toDataURL('image/png', 0.95);
      },
      resetView: handleReset,
      setAngle: rotateToAngle,
    }));

    return (
      <div
        ref={containerRef}
        className={`studio-preview relative w-full h-full min-h-[520px] flex items-center justify-center rounded-3xl overflow-hidden select-none border border-[var(--hair)] shadow-inner ${
          isFullscreen ? 'fixed inset-0 z-50 rounded-none' : ''
        }`}
      >
        {/* Loading Overlay */}
        {isLoadingModel && (
          <div className="absolute inset-0 z-30 bg-white/70 backdrop-blur-sm flex flex-col items-center justify-center gap-3">
            <div className="w-9 h-9 border-3 border-[#171717] border-t-transparent rounded-full animate-spin" />
            <p className="text-xs font-semibold text-slate-700">Loading 3D {garmentType} model...</p>
          </div>
        )}

        {/* 3D WebGL Canvas */}
        <div
          ref={mountRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          onWheel={handleWheel}
          className={`w-full h-full flex items-center justify-center touch-none ${
            isPointerDown ? 'cursor-grabbing' : 'cursor-grab'
          }`}
        />

        {/* Top Badges */}
        <div className="absolute top-4 left-4 z-20 flex flex-wrap items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-[11px] font-bold text-slate-800 border border-slate-200/80 shadow-xs flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#D97745]" />
            Real-Time 3D Studio
          </span>
          <span className="px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-md text-[10px] font-semibold text-white uppercase tracking-wider">
            {activeAngle} view
          </span>
        </div>

        {/* Floating Camera Presets Toolbar (Center Bottom) */}
        <div className="absolute bottom-5 left-1/2 -translate-x-1/2 z-20 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/90 backdrop-blur-md border border-slate-200 shadow-md">
          <button
            type="button"
            onClick={() => rotateToAngle('front')}
            className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
              activeAngle === 'front' ? 'bg-[#171717] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Front
          </button>
          <button
            type="button"
            onClick={() => rotateToAngle('back')}
            className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
              activeAngle === 'back' ? 'bg-[#171717] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Back
          </button>
          <button
            type="button"
            onClick={() => rotateToAngle('left')}
            className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
              activeAngle === 'left' ? 'bg-[#171717] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {garmentType === 'caps' ? 'Left Side' : 'Left Sleeve'}
          </button>
          <button
            type="button"
            onClick={() => rotateToAngle('right')}
            className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
              activeAngle === 'right' ? 'bg-[#171717] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {garmentType === 'caps' ? 'Right Side' : 'Right Sleeve'}
          </button>
          {garmentType === 'caps' && (
            <button
              type="button"
              onClick={() => rotateToAngle('top')}
              className={`px-3 py-1 text-xs rounded-full font-medium transition-all ${
                activeAngle === 'top' ? 'bg-[#171717] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Top
            </button>
          )}

          <div className="w-[1px] h-4 bg-slate-200 mx-1" />

          <button
            type="button"
            title="Reset View"
            onClick={handleReset}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right Floating Zoom & Fullscreen Controls */}
        <div className="absolute right-4 bottom-20 z-20 flex flex-col gap-1.5 p-1.5 rounded-2xl bg-white/90 backdrop-blur-md border border-slate-200 shadow-md">
          <button
            type="button"
            title="Zoom In"
            onClick={() => handleZoom(-0.25)}
            className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Zoom Out"
            onClick={() => handleZoom(0.25)}
            className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <div className="w-full h-[1px] bg-slate-200 my-0.5" />
          <button
            type="button"
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
            onClick={toggleFullscreen}
            className="w-8 h-8 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-xl transition-colors"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>

        {/* Bottom Hint */}
        <div className="absolute bottom-2 right-4 z-10 text-[10px] text-slate-400 font-medium hidden sm:block">
          Drag to rotate 360° • Scroll to zoom
        </div>
      </div>
    );
  }
);

ThreeGarmentCanvas.displayName = 'ThreeGarmentCanvas';

export default ThreeGarmentCanvas;
