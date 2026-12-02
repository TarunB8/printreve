import * as THREE from 'three';
import { clamp, lerp } from '@/lib/math';

export interface CameraKey {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
}

// Re-authored closer keyframes keeping camera outside every mesh Box3 with full subject framing
export const KEYS: CameraKey[] = [
  { pos: [0.18, 1.28, 2.25], target: [0, 0.68, 0], fov: 36 }, // 1 Artwork card + studio platen
  { pos: [0.0, 2.15, 2.35], target: [0, 0.05, 0], fov: 38 }, // 2 Print on film + gantry
  { pos: [-1.45, 1.55, 2.15], target: [0, 0.05, 0], fov: 38 }, // 3 Powder shaker + wiper
  { pos: [1.75, 1.35, 2.35], target: [0, 0.22, 0], fov: 37 }, // 4 Cure heater
  { pos: [0.0, 1.45, 3.05], target: [0, 0.35, 0], fov: 36 }, // 5a Heat press
  { pos: [1.05, 1.4, 2.45], target: [0, 0.25, 0], fov: 35 }, // 5b Peel film
  { pos: [0.0, 0.78, 2.65], target: [0, 0.58, 0], fov: 35 }, // 5c Finished printed tee hero
];

const STOPS = [0.0, 0.22, 0.42, 0.62, 0.78, 0.88, 0.96];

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

  const driftX = Math.sin(timeSec * 0.85) * 0.015 + parallaxX * 0.12;
  const driftY = Math.cos(timeSec * 0.65) * 0.01 + parallaxY * 0.1;

  camera.position.set(
    lerp(a.pos[0], b.pos[0], e) + driftX,
    Math.max(0.45, lerp(a.pos[1], b.pos[1], e) + driftY),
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
