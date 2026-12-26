export type PrintZone =
  // T-Shirt zones
  | 'left_chest'
  | 'right_chest'
  | 'center_chest'
  | 'full_front'
  | 'upper_front'
  | 'lower_front'
  | 'back_center'
  | 'upper_back'
  | 'lower_back'
  | 'left_sleeve'
  | 'right_sleeve'
  // Hoodie zones
  | 'pocket_area'
  // Cap zones
  | 'front_center_panel'
  | 'left_front_panel'
  | 'right_front_panel'
  | 'left_side'
  | 'right_side'
  | 'back_panel'
  // Legacy aliases
  | 'front_chest'
  | 'back'
  | 'front_panel'
  | 'side_panel';

export interface ArtworkItem {
  id: string;
  url: string;
  name?: string;
  zone: PrintZone;
  scale: number; // 0.2 to 3.0
  posX: number; // -1 to 1 normalized offset
  posY: number; // -1 to 1 normalized offset
  rotation: number; // 0 to 360 degrees
  opacity?: number;
  visible?: boolean;
  locked?: boolean;
  layerOrder?: number;
  originalUrl?: string;
  pixelWidth?: number;
  pixelHeight?: number;
  printWidthCm?: number;
}

export interface TextItem {
  id: string;
  text: string;
  zone: PrintZone;
  fontFamily: string;
  color: string;
  fontSize?: number;
  scale: number;
  posX: number;
  posY: number;
  rotation: number;
  align?: 'left' | 'center' | 'right';
  isBold?: boolean;
  isItalic?: boolean;
  visible?: boolean;
  locked?: boolean;
  layerOrder?: number;
}

export interface TextureRenderParams {
  canvas: HTMLCanvasElement;
  garmentType: 't-shirts' | 'hoodies' | 'caps';
  garmentColorHex?: string;
  artworks: ArtworkItem[];
  textItems: TextItem[];
  selectedElementId?: string | null;
  onRenderComplete?: () => void;
}

// Coordinate mapping for 2048x2048 UV texture aligned with realistic 3D models
export function getZoneBaseCoordinates(garmentType: string, zone: PrintZone): { x: number; y: number; maxW: number; maxH: number } {
  const size = 2048;

  // 1. CAP ZONES (cap.glb 6-panel unwrap)
  if (garmentType === 'caps') {
    switch (zone) {
      case 'front_center_panel':
      case 'front_panel':
      default:
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.18), maxW: 480, maxH: 360 };
      case 'left_front_panel':
        return { x: Math.round(size * 0.42), y: Math.round(size * 0.18), maxW: 360, maxH: 320 };
      case 'right_front_panel':
        return { x: Math.round(size * 0.58), y: Math.round(size * 0.18), maxW: 360, maxH: 320 };
      case 'left_side':
      case 'side_panel':
        return { x: Math.round(size * 0.25), y: Math.round(size * 0.35), maxW: 360, maxH: 300 };
      case 'right_side':
        return { x: Math.round(size * 0.75), y: Math.round(size * 0.35), maxW: 360, maxH: 300 };
      case 'back_panel':
        return { x: Math.round(size * 0.90), y: Math.round(size * 0.40), maxW: 340, maxH: 260 };
    }
  }

  // 2. HOODIE ZONES (hoodie.glb normalized CLO3D unwrap)
  if (garmentType === 'hoodies') {
    switch (zone) {
      case 'left_chest':
        return { x: Math.round(size * 0.58), y: Math.round(size * 0.18), maxW: 320, maxH: 320 };
      case 'right_chest':
        return { x: Math.round(size * 0.42), y: Math.round(size * 0.18), maxW: 320, maxH: 320 };
      case 'center_chest':
      case 'front_chest':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.18), maxW: 480, maxH: 420 };
      case 'upper_front':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.12), maxW: 460, maxH: 320 };
      case 'full_front':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.24), maxW: 600, maxH: 600 };
      case 'pocket_area':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.38), maxW: 520, maxH: 360 };
      case 'upper_back':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.60), maxW: 480, maxH: 320 };
      case 'back_center':
      case 'back':
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.70), maxW: 520, maxH: 520 };
      case 'left_sleeve':
        return { x: Math.round(size * 0.65), y: Math.round(size * 0.38), maxW: 280, maxH: 420 };
      case 'right_sleeve':
        return { x: Math.round(size * 0.64), y: Math.round(size * 0.35), maxW: 280, maxH: 420 };
      default:
        return { x: Math.round(size * 0.50), y: Math.round(size * 0.38), maxW: 480, maxH: 420 };
    }
  }

  // 3. T-SHIRT ZONES (tshirt.glb standard 2-panel unwrap)
  switch (zone) {
    case 'left_chest':
      // Wearer's left chest is to the right in front unwrap
      return { x: Math.round(size * 0.315), y: Math.round(size * 0.220), maxW: 280, maxH: 280 };
    case 'right_chest':
      return { x: Math.round(size * 0.205), y: Math.round(size * 0.220), maxW: 280, maxH: 280 };
    case 'center_chest':
    case 'front_chest':
      return { x: Math.round(size * 0.260), y: Math.round(size * 0.253), maxW: 420, maxH: 360 };
    case 'upper_front':
      return { x: Math.round(size * 0.260), y: Math.round(size * 0.180), maxW: 420, maxH: 280 };
    case 'lower_front':
      return { x: Math.round(size * 0.260), y: Math.round(size * 0.380), maxW: 520, maxH: 420 };
    case 'full_front':
      return { x: Math.round(size * 0.243), y: Math.round(size * 0.320), maxW: 560, maxH: 640 };
    case 'upper_back':
      return { x: Math.round(size * 0.752), y: Math.round(size * 0.170), maxW: 460, maxH: 280 };
    case 'back_center':
    case 'back':
      return { x: Math.round(size * 0.752), y: Math.round(size * 0.250), maxW: 520, maxH: 480 };
    case 'lower_back':
      return { x: Math.round(size * 0.752), y: Math.round(size * 0.370), maxW: 520, maxH: 400 };
    case 'left_sleeve':
      return { x: Math.round(size * 0.325), y: Math.round(size * 0.550), maxW: 280, maxH: 360 };
    case 'right_sleeve':
      return { x: Math.round(size * 0.553), y: Math.round(size * 0.550), maxW: 280, maxH: 360 };
    default:
      return { x: Math.round(size * 0.260), y: Math.round(size * 0.253), maxW: 420, maxH: 360 };
  }
}

// Preloaded image cache to avoid flickering on re-render
const imageCache = new Map<string, HTMLImageElement>();

export function renderUVTexture({
  canvas,
  garmentType,
  garmentColorHex,
  artworks,
  textItems,
  selectedElementId,
  onRenderComplete,
}: TextureRenderParams) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const width = canvas.width;
  const height = canvas.height;

  // Filter visible items only
  const visibleArtworks = artworks.filter((a) => a.visible !== false);
  const visibleTexts = textItems.filter((t) => t.visible !== false && t.text.trim().length > 0);

  const hasContent = visibleArtworks.length > 0 || visibleTexts.length > 0;

  if (!hasContent) {
    ctx.clearRect(0, 0, width, height);
    if (onRenderComplete) onRenderComplete();
    return;
  }

  // Fill canvas with base garment color so unpainted areas match the fabric exactly
  if (garmentColorHex) {
    ctx.fillStyle = garmentColorHex;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.clearRect(0, 0, width, height);
  }

  // 1. Draw Text Elements
  visibleTexts.forEach((item) => {
    const base = getZoneBaseCoordinates(garmentType, item.zone);
    const posX = base.x + item.posX * (base.maxW * 0.55);
    const posY = base.y + item.posY * (base.maxH * 0.55);

    ctx.save();
    ctx.translate(posX, posY);
    ctx.rotate((item.rotation * Math.PI) / 180);

    const isSelected = selectedElementId === item.id;
    const fontStyle = item.isItalic ? 'italic ' : '';
    const fontWeight = item.isBold ? 'bold ' : '600 ';
    const fontSize = Math.round((item.fontSize || 72) * (item.scale || 1));
    ctx.font = `${fontStyle}${fontWeight}${fontSize}px ${item.fontFamily || 'sans-serif'}`;
    ctx.fillStyle = item.color || '#FFFFFF';
    ctx.textAlign = item.align || 'center';
    ctx.textBaseline = 'middle';

    // Subtle drop shadow for realism on fabric
    ctx.shadowColor = 'rgba(0, 0, 0, 0.35)';
    ctx.shadowBlur = 5;
    ctx.shadowOffsetX = 1;
    ctx.shadowOffsetY = 2;

    ctx.fillText(item.text, 0, 0);

    // If selected, draw delicate bounding box guide
    if (isSelected) {
      const textMetrics = ctx.measureText(item.text);
      const textWidth = textMetrics.width;
      const textHeight = fontSize * 1.2;
      ctx.shadowColor = 'transparent';
      ctx.strokeStyle = '#D97745';
      ctx.lineWidth = 4;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(-textWidth / 2 - 12, -textHeight / 2 - 6, textWidth + 24, textHeight + 12);
    }

    ctx.restore();
  });

  // 2. Draw Artwork Images
  if (visibleArtworks.length === 0) {
    if (onRenderComplete) onRenderComplete();
    return;
  }

  let pendingImages = visibleArtworks.length;

  visibleArtworks.forEach((art) => {
    const drawImageOnCanvas = (img: HTMLImageElement) => {
      const base = getZoneBaseCoordinates(garmentType, art.zone);
      const posX = base.x + art.posX * (base.maxW * 0.55);
      const posY = base.y + art.posY * (base.maxH * 0.55);

      const baseWidth = (base.maxW || 500) * (art.scale || 1) * 0.72;
      const aspect = img.height / (img.width || 1);
      const w = baseWidth;
      const h = baseWidth * aspect;

      ctx.save();
      ctx.translate(posX, posY);
      ctx.rotate((art.rotation * Math.PI) / 180);
      if (typeof art.opacity === 'number') {
        ctx.globalAlpha = Math.max(0, Math.min(1, art.opacity));
      }

      ctx.drawImage(img, -w / 2, -h / 2, w, h);

      // If selected, draw subtle interactive selection border
      if (selectedElementId === art.id) {
        ctx.strokeStyle = '#D97745';
        ctx.lineWidth = 4;
        ctx.setLineDash([8, 6]);
        ctx.strokeRect(-w / 2 - 8, -h / 2 - 8, w + 16, h + 16);
      }

      ctx.restore();

      pendingImages--;
      if (pendingImages <= 0 && onRenderComplete) {
        onRenderComplete();
      }
    };

    if (imageCache.has(art.url)) {
      drawImageOnCanvas(imageCache.get(art.url)!);
    } else {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        imageCache.set(art.url, img);
        drawImageOnCanvas(img);
      };
      img.onerror = () => {
        pendingImages--;
        if (pendingImages <= 0 && onRenderComplete) {
          onRenderComplete();
        }
      };
      img.src = art.url;
    }
  });
}
