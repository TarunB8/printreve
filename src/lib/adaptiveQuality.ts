export type QualityTier = 'high' | 'medium' | 'low';

export interface QualityProfile {
  tier: QualityTier;
  dprCap: number;
  particleCount: number;
  maxWebGLContexts: number;
  enableAutoRotate: boolean;
  enableCinematicExtras: boolean;
}

const STORAGE_KEY = 'printreve-quality';

const PROFILES: Record<QualityTier, QualityProfile> = {
  high: {
    tier: 'high',
    dprCap: 1.5,
    particleCount: 600,
    maxWebGLContexts: 2,
    enableAutoRotate: true,
    enableCinematicExtras: true,
  },
  medium: {
    tier: 'medium',
    dprCap: 1.25,
    particleCount: 250,
    maxWebGLContexts: 2,
    enableAutoRotate: true,
    enableCinematicExtras: true,
  },
  low: {
    tier: 'low',
    dprCap: 1.0,
    particleCount: 120,
    maxWebGLContexts: 1,
    enableAutoRotate: false,
    enableCinematicExtras: false,
  },
};

const listeners = new Set<(profile: QualityProfile) => void>();
let currentTier: QualityTier | null = null;
let manualOverride = false;

function detectInitialTier(): QualityTier {
  if (typeof window === 'undefined') return 'high';

  const param = new URLSearchParams(window.location.search).get('quality');
  if (param === 'high' || param === 'medium' || param === 'low') {
    manualOverride = true;
    try {
      sessionStorage.setItem(STORAGE_KEY, param);
    } catch {}
    return param;
  }

  try {
    const saved = sessionStorage.getItem(STORAGE_KEY);
    if (saved === 'high' || saved === 'medium' || saved === 'low') {
      return saved;
    }
  } catch {}

  const cores = navigator.hardwareConcurrency || 4;
  const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory || 8;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;

  if (cores <= 2 || mem <= 2) return 'low';
  if (coarse || cores <= 4 || mem <= 4) return 'medium';
  return 'high';
}

export function getQualityTier(): QualityTier {
  if (currentTier === null) {
    currentTier = detectInitialTier();
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-quality', currentTier);
    }
  }
  return currentTier;
}

export function getQualityProfile(): QualityProfile {
  return PROFILES[getQualityTier()];
}

export function setQualityTier(tier: QualityTier) {
  if (currentTier === tier) return;
  currentTier = tier;
  if (typeof document !== 'undefined') {
    document.documentElement.setAttribute('data-quality', tier);
  }
  try {
    sessionStorage.setItem(STORAGE_KEY, tier);
  } catch {}
  const profile = PROFILES[tier];
  listeners.forEach((cb) => cb(profile));
}

export function subscribeQuality(cb: (profile: QualityProfile) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

let slowWindowStart = 0;
let slowFrameCount = 0;
let slowTotalDt = 0;

/**
 * Passive rolling 2s FPS check; steps down one quality tier if average FPS
 * drops below 40 fps over 2 continuous seconds during active work.
 */
export function recordPerformanceFrame(dtMs: number) {
  if (manualOverride || dtMs <= 0 || dtMs > 500) return;
  const tier = getQualityTier();
  if (tier === 'low') return;

  const now = performance.now();
  if (slowWindowStart === 0) slowWindowStart = now;

  slowFrameCount += 1;
  slowTotalDt += dtMs;

  if (now - slowWindowStart >= 2000) {
    const avgDt = slowTotalDt / Math.max(1, slowFrameCount);
    const fps = 1000 / Math.max(1, avgDt);
    slowWindowStart = now;
    slowFrameCount = 0;
    slowTotalDt = 0;

    if (fps < 40) {
      setQualityTier(tier === 'high' ? 'medium' : 'low');
    }
  }
}
