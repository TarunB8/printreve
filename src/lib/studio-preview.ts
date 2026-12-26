import type { ArtworkItem, TextItem, PrintZone } from '../components/studio/utils/textureGenerator';

export type StudioSide = 'front' | 'back';
export function zoneSide(zone: PrintZone): StudioSide {
  return zone.includes('back') ? 'back' : 'front';
}

export function orderedLayers(artworks: ArtworkItem[], texts: TextItem[]) {
  return [...artworks.map(a => ({ kind: 'art' as const, item: a })), ...texts.map(t => ({ kind: 'text' as const, item: t }))]
    .sort((a, b) => (a.item.layerOrder ?? 0) - (b.item.layerOrder ?? 0));
}

/** Position in a square print area, keeping the layer inside its boundary. */
export function layerTransform(scale: number, x: number, y: number, rotation: number) {
  const size = Math.max(0.05, Math.min(1, Number(scale) || 0.6));
  const limit = (1 - size) / 2;
  const angle = (Number(rotation) || 0) * Math.PI / 180;
  return { size, x: 0.5 + Math.max(-limit, Math.min(limit, (Number(x) || 0) / 2)),
    y: 0.5 + Math.max(-limit, Math.min(limit, (Number(y) || 0) / 2)), angle };
}

const images = new Map<string, Promise<HTMLImageElement>>();
function loadImage(url: string) {
  let result = images.get(url);
  if (!result) {
    result = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => { images.delete(url); reject(new Error('Artwork preview unavailable')); };
      img.src = url;
    });
    images.set(url, result);
  }
  return result;
}

export async function composePrintSide(side: StudioSide, artworks: ArtworkItem[], texts: TextItem[], resolution = 2048) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = resolution;
  const ctx = canvas.getContext('2d')!;
  const failed: string[] = [];
  for (const layer of orderedLayers(artworks, texts)) {
    const item = layer.item;
    if (item.visible === false || zoneSide(item.zone) !== side) continue;
    const t = layerTransform(item.scale, item.posX, item.posY, item.rotation);
    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, resolution, resolution); ctx.clip();
    ctx.translate(t.x * resolution, t.y * resolution); ctx.rotate(t.angle);
    const size = t.size * resolution;
    if (layer.kind === 'art') {
      try {
        const img = await loadImage(layer.item.url);
        const ratio = Math.min(size / img.naturalWidth, size / img.naturalHeight);
        const w = img.naturalWidth * ratio, h = img.naturalHeight * ratio;
        ctx.globalAlpha = Math.max(0, Math.min(1, layer.item.opacity ?? 1));
        ctx.drawImage(img, -w / 2, -h / 2, w, h);
      } catch { failed.push(layer.item.name || 'Artwork'); }
    } else if (layer.item.text.trim()) {
      const tItem = layer.item;
      ctx.fillStyle = tItem.color;
      ctx.textAlign = tItem.align || 'center'; ctx.textBaseline = 'middle';
      const font = `${tItem.isItalic ? 'italic ' : ''}${tItem.isBold === false ? 600 : 700} ${size * 0.18}px ${tItem.fontFamily || 'sans-serif'}`;
      ctx.font = font;
      const width = ctx.measureText(tItem.text).width;
      if (width > size * 0.94) ctx.font = font.replace(`${size * 0.18}px`, `${size * 0.18 * size * 0.94 / width}px`);
      ctx.fillText(tItem.text, tItem.align === 'left' ? -size * 0.47 : tItem.align === 'right' ? size * 0.47 : 0, 0);
    }
    ctx.restore();
  }
  return { canvas, failed };
}
