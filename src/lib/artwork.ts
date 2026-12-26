export const MAX_ARTWORK_BYTES = 20 * 1024 * 1024;
export const ARTWORK_ACCEPT = '.png,.jpg,.jpeg,.webp,.svg,.pdf';

export function validateArtworkFile(file: { name: string; size: number; type: string }): string | null {
  if (!file.size) return 'The artwork file is empty.';
  if (file.size > MAX_ARTWORK_BYTES) return 'Artwork must be 20 MB or smaller.';
  const ext = file.name.split('.').pop()?.toLowerCase();
  const types: Record<string, string[]> = {
    png: ['image/png'], jpg: ['image/jpeg', 'image/jpg'], jpeg: ['image/jpeg', 'image/jpg'],
    webp: ['image/webp'], svg: ['image/svg+xml'], pdf: ['application/pdf'],
  };
  if (!ext || !types[ext] || (file.type && !types[ext].includes(file.type.toLowerCase()))) {
    return 'Choose a PNG, JPG, WebP, SVG or PDF file.';
  }
  return null;
}

export function validateArtworkBytes(name: string, bytes: Uint8Array): boolean {
  const ext = name.split('.').pop()?.toLowerCase();
  const starts = (...values: number[]) => values.every((v, i) => bytes[i] === v);
  if (ext === 'png') return starts(137,80,78,71,13,10,26,10);
  if (ext === 'jpg' || ext === 'jpeg') return starts(255,216,255);
  if (ext === 'webp') return starts(82,73,70,70) && String.fromCharCode(...bytes.slice(8,12)) === 'WEBP';
  if (ext === 'pdf') return starts(37,80,68,70,45);
  if (ext === 'svg') {
    const svg = new TextDecoder().decode(bytes);
    return /<svg[\s>]/i.test(svg) && !/<script|<foreignObject|\bon\w+\s*=|javascript:|<!ENTITY|<!DOCTYPE/i.test(svg);
  }
  return false;
}

export interface PixelCrop { x: number; y: number; width: number; height: number }

/** Erase the connected colour region touched by the customer. */
export function eraseConnectedRegion(pixels: Uint8ClampedArray, width: number, height: number, x: number, y: number, tolerance: number) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= width || y >= height || pixels.length !== width * height * 4) return;
  const seed = y * width + x, start = seed * 4;
  if (!pixels[start + 3]) return;
  const target = [pixels[start], pixels[start + 1], pixels[start + 2]];
  const seen = new Uint8Array(width * height), queue = new Int32Array(width * height);
  let head = 0, tail = 0;
  const visit = (p: number) => {
    if (p < 0 || p >= seen.length || seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    if (pixels[i + 3] && target.every((v, k) => Math.abs(v - pixels[i + k]) <= tolerance)) queue[tail++] = p;
  };
  visit(seed);
  while (head < tail) {
    const p = queue[head++]; pixels[p * 4 + 3] = 0;
    if (p % width) visit(p - 1);
    if (p % width < width - 1) visit(p + 1);
    visit(p - width); visit(p + width);
  }
}

export function cropPixels(width: number, height: number, inset: number): PixelCrop {
  const fraction = Math.max(0, Math.min(0.45, inset));
  const x = Math.floor(width * fraction);
  const y = Math.floor(height * fraction);
  return { x, y, width: Math.max(1, width - 2 * x), height: Math.max(1, height - 2 * y) };
}

/** Remove only pixels connected to the image edge and similar to its corner colour. */
export function removeEdgeBackground(pixels: Uint8ClampedArray, width: number, height: number, tolerance: number) {
  if (!width || !height || pixels.length !== width * height * 4) return;
  const reference = [pixels[0], pixels[1], pixels[2]];
  const seen = new Uint8Array(width * height);
  const queue = new Int32Array(width * height);
  let head = 0, tail = 0;
  const visit = (p: number) => {
    if (p < 0 || p >= seen.length || seen[p]) return;
    seen[p] = 1;
    const i = p * 4;
    const distance = Math.max(...reference.map((c, k) => Math.abs(pixels[i + k] - c)));
    if (pixels[i + 3] === 0 || distance <= Math.max(0, Math.min(255, tolerance))) queue[tail++] = p;
  };
  for (let x = 0; x < width; x++) { visit(x); visit((height - 1) * width + x); }
  for (let y = 0; y < height; y++) { visit(y * width); visit(y * width + width - 1); }
  while (head < tail) {
    const p = queue[head++], x = p % width;
    pixels[p * 4 + 3] = 0;
    if (x > 0) visit(p - 1);
    if (x < width - 1) visit(p + 1);
    visit(p - width); visit(p + width);
  }
}
