import * as THREE from 'three';

export type GarmentType = 't-shirts' | 'hoodies' | 'caps';

export interface GarmentModelInstance {
  group: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  updateColor: (colorHex: string) => void;
  updateTexture: (texture: THREE.CanvasTexture | null) => void;
  dispose: () => void;
}

export interface GarmentConfig {
  colorHex: string;
  texture: THREE.CanvasTexture | null;
}
