import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';
import type { GarmentType } from './types';

export type PrintSide = 'front' | 'back';

export interface PrintAreaConfig {
  /** Normalized X center offset relative to garment width (-0.5..0.5) */
  xFrac: number;
  /** Normalized Y center offset relative to garment height (-0.5..0.5) */
  yFrac: number;
  /** Printable width as fraction of garment bounding box width */
  wFrac: number;
  /** Printable height as fraction of garment bounding box height */
  hFrac: number;
  /** Projection depth in normalized garment local units */
  depth: number;
  /** Outward projection orientation in garment local space */
  euler: [number, number, number];
}

export const PRINT_AREAS: Record<GarmentType, Partial<Record<PrintSide, PrintAreaConfig>>> = {
  't-shirts': {
    front: {
      xFrac: 0,
      yFrac: 0.1,
      wFrac: 0.27,
      hFrac: 0.34,
      depth: 0.32,
      euler: [0, 0, 0],
    },
    back: {
      xFrac: 0,
      yFrac: 0.11,
      wFrac: 0.27,
      hFrac: 0.34,
      depth: 0.32,
      euler: [0, Math.PI, 0],
    },
  },
  hoodies: {
    // Strictly chest above kangaroo pocket & between sleeves
    front: {
      xFrac: 0,
      yFrac: 0.08,
      wFrac: 0.21,
      hFrac: 0.21,
      depth: 0.28,
      euler: [0, 0, 0],
    },
    // Upper back strictly below hood
    back: {
      xFrac: 0,
      yFrac: 0.05,
      wFrac: 0.23,
      hFrac: 0.24,
      depth: 0.28,
      euler: [0, Math.PI, 0],
    },
  },
  caps: {
    // Front crown panel only
    front: {
      xFrac: 0,
      yFrac: 0.09,
      wFrac: 0.36,
      hFrac: 0.26,
      depth: 0.38,
      euler: [-0.24, 0, 0],
    },
  },
};

export interface DecalPlacementInput {
  garmentType: GarmentType;
  side: PrintSide;
  /** 20..100 percentage of valid print area (default 60) */
  sizePct: number;
  /** -1..1 normalized horizontal position inside valid print area */
  posX: number;
  /** -1..1 normalized vertical position inside valid print area */
  posY: number;
  text?: string;
  textColor?: string;
  fontFamily?: string;
  isBold?: boolean;
  isItalic?: boolean;
  artworkUrl?: string | null;
}

const DECAL_CONTAINER_NAME = '__printreve_decals__';
const GUIDE_NAME = '__printreve_print_guide__';

/**
 * Renders crisp 2048x2048 power-of-two decal texture (SRGB, mipmaps, max anisotropy <= 8).
 */
export async function renderCrispDecalTexture(
  input: DecalPlacementInput,
  renderer: THREE.WebGLRenderer
): Promise<THREE.CanvasTexture | null> {
  const hasArt = Boolean(input.artworkUrl);
  const cleanText = (input.text || '').trim();
  if (!hasArt && !cleanText) return null;

  const size = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);

  if (hasArt && input.artworkUrl) {
    await new Promise<void>((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        const aspect = img.naturalWidth / Math.max(1, img.naturalHeight);
        let drawW = size * 0.92;
        let drawH = drawW / aspect;
        if (drawH > size * 0.92) {
          drawH = size * 0.92;
          drawW = drawH * aspect;
        }
        ctx.drawImage(img, (size - drawW) / 2, (size - drawH) / 2, drawW, drawH);
        resolve();
      };
      img.onerror = () => resolve();
      img.src = input.artworkUrl!;
    });
  } else if (cleanText) {
    const color = input.textColor || '#e9edf5';
    const font = input.fontFamily || 'Michroma, Poppins, sans-serif';
    const weight = input.isBold === false ? '600' : '700';
    const style = input.isItalic ? 'italic' : 'normal';

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    // Fit multi-character line cleanly across 2048px canvas width
    let fontSize = 310;
    ctx.font = `${style} ${weight} ${fontSize}px ${font}`;
    const measured = ctx.measureText(cleanText).width;
    if (measured > size * 0.88) {
      fontSize = Math.max(88, Math.floor((fontSize * (size * 0.88)) / measured));
      ctx.font = `${style} ${weight} ${fontSize}px ${font}`;
    }
    ctx.fillText(cleanText, size / 2, size / 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.flipY = true;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  tex.needsUpdate = true;
  return tex;
}

function getAllowedTargetMeshes(group: THREE.Group, garmentType: GarmentType): THREE.Mesh[] {
  const meshes: THREE.Mesh[] = [];
  group.traverse((child) => {
    if (child.name === DECAL_CONTAINER_NAME || child.name === GUIDE_NAME) return;
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    if (garmentType === 'caps') {
      const n = mesh.name.toLowerCase();
      if (n.includes('brim') || n.includes('undervisor') || n.includes('eyelet') || n.includes('buckle') || n.includes('button') || n.includes('seam')) {
        return;
      }
    }
    meshes.push(mesh);
  });
  return meshes;
}

/**
 * Computes clamped decal box inside PRINT_AREAS and attaches projected DecalGeometry
 * + optional dashed area guide to the normalized garment wrapper group.
 */
export async function applyProjectedDecals(
  wrapperGroup: THREE.Group,
  placements: DecalPlacementInput[],
  renderer: THREE.WebGLRenderer,
  guideSide?: PrintSide | null
): Promise<() => void> {
  // Remove previous decals & guides
  const existing = wrapperGroup.getObjectByName(DECAL_CONTAINER_NAME);
  if (existing) {
    wrapperGroup.remove(existing);
    existing.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          mat.dispose();
        });
      }
    });
  }

  const decalContainer = new THREE.Group();
  decalContainer.name = DECAL_CONTAINER_NAME;

  // Measure garment Box3 cleanly in wrapper local space
  const savedRot = wrapperGroup.rotation.clone();
  const savedPos = wrapperGroup.position.clone();
  wrapperGroup.rotation.set(0, 0, 0);
  wrapperGroup.position.set(0, 0, 0);
  wrapperGroup.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(wrapperGroup);
  const boxSize = new THREE.Vector3();
  const boxCenter = new THREE.Vector3();
  box.getSize(boxSize);
  box.getCenter(boxCenter);

  const worldToLocal = new THREE.Matrix4().copy(wrapperGroup.matrixWorld).invert();
  const raycaster = new THREE.Raycaster();

  const garmentType = placements[0]?.garmentType || 't-shirts';
  const targetMeshes = getAllowedTargetMeshes(wrapperGroup, garmentType);

  // Build dashed guide rectangle when actively adjusting
  if (guideSide) {
    const area = PRINT_AREAS[garmentType]?.[guideSide] || PRINT_AREAS[garmentType]?.front;
    if (area) {
      const areaW = boxSize.x * area.wFrac;
      const areaH = boxSize.y * area.hFrac;
      const cx = boxCenter.x + boxSize.x * area.xFrac;
      const cy = boxCenter.y + boxSize.y * area.yFrac;
      const zGuide = guideSide === 'back' ? box.min.z - 0.015 : box.max.z + 0.015;
      const rectGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(cx - areaW / 2, cy - areaH / 2, zGuide),
        new THREE.Vector3(cx + areaW / 2, cy - areaH / 2, zGuide),
        new THREE.Vector3(cx + areaW / 2, cy + areaH / 2, zGuide),
        new THREE.Vector3(cx - areaW / 2, cy + areaH / 2, zGuide),
        new THREE.Vector3(cx - areaW / 2, cy - areaH / 2, zGuide),
      ]);
      const lineMat = new THREE.LineDashedMaterial({
        color: '#35e0ff',
        dashSize: 0.025,
        gapSize: 0.018,
        transparent: true,
        opacity: 0.85,
        depthTest: false,
      });
      const guideLine = new THREE.Line(rectGeo, lineMat);
      guideLine.computeLineDistances();
      guideLine.name = GUIDE_NAME;
      decalContainer.add(guideLine);
    }
  }

  for (const input of placements) {
    const validArea = PRINT_AREAS[input.garmentType]?.[input.side];
    if (!validArea) continue;

    const tex = await renderCrispDecalTexture(input, renderer);
    if (!tex) continue;

    const areaW = boxSize.x * validArea.wFrac;
    const areaH = boxSize.y * validArea.hFrac;
    const areaCx = boxCenter.x + boxSize.x * validArea.xFrac;
    const areaCy = boxCenter.y + boxSize.y * validArea.yFrac;

    const frac = Math.min(1, Math.max(0.2, input.sizePct / 100));
    const decalW = areaW * frac;
    const decalH = areaH * frac;

    // Strictly clamp horizontal & vertical translation inside PRINT_AREA bounds
    const maxOffX = Math.max(0, (areaW - decalW) * 0.5);
    const maxOffY = Math.max(0, (areaH - decalH) * 0.5);
    const clampedX = areaCx + Math.min(1, Math.max(-1, input.posX)) * maxOffX;
    const clampedY = areaCy + Math.min(1, Math.max(-1, input.posY)) * maxOffY;

    // Raycast onto garment surface from front (+Z) or back (-Z)
    const dir = input.side === 'back' ? new THREE.Vector3(0, 0, 1) : new THREE.Vector3(0, 0, -1);
    const originZ = input.side === 'back' ? box.min.z - 0.5 : box.max.z + 0.5;
    raycaster.set(new THREE.Vector3(clampedX, clampedY, originZ), dir);

    const hits = raycaster.intersectObjects(targetMeshes, false);
    if (hits.length === 0) {
      tex.dispose();
      continue;
    }

    const hit = hits[0];
    const targetMesh = hit.object as THREE.Mesh;
    const hitLocal = hit.point.clone().applyMatrix4(worldToLocal);
    // Project DecalGeometry in wrapper-aligned mesh space
    const meshInv = new THREE.Matrix4().copy(targetMesh.matrixWorld).invert();
    const posInMesh = hit.point.clone().applyMatrix4(meshInv);

    const meshScale = new THREE.Vector3();
    targetMesh.matrixWorld.decompose(new THREE.Vector3(), new THREE.Quaternion(), meshScale);
    const decalSize = new THREE.Vector3(
      decalW / Math.max(0.001, Math.abs(meshScale.x)),
      decalH / Math.max(0.001, Math.abs(meshScale.y)),
      validArea.depth / Math.max(0.001, Math.abs(meshScale.z))
    );

    const orient = new THREE.Euler(...validArea.euler);
    const decalGeo = new DecalGeometry(targetMesh, posInMesh, orient, decalSize);
    const decalMat = new THREE.MeshStandardMaterial({
      map: tex,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
      roughness: 0.65,
      metalness: 0.02,
      side: THREE.FrontSide,
    });

    const decalMesh = new THREE.Mesh(decalGeo, decalMat);
    // Attach inside targetMesh's parent transform so it moves identically with mesh
    decalMesh.applyMatrix4(targetMesh.matrixWorld);
    decalMesh.applyMatrix4(worldToLocal);
    // Small anti-clip offset along outward normal
    decalMesh.position.addScaledVector(
      new THREE.Vector3(0, 0, input.side === 'back' ? -0.001 : 0.001),
      1
    );
    void hitLocal;
    decalContainer.add(decalMesh);
  }

  wrapperGroup.add(decalContainer);
  wrapperGroup.rotation.copy(savedRot);
  wrapperGroup.position.copy(savedPos);
  wrapperGroup.updateMatrixWorld(true);

  return () => {
    wrapperGroup.remove(decalContainer);
    decalContainer.traverse((obj) => {
      const m = obj as THREE.Mesh;
      if (m.geometry) m.geometry.dispose();
      if (m.material) {
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        mats.forEach((mat) => {
          const std = mat as THREE.MeshStandardMaterial;
          std.map?.dispose();
          mat.dispose();
        });
      }
    });
  };
}
