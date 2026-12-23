export const DEFAULT_POSTCARD_WISH = 'Joyeux Noël 2026';
export const MAX_POSTCARD_WISH_LENGTH = 45;

export function sanitizeWishText(raw: string): string {
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  const value = trimmed.length > 0 ? trimmed : DEFAULT_POSTCARD_WISH;
  return value.slice(0, MAX_POSTCARD_WISH_LENGTH);
}

export interface CoverCropRect {
  sx: number;
  sy: number;
  sw: number;
  sh: number;
}

export interface CatPostcardSnapshot {
  canvas: HTMLCanvasElement;
  screenX: number;
  screenY: number;
  scale: number;
  visible: boolean;
  viewportWidth: number;
  viewportHeight: number;
}

export interface CatPostcardPlacement {
  x: number;
  y: number;
  size: number;
  visible: boolean;
}

export function computeCoverCropRect(
  srcW: number,
  srcH: number,
  destW: number,
  destH: number,
): CoverCropRect {
  const safeSrcW = Math.max(1, srcW);
  const safeSrcH = Math.max(1, srcH);
  const srcRatio = safeSrcW / safeSrcH;
  const destRatio = destW / Math.max(1, destH);

  if (srcRatio > destRatio) {
    const sw = safeSrcH * destRatio;
    return {
      sx: (safeSrcW - sw) * 0.5,
      sy: 0,
      sw,
      sh: safeSrcH,
    };
  }

  const sh = safeSrcW / destRatio;
  return {
    sx: 0,
    sy: (safeSrcH - sh) * 0.5,
    sw: safeSrcW,
    sh,
  };
}

export function computeCatPostcardPlacement(params: {
  catScreenX: number;
  catScreenY: number;
  catScale: number;
  catVisible: boolean;
  viewportWidth: number;
  viewportHeight: number;
  srcWidth: number;
  srcHeight: number;
  crop: CoverCropRect;
  margin: number;
  photoW: number;
  photoH: number;
  baseSizePx?: number;
}): CatPostcardPlacement {
  if (!params.catVisible || params.viewportWidth <= 0 || params.viewportHeight <= 0) {
    return { x: 0, y: 0, size: 0, visible: false };
  }

  const safeSrcW = Math.max(1, params.srcWidth);
  const safeSrcH = Math.max(1, params.srcHeight);
  const normX = params.catScreenX / params.viewportWidth;
  const normY = params.catScreenY / params.viewportHeight;
  const srcX = normX * safeSrcW;
  const srcY = normY * safeSrcH;

  const destCenterX = params.margin + ((srcX - params.crop.sx) / Math.max(1, params.crop.sw)) * params.photoW;
  const destCenterY = params.margin + ((srcY - params.crop.sy) / Math.max(1, params.crop.sh)) * params.photoH;

  const visibleFractionW = params.crop.sw / safeSrcW;
  const cssToPhotoScale = params.photoW / Math.max(1, params.viewportWidth * visibleFractionW);
  const drawSize = (params.baseSizePx ?? 96) * params.catScale * cssToPhotoScale;

  return {
    x: destCenterX - drawSize * 0.5,
    y: destCenterY - drawSize * 0.62,
    size: drawSize,
    visible: true,
  };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Impossible de charger la capture 3D.'));
    img.src = src;
  });
}

function drawSpacedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  trackingPx: number,
) {
  const chars = Array.from(text);
  const widths = chars.map((c) => ctx.measureText(c).width);
  const totalWidth =
    widths.reduce((acc, w) => acc + w, 0) + Math.max(0, chars.length - 1) * trackingPx;
  let x = centerX - totalWidth / 2;
  ctx.textAlign = 'left';
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], x, y);
    x += widths[i] + trackingPx;
  }
}

export interface GeneratePostcardOptions {
  sceneDataUrl: string;
  wishText: string;
  catSnapshot?: CatPostcardSnapshot | null;
}

export async function generatePostcardDataUrl({
  sceneDataUrl,
  wishText,
  catSnapshot,
}: GeneratePostcardOptions): Promise<string> {
  const width = 1600;
  const height = 1050;
  const margin = 36;
  const photoW = width - margin * 2; // 1528
  const photoH = 860;

  if (typeof document !== 'undefined' && document.fonts) {
    let fontTimeoutId = 0;
    try {
      await Promise.race([
        Promise.all([
          document.fonts.ready,
          document.fonts.load('400 52px "Great Vibes"'),
          document.fonts.load('500 14px "Plus Jakarta Sans"'),
        ]),
        new Promise<void>((resolve) => {
          fontTimeoutId = window.setTimeout(resolve, 800);
        }),
      ]);
    } catch {
      // Proceed cleanly with available fallback serif/sans fonts
    } finally {
      window.clearTimeout(fontTimeoutId);
    }
  }

  const img = await loadImage(sceneDataUrl);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponible pour la carte postale.');
  }

  // Warm cream art-paper background (#F4EFE6)
  ctx.fillStyle = '#F4EFE6';
  ctx.fillRect(0, 0, width, height);

  const srcWidth = img.naturalWidth || img.width;
  const srcHeight = img.naturalHeight || img.height;
  const crop = computeCoverCropRect(srcWidth, srcHeight, photoW, photoH);

  ctx.save();
  ctx.beginPath();
  ctx.rect(margin, margin, photoW, photoH);
  ctx.clip();

  // Center-cropped WebGL salon + tree render
  ctx.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, margin, margin, photoW, photoH);

  // Composite the live fluffy cat at its exact projected position on the carpet
  if (catSnapshot && catSnapshot.canvas && catSnapshot.canvas.width > 0 && catSnapshot.canvas.height > 0) {
    const catRect = computeCatPostcardPlacement({
      catScreenX: catSnapshot.screenX,
      catScreenY: catSnapshot.screenY,
      catScale: catSnapshot.scale,
      catVisible: catSnapshot.visible,
      viewportWidth: catSnapshot.viewportWidth,
      viewportHeight: catSnapshot.viewportHeight,
      srcWidth,
      srcHeight,
      crop,
      margin,
      photoW,
      photoH,
    });
    if (catRect.visible && catRect.size > 4) {
      ctx.drawImage(catSnapshot.canvas, catRect.x, catRect.y, catRect.size, catRect.size);
    }
  }

  ctx.restore();

  // Thin brushed brass border (#D8B67A) framing the 3D scene
  ctx.strokeStyle = '#D8B67A';
  ctx.lineWidth = 2;
  ctx.strokeRect(margin + 0.5, margin + 0.5, photoW - 1, photoH - 1);

  // Editorial bottom margin (154px)
  const cleanWish = sanitizeWishText(wishText);
  ctx.fillStyle = '#2A211B';
  ctx.font = '400 52px "Great Vibes", "Cormorant Garamond", Georgia, cursive';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(cleanWish, width / 2, margin + photoH + 66, width - 160);

  ctx.fillStyle = '#7A6A58';
  ctx.font = '500 13px "Plus Jakarta Sans", "Cormorant Garamond", sans-serif';
  ctx.textBaseline = 'middle';
  drawSpacedText(ctx, "L'ATELIER DES SOUHAITS • DÉCEMBRE 2026", width / 2, margin + photoH + 118, 4.2);

  return canvas.toDataURL('image/png');
}

export function downloadPostcardDataUrl(
  dataUrl: string,
  filename = 'atelier-des-souhaits-2026.png',
): void {
  const link = document.createElement('a');
  link.href = dataUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
