import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import { validateAvatar } from 'open-bot-avatar';
import { type MountedAvatar, mountAvatar } from 'open-bot-avatar/dom';
import { fluffy } from 'open-bot-avatar/materials/fluffy';
import { type LumaMood, computeEyeOffset } from '../scene/atmospherePresets';
import { CAT_AVATAR_DEFINITION } from '../scene/catAnchor';

interface FluffyCatCompanionProps {
  mood: LumaMood;
  isBubbleCollapsed: boolean;
  lookAtTreeToken: number;
  onToggleBubble: () => void;
  canvasExportRef: MutableRefObject<HTMLCanvasElement | null>;
}

function createSeededRng(seedInitial: number): () => number {
  let seed = seedInitial >>> 0;
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

/**
 * Evaluates whether a point lies inside our soft sitting cat silhouette (normalized -1..1 space).
 */
function sampleCatBodyRadius(angle: number): number {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  // Plump rounded sitting body slightly wider toward bottom
  let rx = 0.62;
  let ry = 0.6;
  if (sin > 0.15) {
    rx += 0.08 * sin;
  }
  const baseR = 1 / Math.hypot(cos / rx, (sin - 0.07) / ry);
  return baseR;
}

function buildFluffyFurCoatCanvas(size = 320): HTMLCanvasElement {
  const coat = document.createElement('canvas');
  coat.width = size;
  coat.height = size;
  const ctx = coat.getContext('2d');
  if (!ctx) return coat;

  const cx = size * 0.5;
  const cy = size * 0.55;
  const scale = size * 0.44;
  const rng = createSeededRng(20261225);

  const drawEarTriangle = (dir: -1 | 1, expand: number, fill: string | CanvasGradient) => {
    const tipX = cx + dir * scale * (0.42 + expand * 0.08);
    const tipY = cy - scale * (0.88 + expand * 0.12);
    const outerX = cx + dir * scale * (0.58 + expand * 0.1);
    const outerY = cy - scale * 0.25;
    const innerX = cx + dir * scale * (0.14 - expand * 0.06);
    const innerY = cy - scale * 0.46;

    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.moveTo(innerX, innerY);
    ctx.quadraticCurveTo(cx + dir * scale * 0.26, tipY + scale * 0.14, tipX, tipY);
    ctx.quadraticCurveTo(outerX + dir * scale * 0.04, cy - scale * 0.58, outerX, outerY);
    ctx.closePath();
    ctx.fill();
  };

  // Base core silhouette + ears
  const coreGrad = ctx.createRadialGradient(cx, cy - scale * 0.12, scale * 0.08, cx, cy, scale * 0.85);
  coreGrad.addColorStop(0, '#C5B097');
  coreGrad.addColorStop(0.55, '#DFCEB8');
  coreGrad.addColorStop(0.88, '#E8D8C3');
  coreGrad.addColorStop(1, '#F4ECE0');

  drawEarTriangle(-1, 0, '#D7C3AA');
  drawEarTriangle(1, 0, '#D7C3AA');

  ctx.fillStyle = coreGrad;
  ctx.beginPath();
  for (let i = 0; i <= 72; i++) {
    const a = (i / 72) * Math.PI * 2;
    const r = sampleCatBodyRadius(a) * scale;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  // Soft warm inner ears
  for (const dir of [-1, 1] as const) {
    ctx.fillStyle = 'rgba(210, 168, 152, 0.52)';
    ctx.beginPath();
    ctx.moveTo(cx + dir * scale * 0.22, cy - scale * 0.48);
    ctx.lineTo(cx + dir * scale * 0.41, cy - scale * 0.77);
    ctx.lineTo(cx + dir * scale * 0.51, cy - scale * 0.37);
    ctx.closePath();
    ctx.fill();
  }

  // Layered radial fur strands (center #C5B097 -> mid #E8D8C3 -> luminous edge #F4ECE0)
  const layers = [
    { count: 240, radialMin: 0.22, radialMax: 0.72, lenMin: 8, lenMax: 16, width: 2.8, colors: ['#C5B097', '#D1BEA5', '#DECBB4'] },
    { count: 280, radialMin: 0.62, radialMax: 0.96, lenMin: 10, lenMax: 19, width: 2.2, colors: ['#DECBB4', '#E8D8C3', '#EFE4D4'] },
    { count: 260, radialMin: 0.9, radialMax: 1.07, lenMin: 11, lenMax: 21, width: 1.5, colors: ['#EFE4D4', '#F4ECE0', '#FAF5EC'] },
  ];

  ctx.lineCap = 'round';
  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const a = rng() * Math.PI * 2;
      const radialFactor = layer.radialMin + rng() * (layer.radialMax - layer.radialMin);
      const bodyR = sampleCatBodyRadius(a) * scale * radialFactor;
      const sx = cx + Math.cos(a) * bodyR;
      const sy = cy + Math.sin(a) * bodyR;
      const len = (layer.lenMin + rng() * (layer.lenMax - layer.lenMin)) * (size / 320);
      const jitterAngle = a + (rng() - 0.5) * 0.52;
      const bend = (rng() - 0.5) * len * 0.45;
      const ex = sx + Math.cos(jitterAngle) * len;
      const ey = sy + Math.sin(jitterAngle) * len;
      const mx = (sx + ex) * 0.5 - Math.sin(jitterAngle) * bend;
      const my = (sy + ey) * 0.5 + Math.cos(jitterAngle) * bend;

      ctx.strokeStyle = layer.colors[Math.floor(rng() * layer.colors.length)];
      ctx.lineWidth = (layer.width + (rng() - 0.5) * 0.6) * (size / 320);
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(mx, my, ex, ey);
      ctx.stroke();
    }
  }

  // Extra fluffy tuft wisps along pointed cat ears
  for (const dir of [-1, 1] as const) {
    for (let i = 0; i < 48; i++) {
      const t = rng();
      const baseX = cx + dir * scale * (0.18 + t * 0.36);
      const baseY = cy - scale * (0.44 + (1 - Math.abs(t - 0.58) * 1.9) * 0.44);
      const earAngle = -Math.PI * 0.5 + dir * (0.35 + (t - 0.5) * 0.7) + (rng() - 0.5) * 0.4;
      const len = (7 + rng() * 9) * (size / 320);
      ctx.strokeStyle = i % 3 === 0 ? '#E8D8C3' : '#F4ECE0';
      ctx.lineWidth = (1.3 + rng() * 1.2) * (size / 320);
      ctx.beginPath();
      ctx.moveTo(baseX, baseY);
      ctx.lineTo(baseX + Math.cos(earAngle) * len, baseY + Math.sin(earAngle) * len);
      ctx.stroke();
    }
  }

  // Soft cream chest highlight + subtle eye sockets recessed into the fur
  const chestGrad = ctx.createRadialGradient(cx, cy + scale * 0.25, 2, cx, cy + scale * 0.25, scale * 0.34);
  chestGrad.addColorStop(0, 'rgba(248, 241, 231, 0.55)');
  chestGrad.addColorStop(1, 'rgba(248, 241, 231, 0)');
  ctx.fillStyle = chestGrad;
  ctx.beginPath();
  ctx.arc(cx, cy + scale * 0.25, scale * 0.34, 0, Math.PI * 2);
  ctx.fill();

  for (const dir of [-1, 1] as const) {
    const ex = cx + dir * scale * 0.2;
    const ey = cy - scale * 0.08;
    const socketGrad = ctx.createRadialGradient(ex, ey, scale * 0.02, ex, ey, scale * 0.14);
    socketGrad.addColorStop(0, 'rgba(176, 152, 126, 0.52)');
    socketGrad.addColorStop(1, 'rgba(176, 152, 126, 0)');
    ctx.fillStyle = socketGrad;
    ctx.beginPath();
    ctx.arc(ex, ey, scale * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }

  return coat;
}

export function FluffyCatCompanion({
  mood,
  isBubbleCollapsed,
  lookAtTreeToken,
  onToggleBubble,
  canvasExportRef,
}: FluffyCatCompanionProps) {
  const buttonRef = useRef<HTMLButtonElement | null>(null);
  const obaHostRef = useRef<HTMLDivElement | null>(null);
  const obaInstanceRef = useRef<MountedAvatar | null>(null);
  const nativeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const furCoatRef = useRef<HTMLCanvasElement | null>(null);

  const [useNativeFallback, setUseNativeFallback] = useState<boolean>(false);
  const [clickBounce, setClickBounce] = useState<boolean>(false);
  const [photoFlash, setPhotoFlash] = useState<boolean>(false);

  const moodRef = useRef<LumaMood>(mood);
  moodRef.current = mood;

  const isLookingAtTreeRef = useRef<boolean>(false);
  const treeLookTimerRef = useRef<number>(0);

  useEffect(() => {
    if (lookAtTreeToken === 0) return;
    isLookingAtTreeRef.current = true;
    if (obaInstanceRef.current) {
      obaInstanceRef.current.update({ lookAt: { x: -0.9, y: -0.15 } });
    }
    window.clearTimeout(treeLookTimerRef.current);
    treeLookTimerRef.current = window.setTimeout(() => {
      isLookingAtTreeRef.current = false;
      if (obaInstanceRef.current) {
        obaInstanceRef.current.update({ lookAt: null });
      }
    }, 1150);

    return () => {
      window.clearTimeout(treeLookTimerRef.current);
    };
  }, [lookAtTreeToken]);

  useEffect(() => {
    if (mood === 'photo') {
      setPhotoFlash(true);
      const t = window.setTimeout(() => setPhotoFlash(false), 550);
      return () => window.clearTimeout(t);
    }
  }, [mood]);

  // Attempt open-bot-avatar + fluffy mount on hardware GPU; use high-craft native Canvas 2D fallback on software GL or if WebGL2 fails
  useEffect(() => {
    const host = obaHostRef.current;
    if (!host) return;

    let isSoftwareGl = false;
    try {
      const probe = document.createElement('canvas');
      const gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) {
        isSoftwareGl = true;
      } else {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || '');
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      }
    } catch {
      isSoftwareGl = true;
    }

    if (isSoftwareGl) {
      setUseNativeFallback(true);
      return;
    }

    const validation = validateAvatar(CAT_AVATAR_DEFINITION);
    if (!validation.ok) {
      setUseNativeFallback(true);
      return;
    }

    let cancelled = false;
    let mounted: MountedAvatar | null = null;
    try {
      mounted = mountAvatar(host, {
        definition: validation.value,
        material: fluffy,
        color: '#E8D8C3',
        eyeColor: '#1E1A16',
        depth: 6,
        followPointer: true,
        mood: moodRef.current === 'happy' ? 'happy' : 'neutral',
        label: '',
      });
      obaInstanceRef.current = mounted;
    } catch {
      setUseNativeFallback(true);
      return;
    }

    const checkTimer = window.setTimeout(() => {
      if (cancelled || !host) return;
      const obaCanvas = host.querySelector('canvas');
      if (!obaCanvas || obaCanvas.width < 16 || obaCanvas.height < 16) {
        setUseNativeFallback(true);
        return;
      }
      try {
        const ctx = obaCanvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          setUseNativeFallback(true);
          return;
        }
        const cx = Math.floor(obaCanvas.width * 0.5);
        const cy = Math.floor(obaCanvas.height * 0.5);
        const pixel = ctx.getImageData(cx, cy, 1, 1).data;
        if (pixel[3] < 16) {
          setUseNativeFallback(true);
          return;
        }
        canvasExportRef.current = obaCanvas;
      } catch {
        setUseNativeFallback(true);
      }
    }, 220);

    return () => {
      cancelled = true;
      window.clearTimeout(checkTimer);
      mounted?.destroy();
      obaInstanceRef.current = null;
    };
  }, [canvasExportRef]);

  // Sync open-bot-avatar mood updates when active
  useEffect(() => {
    if (!obaInstanceRef.current || useNativeFallback) return;
    obaInstanceRef.current.update({
      mood: mood === 'happy' ? 'happy' : 'neutral',
    });
  }, [mood, useNativeFallback]);

  // Render high-craft Native Canvas 2D Fluffy Cat whenever active (or during photo wink so wink renders crisply)
  const renderWithNative = useNativeFallback || mood === 'photo';

  useEffect(() => {
    if (renderWithNative && nativeCanvasRef.current) {
      canvasExportRef.current = nativeCanvasRef.current;
    } else if (!renderWithNative && obaHostRef.current) {
      const obaCanvas = obaHostRef.current.querySelector('canvas');
      if (obaCanvas) {
        canvasExportRef.current = obaCanvas;
      }
    }
  }, [canvasExportRef, renderWithNative]);

  useEffect(() => {
    if (!renderWithNative) return;
    const canvas = nativeCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (!furCoatRef.current) {
      furCoatRef.current = buildFluffyFurCoatCanvas(320);
    }

    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;
    const onMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
    };
    motionQuery.addEventListener('change', onMotionChange);

    let cursorX = window.innerWidth * 0.5;
    let cursorY = window.innerHeight * 0.5;
    let currentX = 0;
    let currentY = 0;
    let isBlinking = false;
    let blinkTimeoutId = 0;
    let blinkEndId = 0;

    const handlePointerMove = (e: PointerEvent) => {
      cursorX = e.clientX;
      cursorY = e.clientY;
    };
    window.addEventListener('pointermove', handlePointerMove, { passive: true });

    const scheduleBlink = () => {
      const delayMs = 3500 + Math.random() * 1500;
      blinkTimeoutId = window.setTimeout(() => {
        if (!reducedMotion) {
          isBlinking = true;
          blinkEndId = window.setTimeout(() => {
            isBlinking = false;
            scheduleBlink();
          }, 150);
        } else {
          scheduleBlink();
        }
      }, delayMs);
    };
    scheduleBlink();

    let rafId = 0;
    const drawFrame = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Blit pre-baked plush fur silhouette
      if (furCoatRef.current) {
        ctx.drawImage(furCoatRef.current, 0, 0, w, h);
      }

      const activeMood = moodRef.current;
      let targetX = 0;
      let targetY = 0;

      if (isLookingAtTreeRef.current) {
        targetX = -3.4;
        targetY = -0.8;
      } else if (!reducedMotion && buttonRef.current) {
        const rect = buttonRef.current.getBoundingClientRect();
        const offset = computeEyeOffset(
          cursorX,
          cursorY,
          rect.left + rect.width * 0.5,
          rect.top + rect.height * 0.5,
          3.4,
        );
        targetX = offset.x;
        targetY = offset.y;
      }

      currentX += (targetX - currentX) * 0.22;
      currentY += (targetY - currentY) * 0.22;

      const scale = w * 0.44;
      const cx = w * 0.5 + currentX * (w / 96);
      const cy = h * 0.55 + currentY * (h / 96);
      const leftEyeX = cx - scale * 0.2;
      const rightEyeX = cx + scale * 0.2;
      const eyeY = cy - scale * 0.08;

      const drawEyePill = (ex: number, ey: number, radiusScale = 1) => {
        const ew = scale * 0.072 * radiusScale;
        const eh = scale * 0.115 * radiusScale;
        ctx.fillStyle = '#1E1A16';
        ctx.beginPath();
        ctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
        ctx.fill();

        // Crisp specular catchlight
        ctx.fillStyle = activeMood === 'glow' ? '#FFF1C6' : '#FFFDF9';
        ctx.beginPath();
        ctx.arc(ex - ew * 0.28, ey - eh * 0.34, ew * 0.34, 0, Math.PI * 2);
        ctx.fill();

        if (activeMood === 'glow') {
          ctx.fillStyle = 'rgba(255, 224, 150, 0.7)';
          ctx.beginPath();
          ctx.arc(ex + ew * 0.26, ey + eh * 0.28, ew * 0.18, 0, Math.PI * 2);
          ctx.fill();
        }
      };

      const drawHappyArc = (ex: number, ey: number) => {
        ctx.strokeStyle = '#1E1A16';
        ctx.lineWidth = Math.max(2.2, w * 0.028);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(ex - scale * 0.095, ey + scale * 0.02);
        ctx.quadraticCurveTo(ex, ey - scale * 0.085, ex + scale * 0.095, ey + scale * 0.02);
        ctx.stroke();
      };

      if (activeMood === 'happy') {
        drawHappyArc(leftEyeX, eyeY);
        drawHappyArc(rightEyeX, eyeY);
      } else if (activeMood === 'photo') {
        drawEyePill(leftEyeX, eyeY, 1.05);
        // Right eye playful warm wink
        ctx.strokeStyle = '#1E1A16';
        ctx.lineWidth = Math.max(2.2, w * 0.028);
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(rightEyeX - scale * 0.09, eyeY + scale * 0.01);
        ctx.quadraticCurveTo(rightEyeX, eyeY - scale * 0.07, rightEyeX + scale * 0.09, eyeY + scale * 0.01);
        ctx.stroke();
      } else if (isBlinking) {
        ctx.strokeStyle = '#1E1A16';
        ctx.lineWidth = Math.max(2, w * 0.026);
        ctx.lineCap = 'round';
        for (const ex of [leftEyeX, rightEyeX]) {
          ctx.beginPath();
          ctx.moveTo(ex - scale * 0.085, eyeY + scale * 0.015);
          ctx.quadraticCurveTo(ex, eyeY + scale * 0.035, ex + scale * 0.085, eyeY + scale * 0.015);
          ctx.stroke();
        }
      } else {
        const sizeBoost = activeMood === 'glow' ? 1.16 : activeMood === 'snow' ? 1.08 : 1;
        drawEyePill(leftEyeX, eyeY, sizeBoost);
        drawEyePill(rightEyeX, eyeY, sizeBoost);
      }

      // Delicate rose-taupe cat nose & gentle cat smile nestled below eyes
      const noseY = cy + scale * 0.04;
      ctx.fillStyle = '#B8897C';
      ctx.beginPath();
      ctx.ellipse(cx, noseY, scale * 0.038, scale * 0.026, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(102, 78, 63, 0.72)';
      ctx.lineWidth = Math.max(1.2, w * 0.011);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, noseY + scale * 0.02);
      ctx.quadraticCurveTo(cx - scale * 0.032, noseY + scale * 0.068, cx - scale * 0.062, noseY + scale * 0.046);
      ctx.moveTo(cx, noseY + scale * 0.02);
      ctx.quadraticCurveTo(cx + scale * 0.032, noseY + scale * 0.068, cx + scale * 0.062, noseY + scale * 0.046);
      ctx.stroke();

      rafId = window.requestAnimationFrame(drawFrame);
    };

    rafId = window.requestAnimationFrame(drawFrame);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(blinkTimeoutId);
      window.clearTimeout(blinkEndId);
      window.removeEventListener('pointermove', handlePointerMove);
      motionQuery.removeEventListener('change', onMotionChange);
    };
  }, [renderWithNative]);

  const handleClick = () => {
    setClickBounce(true);
    window.setTimeout(() => setClickBounce(false), 260);
    onToggleBubble();
  };

  const motionClass =
    mood === 'happy'
      ? 'animate-cat-hop'
      : mood === 'snow'
        ? 'animate-luma-shiver'
        : 'animate-cat-breathe';

  return (
    <button
      ref={buttonRef}
      type="button"
      data-testid="fluffy-cat-button"
      data-mood={mood}
      onClick={handleClick}
      aria-expanded={!isBubbleCollapsed}
      aria-label={isBubbleCollapsed ? 'Parler au chat de l’atelier' : 'Replier la bulle du chat'}
      className={`group relative flex h-[110px] w-[110px] cursor-pointer items-center justify-center rounded-full transition-transform duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:h-24 sm:w-24 ${
        clickBounce ? 'scale-105 -translate-y-1.5' : 'hover:scale-[1.03]'
      }`}
    >
      {/* Warm Golden Aura during Act 2 / Garland Glow */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-3 rounded-full bg-[radial-gradient(circle,rgba(232,193,122,0.48)_0%,rgba(232,193,122,0)_70%)] transition-opacity duration-500 ${
          mood === 'glow' ? 'opacity-100' : 'opacity-0'
        }`}
      />

      {/* Camera Flash Halo on PNG Export */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute -inset-2 rounded-full border border-[#F4EFE6]/70 bg-[#FFF5DF]/30 transition-all duration-500 ${
          photoFlash ? 'scale-110 opacity-100' : 'scale-90 opacity-0'
        }`}
      />

      {/* Discreet pulsing badge above right ear when dialogue bubble is collapsed */}
      {isBubbleCollapsed && (
        <span
          aria-hidden="true"
          data-testid="cat-collapsed-badge"
          className="pointer-events-none absolute right-2 top-1.5 z-20 flex h-3.5 w-3.5 items-center justify-center"
        >
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#D8B67A] opacity-75" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full border border-[#1E1A16] bg-[#F4EFE6]" />
        </span>
      )}

      <span className={`relative block h-[110px] w-[110px] sm:h-24 sm:w-24 ${motionClass}`}>
        <div
          ref={obaHostRef}
          aria-hidden="true"
          className={`h-[110px] w-[110px] sm:h-24 sm:w-24 ${renderWithNative ? 'hidden' : 'block'}`}
        />
        <canvas
          ref={nativeCanvasRef}
          width={192}
          height={192}
          aria-hidden="true"
          className={`h-[110px] w-[110px] sm:h-24 sm:w-24 ${renderWithNative ? 'block' : 'hidden'}`}
        />
      </span>
    </button>
  );
}
