import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { GarmentType, GarmentModelInstance, GarmentConfig } from './types';
import { createTShirtModel } from './TShirtModel';
import { createHoodieModel } from './HoodieModel';
import { createCapModel } from './CapModel';

interface CachedGarmentTemplate {
  template: THREE.Group;
  type: GarmentType;
}

const templateCache = new Map<GarmentType, Promise<CachedGarmentTemplate>>();
let sharedLoader: GLTFLoader | null = null;
let idlePreloadStarted = false;

function getLoader(): GLTFLoader {
  if (!sharedLoader) {
    sharedLoader = new GLTFLoader();
    sharedLoader.setMeshoptDecoder(MeshoptDecoder);
  }
  return sharedLoader;
}

function getGlbPath(type: GarmentType): string {
  return `/models/${type === 't-shirts' ? 'tshirt' : type === 'hoodies' ? 'hoodie' : 'cap'}.glb`;
}

async function loadAndNormalizeTemplate(type: GarmentType): Promise<CachedGarmentTemplate> {
  const glbPath = getGlbPath(type);
  const loader = getLoader();
  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.load(glbPath, resolve, undefined, reject);
  });

  const rawScene = gltf.scene;
  rawScene.name = `${type}_RawScene`;

  // 1. Auto-center and normalize scale once
  rawScene.updateWorldMatrix(true, true);
  const box = new THREE.Box3().setFromObject(rawScene);
  const center = new THREE.Vector3();
  box.getCenter(center);
  const size = new THREE.Vector3();
  box.getSize(size);

  const wrapperGroup = new THREE.Group();
  wrapperGroup.name = `${type}_StudioWrapper`;
  rawScene.position.set(-center.x, -center.y, -center.z);
  wrapperGroup.add(rawScene);

  if (type === 't-shirts') {
    const scale = 1.85 / (size.y || 1);
    wrapperGroup.scale.setScalar(scale);
    wrapperGroup.position.set(0, 0, 0);
  } else if (type === 'hoodies') {
    const scale = 1.95 / (size.y || 1);
    wrapperGroup.scale.setScalar(scale);
    wrapperGroup.position.set(0, -0.05, 0);

    // Normalize hoodie UVs once across CLO3D pattern bounds
    const minU = -0.2675;
    const rangeU = 0.535;
    const minV = -0.352;
    const rangeV = 0.7902;

    rawScene.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (mesh.isMesh && mesh.geometry?.attributes?.uv) {
        const uv = mesh.geometry.attributes.uv;
        for (let i = 0; i < uv.count; i++) {
          const u = uv.getX(i);
          const v = uv.getY(i);
          uv.setXY(i, 1 - (u - minU) / rangeU, (v - minV) / rangeV);
        }
        uv.needsUpdate = true;
      }
    });
  } else if (type === 'caps') {
    const maxDim = Math.max(size.x, size.y, size.z);
    const scale = 1.55 / (maxDim || 1);
    wrapperGroup.scale.setScalar(scale);
    wrapperGroup.position.set(0, -0.05, 0);
    wrapperGroup.rotation.set(0.18, -0.55, 0);
  }

  return { template: wrapperGroup, type };
}

function getCachedTemplate(type: GarmentType): Promise<CachedGarmentTemplate> {
  const existing = templateCache.get(type);
  if (existing) return existing;

  const promise = loadAndNormalizeTemplate(type).catch((err) => {
    templateCache.delete(type);
    throw err;
  });
  templateCache.set(type, promise);
  return promise;
}

/**
 * Staggers low-priority background GLB preloads during browser idle slots
 * instead of competing with Hero first paint.
 */
export function preloadGarmentModelsStaggered() {
  if (typeof window === 'undefined' || idlePreloadStarted) return;
  idlePreloadStarted = true;

  const order: GarmentType[] = ['t-shirts', 'hoodies', 'caps'];
  const ric = (window as Window & { requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number })
    .requestIdleCallback;

  order.forEach((type, idx) => {
    const start = () => {
      getCachedTemplate(type).catch(() => {});
    };
    if (typeof ric === 'function') {
      window.setTimeout(() => ric(start, { timeout: 2500 }), idx * 900);
    } else {
      window.setTimeout(start, 800 + idx * 900);
    }
  });
}

export async function loadGarmentModel(
  type: GarmentType,
  config: GarmentConfig
): Promise<GarmentModelInstance> {
  try {
    const cached = await getCachedTemplate(type);
    // Clone hierarchy cleanly (shares cached BufferGeometry across all scenes)
    const wrapperGroup = cached.template.clone(true);

    // Clone and configure PBR materials per instance so color/texture remain isolated
    const fabricMaterials: THREE.MeshStandardMaterial[] = [];
    const clonedMaterials: THREE.Material[] = [];

    wrapperGroup.traverse((child) => {
      const mesh = child as THREE.Mesh;
      if (!mesh.isMesh || !mesh.material) return;

      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const rawMats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      const nextMats = rawMats.map((m) => {
        const cloned = m.clone();
        clonedMaterials.push(cloned);
        if (!(cloned instanceof THREE.MeshStandardMaterial)) return cloned;

        // Metal hardware on Cap (eyelets, buckle)
        if (child.name.includes('Eyelet') || child.name.includes('Buckle') || cloned.name === 'CapHardware') {
          cloned.roughness = 0.25;
          cloned.metalness = 0.88;
          cloned.color.set(0xa8a8a8);
          cloned.needsUpdate = true;
          return cloned;
        }

        // Cap Details (top button, seams, strap)
        if (cloned.name === 'CapDetails') {
          cloned.roughness = 0.75;
          cloned.metalness = 0.05;
          cloned.color.set(config.colorHex);
          cloned.needsUpdate = true;
          fabricMaterials.push(cloned);
          return cloned;
        }

        // Fabric materials
        if (type === 't-shirts') {
          cloned.roughness = 0.82;
          cloned.metalness = 0.02;
          cloned.side = THREE.DoubleSide;
        } else if (type === 'hoodies') {
          cloned.roughness = 0.88;
          cloned.metalness = 0.02;
          cloned.side = THREE.DoubleSide;
        } else if (type === 'caps') {
          cloned.roughness = 0.8;
          cloned.metalness = 0.03;
          cloned.side = THREE.DoubleSide;
        }

        cloned.color.set(config.colorHex);
        if (config.texture) {
          cloned.map = config.texture;
        }
        cloned.needsUpdate = true;
        fabricMaterials.push(cloned);
        return cloned;
      });

      mesh.material = Array.isArray(mesh.material) ? nextMats : nextMats[0];
    });

    return {
      group: wrapperGroup,
      materials: fabricMaterials,
      updateColor: (hex: string) => {
        fabricMaterials.forEach((m) => {
          m.color.set(hex);
          m.needsUpdate = true;
        });
      },
      updateTexture: (tex: THREE.CanvasTexture | null) => {
        fabricMaterials.forEach((m) => {
          m.map = tex;
          m.needsUpdate = true;
        });
      },
      dispose: () => {
        // Dispose per-instance cloned materials only; shared cached geometries stay reusable
        clonedMaterials.forEach((m) => m.dispose());
      },
    };
  } catch (err) {
    console.warn(`[Printreve 3D Studio] Falling back to procedural 3D model for [${type}]:`, err);
  }

  // Fallback procedural models
  switch (type) {
    case 't-shirts':
      return createTShirtModel(config);
    case 'hoodies':
      return createHoodieModel(config);
    case 'caps':
      return createCapModel(config);
    default:
      return createTShirtModel(config);
  }
}
