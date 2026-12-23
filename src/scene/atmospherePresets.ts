import * as THREE from 'three';
import { treeOuterBranchProfileAtY } from './ornamentCatalog';

export type GuideAct = 'ornaments' | 'light' | 'snow' | 'postcard';

export type LumaMood = 'idle' | 'happy' | 'glow' | 'snow' | 'photo';

export type GarlandColorId = 'warm-gold' | 'champagne' | 'fire-amber';

export type SnowMode = 'calm' | 'gentle' | 'blizzard';

export interface GuideActMeta {
  id: GuideAct;
  stepCode: string;
  label: string;
  nextLabel: string;
}

export const GUIDE_ACTS: ReadonlyArray<GuideActMeta> = [
  { id: 'ornaments', stepCode: '01', label: 'Ornements', nextLabel: 'Lumière' },
  { id: 'light', stepCode: '02', label: 'Lumière', nextLabel: 'Neige' },
  { id: 'snow', stepCode: '03', label: 'Neige', nextLabel: 'Carte' },
  { id: 'postcard', stepCode: '04', label: 'Carte', nextLabel: 'Recommencer' },
];

export interface GarlandPaletteMeta {
  id: GarlandColorId;
  label: string;
  bulbHex: string;
  glowHex: string;
}

export const GARLAND_PALETTES: ReadonlyArray<GarlandPaletteMeta> = [
  { id: 'warm-gold', label: 'Or Chaud', bulbHex: '#FFD17A', glowHex: '#FFAE42' },
  { id: 'champagne', label: 'Champagne', bulbHex: '#FFF1D4', glowHex: '#EED29E' },
  { id: 'fire-amber', label: 'Ambre Feu', bulbHex: '#FF9248', glowHex: '#FF6A1A' },
];

export const SNOW_MODES: ReadonlyArray<{ id: SnowMode; label: string }> = [
  { id: 'calm', label: 'Calme' },
  { id: 'gentle', label: 'Neige douce' },
  { id: 'blizzard', label: 'Bourrasque' },
];

export function getGarlandPalette(id: GarlandColorId): GarlandPaletteMeta {
  return GARLAND_PALETTES.find((p) => p.id === id) ?? GARLAND_PALETTES[0];
}

export function getLumaLine(act: GuideAct, placedCount: number): string {
  switch (act) {
    case 'ornaments':
      return placedCount === 0
        ? 'Choisis un ornement et clique sur le sapin pour l’habiller.'
        : 'Magnifique ! Ajoute d’autres pièces ou passons à la lumière.';
    case 'light':
      return 'Révélons la magie avec la guirlande et la lumière du soir.';
    case 'snow':
      return 'Et si on invitait un peu de neige derrière la fenêtre ?';
    case 'postcard':
      return 'Écris un court vœu, j’immortalise ton sapin en carte postale.';
  }
}

export function getNextAct(act: GuideAct): GuideAct {
  switch (act) {
    case 'ornaments':
      return 'light';
    case 'light':
      return 'snow';
    case 'snow':
      return 'postcard';
    case 'postcard':
      return 'ornaments';
  }
}

export function computeEyeOffset(
  cursorX: number,
  cursorY: number,
  centerX: number,
  centerY: number,
  maxOffset = 3,
): { x: number; y: number } {
  const dx = cursorX - centerX;
  const dy = cursorY - centerY;
  const dist = Math.hypot(dx, dy);
  if (dist < 1e-4) {
    return { x: 0, y: 0 };
  }
  const scale = Math.min(1, dist / 240) * maxOffset;
  return {
    x: (dx / dist) * scale,
    y: (dy / dist) * scale,
  };
}

export interface GarlandBulbSpec {
  position: THREE.Vector3;
  heightNorm: number;
  phase: number;
}

export function generateGarlandBulbPositions(bulbCount = 136): GarlandBulbSpec[] {
  const bulbs: GarlandBulbSpec[] = [];
  const startY = 0.38;
  const endY = 2.48;
  const turns = 7.5;

  for (let i = 0; i < bulbCount; i++) {
    const t = i / Math.max(1, bulbCount - 1);
    const yBase = startY + t * (endY - startY);
    const theta = t * turns * Math.PI * 2;
    const sag = Math.sin(theta * 2.5) * 0.02 * (1 - t * 0.5);
    const y = yBase + sag;
    const r = treeOuterBranchProfileAtY(y) + 0.032 * (1 - t * 0.4);
    bulbs.push({
      position: new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r),
      heightNorm: t,
      phase: (i * 1.6180339) % (Math.PI * 2),
    });
  }

  return bulbs;
}
