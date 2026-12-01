import * as THREE from 'three';

function drawCmykGraphic(ctx: CanvasRenderingContext2D, w: number, h: number, mirrored: boolean) {
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  if (mirrored) {
    ctx.translate(w, 0);
    ctx.scale(-1, 1);
  }

  // Transparent film backing tint optional; keep background transparent so film stays clear
  const grad = ctx.createLinearGradient(w * 0.2, h * 0.15, w * 0.8, h * 0.85);
  grad.addColorStop(0, '#35e0ff');
  grad.addColorStop(0.5, '#ff3d9a');
  grad.addColorStop(1, '#ffd23d');

  // Concentric CMYK rings
  ctx.strokeStyle = grad;
  ctx.lineWidth = w * 0.024;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, w * 0.27, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = w * 0.015;
  ctx.globalAlpha = 0.78;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, w * 0.18, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = w * 0.012;
  ctx.globalAlpha = 0.6;
  ctx.beginPath();
  ctx.arc(w * 0.5, h * 0.42, w * 0.1, 0, Math.PI * 2);
  ctx.stroke();

  // Bold lightning bolt
  ctx.globalAlpha = 1;
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(w * 0.56, h * 0.16);
  ctx.lineTo(w * 0.4, h * 0.43);
  ctx.lineTo(w * 0.5, h * 0.43);
  ctx.lineTo(w * 0.43, h * 0.66);
  ctx.lineTo(w * 0.61, h * 0.39);
  ctx.lineTo(w * 0.51, h * 0.39);
  ctx.closePath();
  ctx.fill();

  // PRINTREVE wordmark
  ctx.fillStyle = '#e9edf5';
  ctx.font = `700 ${Math.round(w * 0.082)}px Michroma, "Arial Black", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('PRINTREVE', w * 0.5, h * 0.82);

  ctx.restore();
}

export interface ArtworkTextureBundle {
  cardTexture: THREE.CanvasTexture;
  mirroredPrintTexture: THREE.CanvasTexture;
  updateMirroredProgress: (revealFraction: number) => void;
  dispose: () => void;
}

export function createArtworkTextures(): ArtworkTextureBundle {
  const size = 512;

  // 1. Forward artwork texture (drawn once)
  const cardCanvas = document.createElement('canvas');
  cardCanvas.width = size;
  cardCanvas.height = size;
  const cardCtx = cardCanvas.getContext('2d')!;
  drawCmykGraphic(cardCtx, size, size, false);

  const cardTexture = new THREE.CanvasTexture(cardCanvas);
  cardTexture.colorSpace = THREE.SRGBColorSpace;
  cardTexture.anisotropy = 4;

  // 2. Full mirrored reference canvas (drawn once, clipped dynamically into active print canvas)
  const mirroredFullCanvas = document.createElement('canvas');
  mirroredFullCanvas.width = size;
  mirroredFullCanvas.height = size;
  drawCmykGraphic(mirroredFullCanvas.getContext('2d')!, size, size, true);

  const printCanvas = document.createElement('canvas');
  printCanvas.width = size;
  printCanvas.height = size;
  const printCtx = printCanvas.getContext('2d')!;

  const mirroredPrintTexture = new THREE.CanvasTexture(printCanvas);
  mirroredPrintTexture.colorSpace = THREE.SRGBColorSpace;
  mirroredPrintTexture.anisotropy = 4;

  let lastFraction = -1;

  const updateMirroredProgress = (revealFraction: number) => {
    const f = Math.max(0, Math.min(1, revealFraction));
    if (Math.abs(f - lastFraction) < 0.004 && !(f === 1 && lastFraction !== 1) && !(f === 0 && lastFraction !== 0)) {
      return;
    }
    lastFraction = f;
    printCtx.clearRect(0, 0, size, size);
    if (f > 0.002) {
      const revealW = Math.max(1, Math.round(size * f));
      printCtx.drawImage(mirroredFullCanvas, 0, 0, revealW, size, 0, 0, revealW, size);
    }
    mirroredPrintTexture.needsUpdate = true;
  };

  return {
    cardTexture,
    mirroredPrintTexture,
    updateMirroredProgress,
    dispose: () => {
      cardTexture.dispose();
      mirroredPrintTexture.dispose();
    },
  };
}
