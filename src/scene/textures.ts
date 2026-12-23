import * as THREE from 'three';

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(
  texture: THREE.CanvasTexture,
  isColor: boolean,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
): THREE.CanvasTexture {
  if (isColor) {
    texture.colorSpace = THREE.SRGBColorSpace;
  }
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(repeatX, repeatY);
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export interface RoomTextures {
  oakColor: THREE.CanvasTexture;
  oakBump: THREE.CanvasTexture;
  oakRoughness: THREE.CanvasTexture;
  rugColor: THREE.CanvasTexture;
  rugBump: THREE.CanvasTexture;
  plasterColor: THREE.CanvasTexture;
  plasterBump: THREE.CanvasTexture;
  plasterRoughness: THREE.CanvasTexture;
  sideWallColor: THREE.CanvasTexture;
  walnutColor: THREE.CanvasTexture;
  walnutBump: THREE.CanvasTexture;
  velvetColor: THREE.CanvasTexture;
  velvetBump: THREE.CanvasTexture;
  kraftColor: THREE.CanvasTexture;
  linenColor: THREE.CanvasTexture;
  decemberText: THREE.CanvasTexture;
  winterFoliage: THREE.CanvasTexture;
  radialGlow: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  spotWash: THREE.CanvasTexture;
  pineBranch: THREE.CanvasTexture;
  dispose: () => void;
}

export function createOakFloorTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const rand = seededRandom(4102);
  const plankRows = 8;
  const plankH = size / plankRows;

  ctx.fillStyle = '#AE8C67';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(118, 118, 118)'; // ~0.46 midpoint between 0.32 and 0.58
  rCtx.fillRect(0, 0, size, size);

  for (let row = 0; row < plankRows; row++) {
    const y = row * plankH;
    const offset = (row % 3) * (size * 0.34) + rand() * 80;
    const plankCount = 2;
    const plankW = size / plankCount;

    for (let col = -1; col <= plankCount; col++) {
      const x = col * plankW + (offset % plankW);
      const toneShift = (rand() - 0.5) * 24;
      const r = Math.min(255, Math.max(0, 174 + toneShift));
      const g = Math.min(255, Math.max(0, 141 + toneShift * 0.85));
      const b = Math.min(255, Math.max(0, 104 + toneShift * 0.65));

      ctx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
      ctx.fillRect(x, y, plankW, plankH);

      const bumpBase = 122 + ((rand() - 0.5) * 24) | 0;
      bCtx.fillStyle = `rgb(${bumpBase}, ${bumpBase}, ${bumpBase})`;
      bCtx.fillRect(x, y, plankW, plankH);

      // Plank-level satin roughness variation (0.36..0.52 -> 92..133)
      const plankRough = (96 + rand() * 34) | 0;
      rCtx.fillStyle = `rgb(${plankRough}, ${plankRough}, ${plankRough})`;
      rCtx.fillRect(x, y, plankW, plankH);

      // Longitudinal oak grain lines + matching roughness streaks (0.32..0.58 -> 82..148)
      for (let gLine = 0; gLine < 36; gLine++) {
        const gy = y + rand() * plankH;
        const alpha = 0.06 + rand() * 0.1;
        const isDarkVein = rand() > 0.35;
        ctx.strokeStyle = isDarkVein ? `rgba(88, 60, 34, ${alpha})` : `rgba(214, 188, 154, ${alpha * 0.8})`;
        ctx.lineWidth = 0.9 + rand() * 1.8;
        ctx.beginPath();
        ctx.moveTo(x, gy);
        ctx.bezierCurveTo(
          x + plankW * 0.33,
          gy + (rand() - 0.5) * 6,
          x + plankW * 0.66,
          gy + (rand() - 0.5) * 6,
          x + plankW,
          gy + (rand() - 0.5) * 3,
        );
        ctx.stroke();

        bCtx.strokeStyle = `rgba(92, 92, 92, ${alpha * 1.2})`;
        bCtx.lineWidth = 1;
        bCtx.beginPath();
        bCtx.moveTo(x, gy);
        bCtx.lineTo(x + plankW, gy);
        bCtx.stroke();

        const rVal = isDarkVein ? (134 + rand() * 14) | 0 : (82 + rand() * 16) | 0;
        rCtx.strokeStyle = `rgba(${rVal}, ${rVal}, ${rVal}, ${0.42 + rand() * 0.25})`;
        rCtx.lineWidth = 1.0 + rand() * 2.0;
        rCtx.beginPath();
        rCtx.moveTo(x, gy);
        rCtx.lineTo(x + plankW, gy + (rand() - 0.5) * 2);
        rCtx.stroke();
      }

      // Plank seams (slightly rougher matte groove)
      ctx.fillStyle = 'rgba(72, 48, 28, 0.45)';
      ctx.fillRect(x, y, 2, plankH);
      bCtx.fillStyle = 'rgb(40, 40, 40)';
      bCtx.fillRect(x, y, 2, plankH);
      rCtx.fillStyle = 'rgb(185, 185, 185)';
      rCtx.fillRect(x, y, 2, plankH);
    }

    ctx.fillStyle = 'rgba(72, 48, 28, 0.42)';
    ctx.fillRect(0, y, size, 2);
    bCtx.fillStyle = 'rgb(38, 38, 38)';
    bCtx.fillRect(0, y, size, 2);
    rCtx.fillStyle = 'rgb(185, 185, 185)';
    rCtx.fillRect(0, y, size, 2);
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(colorCanvas), true, maxAnisotropy, 3.2, 3.2),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), false, maxAnisotropy, 3.2, 3.2),
    roughness: configureTexture(new THREE.CanvasTexture(roughCanvas), false, maxAnisotropy, 3.2, 3.2),
  };
}

export function createWovenRugTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(8831);
  ctx.fillStyle = '#C4B7A4';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#7E7E7E';
  bCtx.fillRect(0, 0, size, size);

  // Fine woven bouclé / herringbone threads
  const cell = 4;
  for (let y = 0; y < size; y += cell) {
    for (let x = 0; x < size; x += cell) {
      const isWarp = ((x / cell + y / cell) & 1) === 0;
      const noise = (rand() - 0.5) * 18;
      const base = isWarp ? 202 : 184;
      const r = Math.min(255, Math.max(0, base + noise));
      const g = Math.min(255, Math.max(0, base - 11 + noise));
      const b = Math.min(255, Math.max(0, base - 25 + noise));

      ctx.fillStyle = `rgb(${r | 0}, ${g | 0}, ${b | 0})`;
      ctx.fillRect(x, y, cell - 0.5, cell - 0.5);

      const bumpVal = isWarp ? 176 + ((rand() - 0.5) * 34) : 92 + ((rand() - 0.5) * 28);
      bCtx.fillStyle = `rgb(${bumpVal | 0}, ${bumpVal | 0}, ${bumpVal | 0})`;
      bCtx.fillRect(x, y, cell - 0.5, cell - 0.5);
    }
  }

  // Subtle woven linen border frame around perimeter
  const borderInset = 34;
  const borderThickness = 22;
  ctx.strokeStyle = 'rgba(138, 122, 102, 0.34)';
  ctx.lineWidth = borderThickness;
  ctx.strokeRect(borderInset, borderInset, size - borderInset * 2, size - borderInset * 2);

  ctx.strokeStyle = 'rgba(235, 228, 218, 0.28)';
  ctx.lineWidth = 3;
  ctx.strokeRect(borderInset + 15, borderInset + 15, size - (borderInset + 15) * 2, size - (borderInset + 15) * 2);

  bCtx.strokeStyle = 'rgb(165, 165, 165)';
  bCtx.lineWidth = borderThickness;
  bCtx.strokeRect(borderInset, borderInset, size - borderInset * 2, size - borderInset * 2);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = Math.max(1, maxAnisotropy);
  colorTex.needsUpdate = true;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = Math.max(1, maxAnisotropy);
  bumpTex.needsUpdate = true;

  return { color: colorTex, bump: bumpTex };
}

export function createConcretePlasterTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
  roughness: THREE.CanvasTexture;
} {
  const size = 1024;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const rand = seededRandom(1729);
  ctx.fillStyle = '#B7AA98';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = 'rgb(225, 225, 225)'; // ~0.88 mineral plaster base
  rCtx.fillRect(0, 0, size, size);

  // Soft trowel clouds
  for (let i = 0; i < 420; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const radius = 28 + rand() * 110;
    const light = rand() > 0.5;
    const grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius);
    grad.addColorStop(0, light ? 'rgba(202, 190, 174, 0.11)' : 'rgba(136, 122, 106, 0.11)');
    grad.addColorStop(1, 'rgba(183, 170, 152, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = bCtx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.7);
    bGrad.addColorStop(0, light ? 'rgba(156, 156, 156, 0.13)' : 'rgba(98, 98, 98, 0.13)');
    bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bCtx.fillStyle = bGrad;
    bCtx.beginPath();
    bCtx.arc(cx, cy, radius * 0.7, 0, Math.PI * 2);
    bCtx.fill();

    const rTone = light ? 210 : 242;
    const rGrad = rCtx.createRadialGradient(cx, cy, 2, cx, cy, radius * 0.8);
    rGrad.addColorStop(0, `rgba(${rTone}, ${rTone}, ${rTone}, 0.25)`);
    rGrad.addColorStop(1, 'rgba(225, 225, 225, 0)');
    rCtx.fillStyle = rGrad;
    rCtx.beginPath();
    rCtx.arc(cx, cy, radius * 0.8, 0, Math.PI * 2);
    rCtx.fill();
  }

  // Fine mineral micro-grain across plaster surface
  for (let m = 0; m < 14000; m++) {
    const mx = rand() * size;
    const my = rand() * size;
    const light = rand() > 0.48;
    ctx.fillStyle = light ? 'rgba(222, 212, 198, 0.07)' : 'rgba(92, 80, 68, 0.07)';
    ctx.fillRect(mx, my, 1.5, 1.5);

    bCtx.fillStyle = light ? 'rgba(182, 182, 182, 0.18)' : 'rgba(78, 78, 78, 0.18)';
    bCtx.fillRect(mx, my, 1.5, 1.5);

    const rg = light ? 202 : 244;
    rCtx.fillStyle = `rgba(${rg}, ${rg}, ${rg}, 0.28)`;
    rCtx.fillRect(mx, my, 2, 2);
  }

  // Subtle baked architectural Ambient Occlusion: ceiling edge, floor/credenza edge & vertical corners
  const topAo = ctx.createLinearGradient(0, 0, 0, size * 0.16);
  topAo.addColorStop(0, 'rgba(42, 34, 24, 0.22)');
  topAo.addColorStop(1, 'rgba(42, 34, 24, 0)');
  ctx.fillStyle = topAo;
  ctx.fillRect(0, 0, size, size * 0.16);

  const bottomAo = ctx.createLinearGradient(0, size * 0.78, 0, size);
  bottomAo.addColorStop(0, 'rgba(42, 34, 24, 0)');
  bottomAo.addColorStop(1, 'rgba(42, 34, 24, 0.26)');
  ctx.fillStyle = bottomAo;
  ctx.fillRect(0, size * 0.78, size, size * 0.22);

  const leftAo = ctx.createLinearGradient(0, 0, size * 0.1, 0);
  leftAo.addColorStop(0, 'rgba(38, 30, 22, 0.20)');
  leftAo.addColorStop(1, 'rgba(38, 30, 22, 0)');
  ctx.fillStyle = leftAo;
  ctx.fillRect(0, 0, size * 0.1, size);

  const rightAo = ctx.createLinearGradient(size * 0.9, 0, size, 0);
  rightAo.addColorStop(0, 'rgba(38, 30, 22, 0)');
  rightAo.addColorStop(1, 'rgba(38, 30, 22, 0.20)');
  ctx.fillStyle = rightAo;
  ctx.fillRect(size * 0.9, 0, size * 0.1, size);

  const colorTex = new THREE.CanvasTexture(colorCanvas);
  colorTex.colorSpace = THREE.SRGBColorSpace;
  colorTex.anisotropy = Math.max(1, maxAnisotropy);
  colorTex.needsUpdate = true;

  const bumpTex = new THREE.CanvasTexture(bumpCanvas);
  bumpTex.anisotropy = Math.max(1, maxAnisotropy);
  bumpTex.needsUpdate = true;

  const roughTex = new THREE.CanvasTexture(roughCanvas);
  roughTex.anisotropy = Math.max(1, maxAnisotropy);
  roughTex.needsUpdate = true;

  return { color: colorTex, bump: bumpTex, roughness: roughTex };
}

export function createSideWallPlasterTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(3901);

  ctx.fillStyle = '#ACA08E';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4500; i++) {
    const mx = rand() * size;
    const my = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(218, 208, 194, 0.06)' : 'rgba(92, 82, 70, 0.06)';
    ctx.fillRect(mx, my, 1.5, 1.5);
  }

  // Top ceiling & bottom floor AO gradients
  const topAo = ctx.createLinearGradient(0, 0, 0, size * 0.18);
  topAo.addColorStop(0, 'rgba(38, 30, 22, 0.22)');
  topAo.addColorStop(1, 'rgba(38, 30, 22, 0)');
  ctx.fillStyle = topAo;
  ctx.fillRect(0, 0, size, size * 0.18);

  const botAo = ctx.createLinearGradient(0, size * 0.8, 0, size);
  botAo.addColorStop(0, 'rgba(38, 30, 22, 0)');
  botAo.addColorStop(1, 'rgba(38, 30, 22, 0.25)');
  ctx.fillStyle = botAo;
  ctx.fillRect(0, size * 0.8, size, size * 0.2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.needsUpdate = true;
  return tex;
}

export function createWalnutTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(5509);
  ctx.fillStyle = '#3B2518';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 200; i++) {
    const x = rand() * size;
    const width = 1 + rand() * 3.5;
    const dark = rand() > 0.38;
    ctx.fillStyle = dark ? 'rgba(24, 13, 7, 0.28)' : 'rgba(84, 52, 33, 0.2)';
    ctx.fillRect(x, 0, width, size);

    bCtx.fillStyle = dark ? 'rgba(92, 92, 92, 0.24)' : 'rgba(154, 154, 154, 0.18)';
    bCtx.fillRect(x, 0, width, size);
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(colorCanvas), true, maxAnisotropy, 1, 1),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), false, maxAnisotropy, 1, 1),
  };
}

export function createKraftPaperTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(994);

  ctx.fillStyle = '#AD8D67';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 1400; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(130, 100, 70, 0.18)' : 'rgba(196, 168, 132, 0.15)';
    ctx.fillRect(x, y, 2 + rand() * 4, 1);
  }
  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAnisotropy, 1, 1);
}

export function createLinenTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(321);

  ctx.fillStyle = '#C9BDA9';
  ctx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 3) {
    ctx.fillStyle = `rgba(148, 134, 116, ${0.1 + rand() * 0.08})`;
    ctx.fillRect(0, y, size, 1);
  }
  for (let x = 0; x < size; x += 3) {
    ctx.fillStyle = `rgba(232, 224, 212, ${0.1 + rand() * 0.08})`;
    ctx.fillRect(x, 0, 1, size);
  }
  return configureTexture(new THREE.CanvasTexture(canvas), true, maxAnisotropy, 2, 2);
}

export function createDecemberTypographyTexture(
  maxAnisotropy: number,
  onReady?: () => void,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.generateMipmaps = true;

  const drawText = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#F7F1E6';
    ctx.font = '500 186px "Cormorant Garamond", Georgia, serif';

    ctx.translate(canvas.width / 2, canvas.height / 2);
    ctx.scale(0.92, 1.08);
    ctx.fillText('DECEMBER 2026', 0, 0);
    ctx.restore();
    texture.needsUpdate = true;
  };

  drawText();

  if (typeof document !== 'undefined' && 'fonts' in document) {
    document.fonts
      .load('500 186px "Cormorant Garamond"')
      .then(() => {
        drawText();
        onReady?.();
      })
      .catch(() => {
        // Fallback Georgia serif already drawn
      });
  }

  return texture;
}

export function createWinterFoliageTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(2026);

  ctx.clearRect(0, 0, 1024, 1024);

  // Winter birch & pine silhouettes outside the window
  for (let i = 0; i < 14; i++) {
    const x = 40 + i * 76 + (rand() - 0.5) * 28;
    const width = 8 + rand() * 14;
    const alpha = 0.34 + rand() * 0.35;
    ctx.strokeStyle = `rgba(148, 165, 184, ${alpha})`;
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.moveTo(x, 1024);
    ctx.quadraticCurveTo(x + (rand() - 0.5) * 40, 520, x + (rand() - 0.5) * 65, 60);
    ctx.stroke();

    ctx.lineWidth = 1.8;
    for (let b = 0; b < 9; b++) {
      const by = 140 + b * 82 + rand() * 38;
      const dir = rand() > 0.5 ? 1 : -1;
      ctx.beginPath();
      ctx.moveTo(x, by);
      ctx.quadraticCurveTo(x + dir * (38 + rand() * 42), by - 34, x + dir * (72 + rand() * 64), by - 84);
      ctx.stroke();
    }
  }

  for (let s = 0; s < 100; s++) {
    const sx = rand() * 1024;
    const sy = rand() * 1024;
    const sr = 1.5 + rand() * 3.2;
    ctx.fillStyle = `rgba(242, 248, 255, ${0.4 + rand() * 0.45})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createOliveVelvetTextures(maxAnisotropy: number): {
  color: THREE.CanvasTexture;
  bump: THREE.CanvasTexture;
} {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const rand = seededRandom(7741);

  // Subtle vertical velvet sheen gradient
  const grad = ctx.createLinearGradient(0, 0, 0, size);
  grad.addColorStop(0, '#3C4A33');
  grad.addColorStop(0.5, '#35422D');
  grad.addColorStop(1, '#2B3624');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 6500; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const light = rand() > 0.45;
    ctx.fillStyle = light ? 'rgba(96, 114, 82, 0.08)' : 'rgba(28, 36, 22, 0.08)';
    ctx.fillRect(x, y, 1.5, 2.5);

    const bv = light ? 156 : 102;
    bCtx.fillStyle = `rgba(${bv}, ${bv}, ${bv}, 0.2)`;
    bCtx.fillRect(x, y, 1.5, 2.5);
  }

  return {
    color: configureTexture(new THREE.CanvasTexture(colorCanvas), true, maxAnisotropy, 2, 2),
    bump: configureTexture(new THREE.CanvasTexture(bumpCanvas), false, maxAnisotropy, 2, 2),
  };
}

export function createRadialGlowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  // Solid black background is mandatory because Three.js alphaMap reads the green/luminance channel
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, '#FFFFFF');
  grad.addColorStop(0.28, '#9A9A9A');
  grad.addColorStop(0.62, '#2A2A2A');
  grad.addColorStop(1, '#000000');

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.needsUpdate = true;
  return texture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const half = size / 2;

  ctx.clearRect(0, 0, size, size);
  const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
  grad.addColorStop(0, 'rgba(14, 10, 7, 1.0)');
  grad.addColorStop(0.45, 'rgba(14, 10, 7, 0.72)');
  grad.addColorStop(0.75, 'rgba(14, 10, 7, 0.24)');
  grad.addColorStop(1, 'rgba(14, 10, 7, 0.0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function createSpotlightWashTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.clearRect(0, 0, w, h);

  // Subtle continuous warm ceiling cove wash along the top edge
  const coveWash = ctx.createLinearGradient(0, 0, 0, h * 0.24);
  coveWash.addColorStop(0, 'rgba(255, 210, 157, 0.24)');
  coveWash.addColorStop(0.45, 'rgba(255, 210, 157, 0.08)');
  coveWash.addColorStop(1, 'rgba(255, 210, 157, 0)');
  ctx.fillStyle = coveWash;
  ctx.fillRect(0, 0, w, h * 0.24);

  // 3 soft architectural wall-washer spotlight scallops along upper concrete wall
  const spotCentersX = [w * 0.22, w * 0.5, w * 0.78];
  for (const sx of spotCentersX) {
    ctx.save();
    ctx.translate(sx, 0);
    ctx.scale(1.0, 2.2);
    const beam = ctx.createRadialGradient(0, 12, 8, 0, 26, w * 0.19);
    beam.addColorStop(0, 'rgba(255, 218, 170, 0.24)');
    beam.addColorStop(0.38, 'rgba(255, 206, 150, 0.12)');
    beam.addColorStop(0.75, 'rgba(255, 196, 136, 0.03)');
    beam.addColorStop(1, 'rgba(255, 196, 136, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.arc(0, 26, w * 0.19, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createPineBranchTexture(maxAnisotropy: number): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  const rand = seededRandom(202612);

  ctx.clearRect(0, 0, size, size);

  const stemBottomY = 498;
  const stemTopY = 74;
  const centerX = size / 2;

  const stemXAt = (y: number) => {
    const t = (stemBottomY - y) / (stemBottomY - stemTopY);
    return centerX + Math.sin(t * Math.PI * 1.4) * 3.0;
  };

  // Dense fine herringbone fir needles (92 pairs = 184 side needles + 36 spine/tip needles = 220 crisp needles)
  const totalSidePairs = 92;
  for (let i = 0; i < totalSidePairs; i++) {
    const t = i / (totalSidePairs - 1);
    const y = stemBottomY - 10 - t * (stemBottomY - stemTopY - 4);
    const sx = stemXAt(y);

    // Classic Nordmann fir twig silhouette: broad full lower-mid, graceful rounded taper at tip
    const envelope = Math.sin(Math.pow(t, 0.72) * Math.PI * 0.88 + 0.16);
    const baseLen = 54 + envelope * 124;

    for (const side of [-1, 1] as const) {
      const len = baseLen * (0.84 + rand() * 0.28);
      const angleFromUp = (0.98 - t * 0.44) + (rand() - 0.5) * 0.22;
      const dx = side * Math.sin(angleFromUp) * len;
      const dy = -Math.cos(angleFromUp) * len;

      const tipX = sx + dx;
      const tipY = y + dy;
      const ctrlX = sx + dx * 0.54;
      const ctrlY = y + dy * 0.42 - 3 * (1 - t);

      const grad = ctx.createLinearGradient(sx, y, tipX, tipY);
      const baseTone = rand() > 0.4 ? '#0D2115' : '#132D1C';
      const midTone = rand() > 0.5 ? '#204729' : '#2A5732';
      const tipTone = rand() > 0.45 ? '#39673C' : '#447246';
      grad.addColorStop(0, baseTone);
      grad.addColorStop(0.55, midTone);
      grad.addColorStop(1, tipTone);

      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.8 + rand() * 0.9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(sx, y);
      ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
      ctx.stroke();
    }
  }

  // Central woody stem (#3A2618)
  ctx.strokeStyle = '#3A2618';
  ctx.lineWidth = 4.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stemXAt(stemBottomY), stemBottomY);
  for (let y = stemBottomY; y >= stemTopY; y -= 16) {
    ctx.lineTo(stemXAt(y), y);
  }
  ctx.stroke();

  // Upward-angled spine needles for bottlebrush (goupillon) fullness
  for (let c = 0; c < 22; c++) {
    const t = c / 21;
    const y = stemBottomY - 22 - t * (stemBottomY - stemTopY - 8);
    const sx = stemXAt(y);
    const lean = (rand() - 0.5) * 0.65;
    const len = 30 + rand() * 28;
    const tipX = sx + Math.sin(lean) * len;
    const tipY = y - Math.cos(lean) * len;

    const grad = ctx.createLinearGradient(sx, y, tipX, tipY);
    grad.addColorStop(0, '#112B1B');
    grad.addColorStop(0.6, '#285330');
    grad.addColorStop(1, '#457347');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.7 + rand() * 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(sx, y);
    ctx.lineTo(tipX, tipY);
    ctx.stroke();
  }

  // Rounded terminal fan of fine needles at branch tip
  const tipRootX = stemXAt(stemTopY);
  const fanCount = 19;
  for (let f = 0; f < fanCount; f++) {
    const ft = f / (fanCount - 1);
    const fanAngle = -1.1 + ft * 2.2 + (rand() - 0.5) * 0.08;
    const len = (44 + Math.cos(fanAngle * 0.8) * 24) * (0.86 + rand() * 0.24);
    const tipX = tipRootX + Math.sin(fanAngle) * len;
    const tipY = stemTopY - Math.cos(fanAngle) * len;

    const grad = ctx.createLinearGradient(tipRootX, stemTopY, tipX, tipY);
    grad.addColorStop(0, '#163522');
    grad.addColorStop(0.55, '#2C5A34');
    grad.addColorStop(1, '#457347');

    ctx.strokeStyle = grad;
    ctx.lineWidth = 1.8 + rand() * 0.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tipRootX, stemTopY + 3);
    ctx.quadraticCurveTo(
      tipRootX + Math.sin(fanAngle) * len * 0.5,
      stemTopY - Math.cos(fanAngle) * len * 0.45,
      tipX,
      tipY,
    );
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.anisotropy = Math.max(1, maxAnisotropy);
  texture.needsUpdate = true;
  return texture;
}

export function createRoomTextures(
  maxAnisotropy: number,
  onFontTextureReady?: () => void,
): RoomTextures {
  const oak = createOakFloorTextures(maxAnisotropy);
  const rug = createWovenRugTextures(maxAnisotropy);
  const plaster = createConcretePlasterTextures(maxAnisotropy);
  const sideWallColor = createSideWallPlasterTexture(maxAnisotropy);
  const walnut = createWalnutTextures(maxAnisotropy);
  const velvet = createOliveVelvetTextures(maxAnisotropy);
  const kraftColor = createKraftPaperTexture(maxAnisotropy);
  const linenColor = createLinenTexture(maxAnisotropy);
  const decemberText = createDecemberTypographyTexture(maxAnisotropy, onFontTextureReady);
  const winterFoliage = createWinterFoliageTexture(maxAnisotropy);
  const radialGlow = createRadialGlowTexture();
  const contactShadow = createContactShadowTexture();
  const spotWash = createSpotlightWashTexture(maxAnisotropy);
  const pineBranch = createPineBranchTexture(maxAnisotropy);

  return {
    oakColor: oak.color,
    oakBump: oak.bump,
    oakRoughness: oak.roughness,
    rugColor: rug.color,
    rugBump: rug.bump,
    plasterColor: plaster.color,
    plasterBump: plaster.bump,
    plasterRoughness: plaster.roughness,
    sideWallColor,
    walnutColor: walnut.color,
    walnutBump: walnut.bump,
    velvetColor: velvet.color,
    velvetBump: velvet.bump,
    kraftColor,
    linenColor,
    decemberText,
    winterFoliage,
    radialGlow,
    contactShadow,
    spotWash,
    pineBranch,
    dispose: () => {
      oak.color.dispose();
      oak.bump.dispose();
      oak.roughness.dispose();
      rug.color.dispose();
      rug.bump.dispose();
      plaster.color.dispose();
      plaster.bump.dispose();
      plaster.roughness.dispose();
      sideWallColor.dispose();
      walnut.color.dispose();
      walnut.bump.dispose();
      velvet.color.dispose();
      velvet.bump.dispose();
      kraftColor.dispose();
      linenColor.dispose();
      decemberText.dispose();
      winterFoliage.dispose();
      radialGlow.dispose();
      contactShadow.dispose();
      spotWash.dispose();
      pineBranch.dispose();
    },
  };
}
