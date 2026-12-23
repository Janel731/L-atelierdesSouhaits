export type SceneMode = 'day' | 'evening';

export type DockTool = 'ornaments' | 'lighting' | 'snow' | 'capture';

export const TOTAL_ORNAMENT_SLOTS = 16;

export const CAMERA_CONFIG = {
  fov: 38,
  near: 0.1,
  far: 60,
  initialPosition: [0, 1.65, 6.2] as const,
  target: [0, 1.35, 0] as const,
  dampingFactor: 0.05,
  minAzimuthAngle: -Math.PI / 6,
  maxAzimuthAngle: Math.PI / 6,
  minPolarAngle: Math.PI / 2.9,
  maxPolarAngle: Math.PI / 2.02,
  minDistance: 4.4,
  maxDistance: 7.4,
} as const;

export interface LightingPreset {
  backgroundHex: string;
  fogHex: string;
  fogNear: number;
  fogFar: number;
  hemiSkyHex: string;
  hemiGroundHex: string;
  hemiIntensity: number;
  windowLightHex: string;
  windowLightIntensity: number;
  fillLightHex: string;
  fillLightIntensity: number;
  coveLightHex: string;
  coveLightIntensity: number;
  coveEmissiveIntensity: number;
  treeHaloHex: string;
  treeHaloIntensity: number;
  candleLightIntensity: number;
  candleFlameScale: number;
  exteriorSkyHex: string;
  exteriorHorizonHex: string;
  exteriorBrightness: number;
  wallTextOpacity: number;
  envIntensity: number;
  toneMappingExposure: number;
}

export const LIGHTING_PRESETS: Record<SceneMode, LightingPreset> = {
  day: {
    backgroundHex: '#C8BFAE',
    fogHex: '#CFC8BA',
    fogNear: 10.0,
    fogFar: 26,
    hemiSkyHex: '#EBF2FA',
    hemiGroundHex: '#6E5A46',
    hemiIntensity: 0.36,
    windowLightHex: '#FFF0D6',
    windowLightIntensity: 2.55,
    fillLightHex: '#EDE2D2',
    fillLightIntensity: 0.22,
    coveLightHex: '#FFD29D',
    coveLightIntensity: 0.72,
    coveEmissiveIntensity: 1.25,
    treeHaloHex: '#FFD08A',
    treeHaloIntensity: 0.22,
    candleLightIntensity: 0.48,
    candleFlameScale: 0.9,
    exteriorSkyHex: '#DCE4EC',
    exteriorHorizonHex: '#EEF2F6',
    exteriorBrightness: 1.0,
    wallTextOpacity: 0.35,
    envIntensity: 0.45,
    toneMappingExposure: 1.05,
  },
  evening: {
    backgroundHex: '#100D0B',
    fogHex: '#14100E',
    fogNear: 8.5,
    fogFar: 22,
    hemiSkyHex: '#253957',
    hemiGroundHex: '#2C1D11',
    hemiIntensity: 0.16,
    windowLightHex: '#4E75A8',
    windowLightIntensity: 0.44,
    fillLightHex: '#9E6A38',
    fillLightIntensity: 0.08,
    coveLightHex: '#FFAF54',
    coveLightIntensity: 1.55,
    coveEmissiveIntensity: 2.95,
    treeHaloHex: '#FFB65C',
    treeHaloIntensity: 1.85,
    candleLightIntensity: 1.65,
    candleFlameScale: 1.22,
    exteriorSkyHex: '#0B1628',
    exteriorHorizonHex: '#132440',
    exteriorBrightness: 0.3,
    wallTextOpacity: 0.18,
    envIntensity: 0.18,
    toneMappingExposure: 0.92,
  },
};

export function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

export function smoothstep01(t: number): number {
  const x = clamp01(t);
  return x * x * (3 - 2 * x);
}

export function lerpNumber(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function advanceTransitionAlpha(
  current: number,
  target: number,
  deltaSeconds: number,
  durationSeconds = 1.2,
): number {
  if (Math.abs(current - target) < 0.0005) {
    return target;
  }
  const safeDuration = Math.max(0.05, durationSeconds);
  const step = Math.max(0, deltaSeconds) / safeDuration;
  if (current < target) {
    return Math.min(target, current + step);
  }
  return Math.max(target, current - step);
}

export function formatOrnamentCounter(placed: number, total = TOTAL_ORNAMENT_SLOTS): string {
  const safePlaced = Math.max(0, Math.min(total, Math.floor(placed)));
  const safeTotal = Math.max(1, Math.floor(total));
  return `${String(safePlaced).padStart(2, '0')} / ${String(safeTotal).padStart(2, '0')}`;
}

export interface NumericLightingSnapshot {
  hemiIntensity: number;
  windowLightIntensity: number;
  fillLightIntensity: number;
  coveLightIntensity: number;
  coveEmissiveIntensity: number;
  treeHaloIntensity: number;
  candleLightIntensity: number;
  candleFlameScale: number;
  exteriorBrightness: number;
  wallTextOpacity: number;
  envIntensity: number;
  toneMappingExposure: number;
}

export function interpolateLightingNumbers(
  day: LightingPreset,
  evening: LightingPreset,
  eveningBlend: number,
): NumericLightingSnapshot {
  const t = smoothstep01(eveningBlend);
  return {
    hemiIntensity: lerpNumber(day.hemiIntensity, evening.hemiIntensity, t),
    windowLightIntensity: lerpNumber(day.windowLightIntensity, evening.windowLightIntensity, t),
    fillLightIntensity: lerpNumber(day.fillLightIntensity, evening.fillLightIntensity, t),
    coveLightIntensity: lerpNumber(day.coveLightIntensity, evening.coveLightIntensity, t),
    coveEmissiveIntensity: lerpNumber(day.coveEmissiveIntensity, evening.coveEmissiveIntensity, t),
    treeHaloIntensity: lerpNumber(day.treeHaloIntensity, evening.treeHaloIntensity, t),
    candleLightIntensity: lerpNumber(day.candleLightIntensity, evening.candleLightIntensity, t),
    candleFlameScale: lerpNumber(day.candleFlameScale, evening.candleFlameScale, t),
    exteriorBrightness: lerpNumber(day.exteriorBrightness, evening.exteriorBrightness, t),
    wallTextOpacity: lerpNumber(day.wallTextOpacity, evening.wallTextOpacity, t),
    envIntensity: lerpNumber(day.envIntensity, evening.envIntensity, t),
    toneMappingExposure: lerpNumber(day.toneMappingExposure, evening.toneMappingExposure, t),
  };
}
