import * as THREE from 'three';
import { clamp, lerp } from '@/lib/math';

export interface CameraKey {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

export const KEYS: CameraKey[] = [
  { pos: [0.0, 2.2, 4.2], target: [0, 0.6, 0], fov: 35 }, // 1 Artwork
  { pos: [0.0, 3.4, 3.2], target: [0, 0.0, 0], fov: 38 }, // 2 Print
  { pos: [-1.8, 2.2, 2.6], target: [0, 0.0, 0], fov: 38 }, // 3 Powder
  { pos: [2.2, 1.6, 3.0], target: [0, 0.2, 0], fov: 36 }, // 4 Cure
  { pos: [0.0, 2.0, 4.6], target: [0, 0.5, 0], fov: 34 }, // 5a Press
  { pos: [1.2, 1.8, 3.2], target: [0, 0.3, 0], fov: 34 }, // 5b Peel
  { pos: [0.0, 1.6, 5.2], target: [0, 0.6, 0], fov: 32 }, // 5c Hero pull-back
];

const STOPS = [0.04, 0.24, 0.44, 0.62, 0.80, 0.89, 0.96];

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

const _lookAt = new THREE.Vector3();

export function applyCameraRig(
  camera: THREE.PerspectiveCamera,
  p: number,
  timeSec: number,
  parallaxX: number,
  parallaxY: number
) {
  const clampedP = clamp(p, STOPS[0], STOPS[STOPS.length - 1]);
  let idx = 0;
  for (let i = 0; i < STOPS.length - 1; i++) {
    if (clampedP >= STOPS[i]) idx = i;
  }

  const nextIdx = Math.min(KEYS.length - 1, idx + 1);
  const t = idx === nextIdx ? 0 : clamp((clampedP - STOPS[idx]) / Math.max(0.001, STOPS[nextIdx] - STOPS[idx]));
  const e = easeInOutCubic(t);

  const a = KEYS[idx];
  const b = KEYS[nextIdx];

  // Subtle hand-held float + desktop pointer parallax (±0.15)
  const driftX = Math.sin(timeSec * 0.85) * 0.02 + parallaxX * 0.15;
  const driftY = Math.cos(timeSec * 0.65) * 0.015 + parallaxY * 0.15;

  camera.position.set(
    lerp(a.pos[0], b.pos[0], e) + driftX,
    lerp(a.pos[1], b.pos[1], e) + driftY,
    lerp(a.pos[2], b.pos[2], e)
  );

  _lookAt.set(
    lerp(a.target[0], b.target[0], e),
    lerp(a.target[1], b.target[1], e),
    lerp(a.target[2], b.target[2], e)
  );
  camera.lookAt(_lookAt);

  const nextFov = lerp(a.fov, b.fov, e);
  if (Math.abs(camera.fov - nextFov) > 0.05) {
    camera.fov = nextFov;
    camera.updateProjectionMatrix();
  }
}
