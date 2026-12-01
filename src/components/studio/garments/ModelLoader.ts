import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { GarmentType, GarmentModelInstance, GarmentConfig } from './types';
import { createTShirtModel } from './TShirtModel';
import { createHoodieModel } from './HoodieModel';
import { createCapModel } from './CapModel';

export async function loadGarmentModel(
  type: GarmentType,
  config: GarmentConfig
): Promise<GarmentModelInstance> {
  const glbPath = `/models/${type === 't-shirts' ? 'tshirt' : type === 'hoodies' ? 'hoodie' : 'cap'}.glb`;

  try {
    const loader = new GLTFLoader();
    const gltf = await new Promise<any>((resolve, reject) => {
      loader.load(glbPath, resolve, undefined, reject);
    });

    const rawScene = gltf.scene;
    rawScene.name = `${type}_RawScene`;

    // 1. Auto-center and normalize scale
    rawScene.updateWorldMatrix(true, true);
    const box = new THREE.Box3().setFromObject(rawScene);
    const center = new THREE.Vector3();
    box.getCenter(center);
    const size = new THREE.Vector3();
    box.getSize(size);

    // Wrapper group that rotates around origin (0, 0, 0)
    const wrapperGroup = new THREE.Group();
    wrapperGroup.name = `${type}_StudioWrapper`;

    // Place scene so center of bounding box is at local origin
    rawScene.position.set(-center.x, -center.y, -center.z);
    wrapperGroup.add(rawScene);

    // Anatomical target sizes in Three.js viewport
    let targetSize = 1.85;
    let scale = 1.0;

    if (type === 't-shirts') {
      targetSize = 1.85;
      scale = targetSize / (size.y || 1);
      wrapperGroup.scale.setScalar(scale);
      wrapperGroup.position.set(0, 0, 0);
    } else if (type === 'hoodies') {
      targetSize = 1.95;
      scale = targetSize / (size.y || 1);
      wrapperGroup.scale.setScalar(scale);
      wrapperGroup.position.set(0, -0.05, 0);

      // Normalize hoodie UVs across CLO3D pattern bounds
      const minU = -0.2675;
      const rangeU = 0.5350;
      const minV = -0.3520;
      const rangeV = 0.7902;

      rawScene.traverse((child: any) => {
        if (child.isMesh && child.geometry && child.geometry.attributes.uv) {
          const uv = child.geometry.attributes.uv;
          for (let i = 0; i < uv.count; i++) {
            const u = uv.getX(i);
            const v = uv.getY(i);
            // Invert U so graphics and text read in natural left-to-right orientation
            uv.setXY(i, 1 - (u - minU) / rangeU, (v - minV) / rangeV);
          }
          uv.needsUpdate = true;
        }
      });
    } else if (type === 'caps') {
      targetSize = 1.55;
      const maxDim = Math.max(size.x, size.y, size.z);
      scale = targetSize / (maxDim || 1);
      wrapperGroup.scale.setScalar(scale);
      // Classic commercial 3/4 apparel catalog angle for caps to display curved visor & crown
      wrapperGroup.position.set(0, -0.05, 0);
      wrapperGroup.rotation.set(0.18, -0.55, 0);
    }

    // 2. Configure PBR Materials
    const fabricMaterials: THREE.MeshStandardMaterial[] = [];
    let hasArtwork = false;

    rawScene.traverse((child: any) => {
      if (child.isMesh && child.material) {
        child.castShadow = true;
        child.receiveShadow = true;

        const mats: THREE.MeshStandardMaterial[] = Array.isArray(child.material)
          ? child.material
          : [child.material];

        mats.forEach((mat) => {
          if (!(mat instanceof THREE.MeshStandardMaterial)) return;

          // Metal hardware on Cap (eyelets, buckle)
          if (child.name.includes('Eyelet') || child.name.includes('Buckle') || mat.name === 'CapHardware') {
            mat.roughness = 0.25;
            mat.metalness = 0.88;
            mat.color.set(0xa8a8a8);
            mat.needsUpdate = true;
            return;
          }

          // Cap Details (top button, seams, strap)
          if (mat.name === 'CapDetails') {
            mat.roughness = 0.75;
            mat.metalness = 0.05;
            mat.color.set(config.colorHex);
            mat.needsUpdate = true;
            fabricMaterials.push(mat);
            return;
          }

          // Fabric materials
          if (type === 't-shirts') {
            // Realistic Cotton Jersey
            mat.roughness = 0.82;
            mat.metalness = 0.02;
            mat.side = THREE.DoubleSide;
          } else if (type === 'hoodies') {
            // French Terry Cotton Fleece
            mat.roughness = 0.88;
            mat.metalness = 0.02;
            mat.side = THREE.DoubleSide;
          } else if (type === 'caps') {
            // Cotton Twill
            mat.roughness = 0.80;
            mat.metalness = 0.03;
            mat.side = THREE.DoubleSide;
          }

          mat.color.set(config.colorHex);
          if (config.texture) {
            mat.map = config.texture;
          }
          mat.needsUpdate = true;
          fabricMaterials.push(mat);
        });
      }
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
        wrapperGroup.traverse((child: any) => {
          if (child.geometry) child.geometry.dispose();
        });
        fabricMaterials.forEach((m) => m.dispose());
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
