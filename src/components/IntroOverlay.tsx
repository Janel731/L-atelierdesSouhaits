import { useEffect, useMemo, useRef, useState } from 'react';
import { animate, svg, type JSAnimation } from 'animejs';
import { ArrowRight } from 'lucide-react';

interface IntroOverlayProps {
  onStartEnter: () => void;
  onCurtainFaded: () => void;
  onRevealComplete?: () => void;
}

interface FireflyParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  phase: number;
  speed: number;
  radius: number;
  baseAlpha: number;
}

interface TwinkleStar {
  id: number;
  leftPct: string;
  topPct: string;
  sizeClass: string;
  delayClass: string;
}

const TWINKLE_STARS: ReadonlyArray<TwinkleStar> = [
  { id: 1, leftPct: 'left-[12%]', topPct: 'top-[18%]', sizeClass: 'h-1.5 w-1.5', delayClass: 'opacity-45' },
  { id: 2, leftPct: 'left-[24%]', topPct: 'top-[32%]', sizeClass: 'h-1 w-1', delayClass: 'opacity-30' },
  { id: 3, leftPct: 'left-[38%]', topPct: 'top-[14%]', sizeClass: 'h-1 w-1', delayClass: 'opacity-50' },
  { id: 4, leftPct: 'left-[58%]', topPct: 'top-[21%]', sizeClass: 'h-1.5 w-1.5', delayClass: 'opacity-40' },
  { id: 5, leftPct: 'left-[74%]', topPct: 'top-[16%]', sizeClass: 'h-1 w-1', delayClass: 'opacity-55' },
  { id: 6, leftPct: 'left-[86%]', topPct: 'top-[29%]', sizeClass: 'h-1.5 w-1.5', delayClass: 'opacity-35' },
  { id: 7, leftPct: 'left-[19%]', topPct: 'top-[76%]', sizeClass: 'h-1 w-1', delayClass: 'opacity-40' },
  { id: 8, leftPct: 'left-[67%]', topPct: 'top-[79%]', sizeClass: 'h-1.5 w-1.5', delayClass: 'opacity-35' },
  { id: 9, leftPct: 'left-[82%]', topPct: 'top-[68%]', sizeClass: 'h-1 w-1', delayClass: 'opacity-50' },
];

const CALLIGRAPHY_PATH_D =
  'M 30 115 C 120 75, 220 135, 340 98 C 460 65, 560 130, 680 95 C 790 65, 860 120, 935 100';

export function IntroOverlay({
  onStartEnter,
  onCurtainFaded,
  onRevealComplete,
}: IntroOverlayProps) {
  const prefersReducedMotion = useMemo(
    () =>
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    [],
  );

  const [revealReady, setRevealReady] = useState<boolean>(prefersReducedMotion);
  const [isExiting, setIsExiting] = useState<boolean>(false);

  const dustCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokePathRef = useRef<SVGPathElement | null>(null);
  const sparkGroupRef = useRef<SVGGElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const enterBtnRef = useRef<HTMLButtonElement | null>(null);
  const animationsRef = useRef<JSAnimation[]>([]);
  const enterCalledRef = useRef<boolean>(false);
  const onRevealCompleteRef = useRef(onRevealComplete);
  onRevealCompleteRef.current = onRevealComplete;

  // Subtle floating gold fireflies ("lucioles dorées") on the pine-green backdrop
  useEffect(() => {
    if (prefersReducedMotion) return;

    const canvas = dustCanvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;
    if (!canvas || !ctx) return;

    let particles: FireflyParticle[] = [];

    const seedFireflies = (w: number, h: number) => {
      particles = Array.from({ length: 24 }, () => ({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 14,
        vy: -5 - Math.random() * 11,
        phase: Math.random() * Math.PI * 2,
        speed: 1.4 + Math.random() * 2.1,
        radius: 0.9 + Math.random() * 1.6,
        baseAlpha: 0.25 + Math.random() * 0.45,
      }));
    };

    const resizeCanvas = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      if (particles.length === 0) {
        seedFireflies(canvas.width, canvas.height);
      }
    };
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    let lastMs = performance.now();
    let rafId = 0;

    const tick = (nowMs: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;

      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const tSec = nowMs / 1000;

      for (const p of particles) {
        p.x += (p.vx + Math.sin(tSec * 0.8 + p.phase) * 6) * dt;
        p.y += p.vy * dt;

        if (p.y < -12) p.y = canvas.height + 12;
        if (p.x < -12) p.x = canvas.width + 12;
        if (p.x > canvas.width + 12) p.x = -12;

        const twinkle = 0.55 + 0.45 * Math.sin(tSec * p.speed + p.phase);
        const alpha = p.baseAlpha * twinkle;
        ctx.fillStyle = `rgba(232, 210, 155, ${alpha.toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
    };
  }, [prefersReducedMotion]);

  // Anime.js v4 SVG mask calligraphy write-on + following spark + cascading subtitle/button
  useEffect(() => {
    if (prefersReducedMotion) {
      setRevealReady(true);
      onRevealCompleteRef.current?.();
      return;
    }

    const activeAnimations: JSAnimation[] = [];
    const pathEl = strokePathRef.current;
    const sparkEl = sparkGroupRef.current;
    const subtitleEl = subtitleRef.current;
    const btnEl = enterBtnRef.current;

    if (pathEl) {
      const [drawable] = svg.createDrawable('.calligraphy-stroke');
      if (drawable) {
        activeAnimations.push(
          animate(drawable, {
            draw: ['0 0', '0 1'],
            ease: 'inOutSine',
            duration: 2100,
            delay: 250,
          }),
        );
      }

      if (sparkEl) {
        const totalLength = pathEl.getTotalLength();
        const sparkProgress = { t: 0 };

        activeAnimations.push(
          animate(sparkProgress, {
            t: [0, 1],
            ease: 'inOutSine',
            duration: 2100,
            delay: 250,
            onUpdate: () => {
              if (!sparkGroupRef.current || totalLength <= 0) return;
              const pt = pathEl.getPointAtLength(sparkProgress.t * totalLength);
              sparkGroupRef.current.setAttribute(
                'transform',
                `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)})`,
              );
            },
          }),
        );

        activeAnimations.push(
          animate(sparkEl, {
            opacity: [
              { to: 1, duration: 220, delay: 250, ease: 'outQuad' },
              { to: 0, duration: 360, delay: 1620, ease: 'inQuad' },
            ],
          }),
        );
      }
    }

    if (subtitleEl) {
      activeAnimations.push(
        animate(subtitleEl, {
          opacity: [0, 1],
          translateY: [10, 0],
          duration: 700,
          delay: 1950,
          ease: 'outQuad',
        }),
      );
    }

    if (btnEl) {
      activeAnimations.push(
        animate(btnEl, {
          opacity: [0, 1],
          translateY: [10, 0],
          duration: 700,
          delay: 2200,
          ease: 'outQuad',
          onBegin: () => {
            setRevealReady(true);
          },
          onComplete: () => {
            onRevealCompleteRef.current?.();
          },
        }),
      );
    } else {
      onRevealCompleteRef.current?.();
    }

    animationsRef.current = activeAnimations;

    return () => {
      for (const anim of activeAnimations) {
        anim.revert();
      }
      animationsRef.current = [];
    };
  }, [prefersReducedMotion]);

  const handleTriggerEnter = () => {
    if (enterCalledRef.current) return;
    enterCalledRef.current = true;
    setRevealReady(true);
    for (const anim of animationsRef.current) {
      anim.cancel();
    }
    setIsExiting(true);
    onStartEnter();
    if (prefersReducedMotion) {
      onCurtainFaded();
      return;
    }
    window.setTimeout(() => {
      onCurtainFaded();
    }, 610);
  };

  return (
    <div
      data-testid="intro-overlay"
      data-ready={revealReady ? 'true' : 'false'}
      className={`fixed inset-0 z-40 flex h-[100dvh] w-screen select-none flex-col items-center justify-center overflow-hidden bg-[#081E16] ${
        prefersReducedMotion ? '' : 'transition-opacity duration-[600ms] ease-out'
      } ${
        isExiting ? 'pointer-events-none opacity-0' : 'pointer-events-auto opacity-100'
      }`}
    >
      {/* Radial Pine-Green Atmospheric Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,#123528_0%,#081E16_68%,#04120D_100%)]"
      />

      {/* Subtle Photographic Micro-Grain */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.045]"
      >
        <filter id="intro-curtain-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={3}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#intro-curtain-grain)" />
      </svg>

      {/* Tiny Twinkling Gold Stars */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {TWINKLE_STARS.map((star) => (
          <span
            key={star.id}
            className={`absolute ${star.leftPct} ${star.topPct} ${star.sizeClass} ${star.delayClass} animate-pulse rounded-full bg-[#E8D29B] shadow-[0_0_8px_rgba(232,210,155,0.65)]`}
          />
        ))}
      </div>

      {/* Floating Gold Fireflies Canvas */}
      <canvas
        ref={dustCanvasRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      {/* Center SVG Calligraphy Write-On Reveal + Cascading Subtitle & CTA */}
      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center px-4 text-center sm:px-6">
        <svg
          viewBox="0 0 960 190"
          className="mx-auto h-auto w-full max-w-[760px] overflow-visible"
          role="img"
          aria-label="L'Atelier des Souhaits"
        >
          <defs>
            <linearGradient id="gold-ink" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#F7E3A3" />
              <stop offset="52%" stopColor="#E5C168" />
              <stop offset="100%" stopColor="#FFF0C2" />
            </linearGradient>

            <radialGradient id="calligraphy-spark-glow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#FFF8E2" stopOpacity="1" />
              <stop offset="38%" stopColor="#F7E3A3" stopOpacity="0.82" />
              <stop offset="100%" stopColor="#E5C168" stopOpacity="0" />
            </radialGradient>

            <mask id="calligraphy-mask">
              <rect x="0" y="0" width="960" height="190" fill="black" />
              <path
                ref={strokePathRef}
                className="calligraphy-stroke"
                fill="none"
                stroke="white"
                strokeWidth="160"
                strokeLinecap="round"
                strokeLinejoin="round"
                d={CALLIGRAPHY_PATH_D}
              />
            </mask>
          </defs>

          <text
            x="480"
            y="118"
            textAnchor="middle"
            fill="url(#gold-ink)"
            mask={prefersReducedMotion ? undefined : 'url(#calligraphy-mask)'}
            fontSize="108"
            className="font-script select-none [filter:drop-shadow(0_4px_24px_rgba(232,210,155,0.28))]"
          >
            L&apos;Atelier des Souhaits
          </text>

          {/* Luminous Golden Spark Following the Stroke Head */}
          {!prefersReducedMotion && (
            <g
              ref={sparkGroupRef}
              transform="translate(30, 115)"
              opacity={0}
              aria-hidden="true"
              className="pointer-events-none"
            >
              <circle r="22" fill="url(#calligraphy-spark-glow)" />
              <path
                d="M 0 -10 L 2.2 -2.2 L 10 0 L 2.2 2.2 L 0 10 L -2.2 2.2 L -10 0 L -2.2 -2.2 Z"
                fill="#FFF8E2"
              />
              <circle r="2.6" fill="#FFFFFF" />
            </g>
          )}
        </svg>

        <p
          ref={subtitleRef}
          className={`mt-2 text-[11px] font-medium uppercase tracking-[0.28em] text-[#A8BBA9] sm:text-xs ${
            prefersReducedMotion ? 'opacity-100' : 'opacity-0'
          }`}
        >
          ÉDITION DÉCEMBRE 2026
        </p>

        <button
          ref={enterBtnRef}
          type="button"
          data-testid="intro-enter-btn"
          onClick={handleTriggerEnter}
          tabIndex={revealReady ? 0 : -1}
          className={`mt-8 flex min-h-[48px] items-center gap-2.5 rounded-full border border-[#E8D29B]/45 bg-[#E8D29B]/10 px-6 py-3 text-xs font-semibold tracking-[0.06em] text-[#F4EFE6] backdrop-blur-sm transition-colors duration-300 hover:border-[#E8D29B] hover:bg-[#E8D29B] hover:text-[#081E16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D29B] sm:text-sm ${
            prefersReducedMotion
              ? 'pointer-events-auto opacity-100'
              : revealReady
                ? 'pointer-events-auto'
                : 'pointer-events-none opacity-0'
          }`}
        >
          <span>Entrer dans le salon</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Discreet Skip Link During Title Write-On */}
      {!revealReady && !isExiting && (
        <button
          type="button"
          data-testid="intro-skip-btn"
          onClick={handleTriggerEnter}
          className="fixed bottom-5 right-6 z-20 flex min-h-[44px] items-center px-3 text-[11px] font-medium tracking-[0.14em] uppercase text-[#A8BBA9]/80 transition-colors hover:text-[#ECD8A6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E8D29B]"
        >
          Passer
        </button>
      )}
    </div>
  );
}
