export const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where `v` sits between `a` and `b`, clamped to 0–1. */
export const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));

export const smoothstep = (t: number) => t * t * (3 - 2 * t);

export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

export const easeInQuad = (t: number) => t * t;

/**
 * Pure math pin progress computed from cached section bounds (`top`, `height`)
 * and current `scrollY`/`vh` — zero DOM layout reads inside animation frames.
 */
export function pinProgressAt(
  top: number,
  height: number,
  scrollY: number,
  vh: number
): { p: number; relTop: number; relBottom: number } {
  const relTop = top - scrollY;
  const relBottom = relTop + height;
  const span = Math.max(1, height - vh);
  return { p: clamp(-relTop / span), relTop, relBottom };
}

/**
 * Legacy helper kept for one-off queries outside rAF; rAF loops should use
 * `getCachedBounds(el)` + `pinProgressAt(...)`.
 */
export function pinProgress(el: HTMLElement): { p: number; rect: DOMRect; vh: number } {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight;
  const span = Math.max(1, rect.height - vh);
  return { p: clamp(-rect.top / span), rect, vh };
}
