import { CAMERA_CONFIG, type SceneMode, clamp01 } from './lightingPresets';

export type ExperienceMode = 'atelier' | 'histoire';

export interface CameraPose {
  position: readonly [number, number, number];
  target: readonly [number, number, number];
}

export const MOBILE_BREAKPOINT_PX = 1024;

export const INTRO_CAMERA_START: CameraPose = {
  position: [1.6, 2.05, 7.6],
  target: [0, 1.35, 0],
};

export const ATELIER_CAMERA_REST: CameraPose = {
  position: [0, 1.65, 6.2],
  target: [0, 1.35, 0],
};

export const MOBILE_ATELIER_CAMERA_REST: CameraPose = {
  position: [0, 1.6, 7.2],
  target: [0, 1.28, 0],
};

export function getResponsiveAtelierPose(
  viewportWidth: number,
  viewportHeight?: number,
): CameraPose {
  const isPortrait =
    typeof viewportHeight === 'number' &&
    viewportHeight > 0 &&
    viewportWidth / viewportHeight < 0.85;
  return isPortrait || viewportWidth < MOBILE_BREAKPOINT_PX
    ? MOBILE_ATELIER_CAMERA_REST
    : ATELIER_CAMERA_REST;
}

export function getResponsiveCameraFov(aspect: number, viewportWidth: number): number {
  if (aspect < 0.85) return 48;
  if (aspect >= 1) return CAMERA_CONFIG.fov;
  if (viewportWidth < MOBILE_BREAKPOINT_PX) {
    return Math.min(64, CAMERA_CONFIG.fov / Math.max(0.56, aspect));
  }
  return Math.min(62, CAMERA_CONFIG.fov / Math.max(0.58, aspect));
}

export function getMaxOrbitDistance(viewportWidth: number): number {
  return viewportWidth < MOBILE_BREAKPOINT_PX ? 8.2 : CAMERA_CONFIG.maxDistance;
}

export interface StoryChapter {
  id: 'tree' | 'materials' | 'evening';
  numberLabel: string;
  title: string;
  description: string;
  camera: CameraPose;
  suggestedMode: SceneMode | null;
}

export const STORY_CHAPTERS: ReadonlyArray<StoryChapter> = [
  {
    id: 'tree',
    numberLabel: '01 / 03',
    title: "L'Arbre",
    description:
      "Abies Nordmanniana — Façonné branche par branche pour conserver la densité douce et organique d'un vrai sapin d'hiver, au cœur du salon.",
    camera: {
      position: [0.6, 1.55, 4.6],
      target: [0, 1.45, 0],
    },
    suggestedMode: null,
  },
  {
    id: 'materials',
    numberLabel: '02 / 03',
    title: 'Les Matières',
    description:
      'Velours, Laiton & Organza — Des ornements aux textures mates et satinées qui captent la lueur des bougies et se balancent à chaque geste.',
    camera: {
      position: [-0.9, 1.45, 4.2],
      target: [0.1, 1.35, 0.2],
    },
    suggestedMode: null,
  },
  {
    id: 'evening',
    numberLabel: '03 / 03',
    title: 'La Veillée',
    description:
      "L'Éclat de Décembre — De la première micro-LED jusqu'à l'étoile en laiton brossé, la lumière transforme tout le salon en refuge hivernal.",
    camera: {
      position: [0.45, 2.15, 4.95],
      target: [0, 1.88, 0],
    },
    suggestedMode: 'evening',
  },
];

export function easeOutCubic(t: number): number {
  const x = clamp01(t);
  return 1 - Math.pow(1 - x, 3);
}

export function easeInOutCubic(t: number): number {
  const x = clamp01(t);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
}

/**
 * Given normalized sleigh progress (0..1 across -20% to 120% viewport width),
 * returns the CSS clip-path inset right% value (100% hidden -> 0% fully revealed)
 * synchronized with the sleigh's X position across the centered calligraphy title.
 */
export function computeSleighTitleRightInset(progress: number): number {
  const p = clamp01(progress);
  const sleighXPercent = -20 + p * 140;
  const revealRatio = clamp01((sleighXPercent - 16) / 68);
  return (1 - revealRatio) * 100;
}

export function stepStoryChapterIndex(currentIndex: number, delta: -1 | 1): number {
  const total = STORY_CHAPTERS.length;
  return (currentIndex + delta + total) % total;
}
