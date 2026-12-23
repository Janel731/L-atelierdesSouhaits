import * as THREE from 'three';
import { nordmannOuterRadius } from './createTree';

export type OrnamentCollectionId = 'velvet-gold' | 'champagne-frost';

export type OrnamentTypeId =
  | 'bow-burgundy'
  | 'bauble-gold'
  | 'bauble-crimson'
  | 'pendant-brass'
  | 'bauble-porcelain'
  | 'bauble-champagne'
  | 'bow-ivory'
  | 'flake-frost';

export interface OrnamentSpec {
  id: OrnamentTypeId;
  collection: OrnamentCollectionId;
  label: string;
  swatchHex: string;
  accentHex: string;
  kind: 'bow' | 'bauble' | 'pendant' | 'flake';
}

export interface OrnamentCollectionMeta {
  id: OrnamentCollectionId;
  label: string;
  ribbonColorHex: string;
}

export const ORNAMENT_COLLECTIONS: ReadonlyArray<OrnamentCollectionMeta> = [
  { id: 'velvet-gold', label: 'Velours & Or', ribbonColorHex: '#EBD3A7' },
  { id: 'champagne-frost', label: 'Champagne & Givre', ribbonColorHex: '#EBD3A7' },
];

export const ORNAMENT_CATALOG: ReadonlyArray<OrnamentSpec> = [
  {
    id: 'bow-burgundy',
    collection: 'velvet-gold',
    label: 'Nœud velours',
    swatchHex: '#7A1022',
    accentHex: '#A62B3E',
    kind: 'bow',
  },
  {
    id: 'bauble-gold',
    collection: 'velvet-gold',
    label: 'Or satiné',
    swatchHex: '#D8B67A',
    accentHex: '#F2DCAC',
    kind: 'bauble',
  },
  {
    id: 'bauble-crimson',
    collection: 'velvet-gold',
    label: 'Rouge profond',
    swatchHex: '#8C1425',
    accentHex: '#BC3144',
    kind: 'bauble',
  },
  {
    id: 'pendant-brass',
    collection: 'velvet-gold',
    label: 'Goutte laiton',
    swatchHex: '#D8B67A',
    accentHex: '#FFF0C8',
    kind: 'pendant',
  },
  {
    id: 'bauble-porcelain',
    collection: 'champagne-frost',
    label: 'Porcelaine',
    swatchHex: '#F4EFE6',
    accentHex: '#DFD8CC',
    kind: 'bauble',
  },
  {
    id: 'bauble-champagne',
    collection: 'champagne-frost',
    label: 'Champagne',
    swatchHex: '#E5D3B3',
    accentHex: '#FAF0DC',
    kind: 'bauble',
  },
  {
    id: 'bow-ivory',
    collection: 'champagne-frost',
    label: 'Nœud ivoire',
    swatchHex: '#F5EFE4',
    accentHex: '#FFFFFF',
    kind: 'bow',
  },
  {
    id: 'flake-frost',
    collection: 'champagne-frost',
    label: 'Flocon givré',
    swatchHex: '#DCE4EC',
    accentHex: '#F6FAFF',
    kind: 'flake',
  },
];

export function getOrnamentsForCollection(collectionId: OrnamentCollectionId): OrnamentSpec[] {
  return ORNAMENT_CATALOG.filter((item) => item.collection === collectionId);
}

export function getRibbonColorForCollection(collectionId: OrnamentCollectionId): string {
  return ORNAMENT_COLLECTIONS.find((c) => c.id === collectionId)?.ribbonColorHex ?? '#EBD3A7';
}

export function treeOuterBranchProfileAtY(y: number): number {
  const clampedY = Math.max(0.28, Math.min(2.68, y));
  if (clampedY <= 2.5) {
    const h = Math.max(0, Math.min(1, (clampedY - 0.3) / 2.2));
    return nordmannOuterRadius(h) + 0.175 - Math.pow(h, 1.55) * 0.11;
  }
  const spireT = (clampedY - 2.5) / 0.18;
  return Math.max(0.03, 0.08 * (1 - spireT * 0.65));
}

export function treeCollisionRadiusAtY(y: number): number {
  // Enlarged +0.12 beyond the outer branch profile so clicks & ghost preview rest on exterior tips
  return treeOuterBranchProfileAtY(y) + 0.12;
}

export function pushPointOutward(point: THREE.Vector3, offset = 0.15): THREE.Vector3 {
  const r = Math.hypot(point.x, point.z);
  if (r < 1e-4) {
    return new THREE.Vector3(0, point.y, offset);
  }
  const factor = (r + offset) / r;
  return new THREE.Vector3(point.x * factor, point.y, point.z * factor);
}

export function nestlePointIntoBranch(point: THREE.Vector3, inset = 0.032): THREE.Vector3 {
  const r = Math.hypot(point.x, point.z);
  if (r < 0.04) {
    return point.clone();
  }
  const factor = Math.max(0.02, r - inset) / r;
  return new THREE.Vector3(point.x * factor, point.y, point.z * factor);
}

export interface SpringState {
  scale: number;
  rotX: number;
  rotZ: number;
  active: boolean;
}

export function evaluateOrnamentSpring(
  ageSeconds: number,
  reducedMotion: boolean,
  phaseSeed = 0,
): SpringState {
  if (ageSeconds < 0) {
    return { scale: 0.001, rotX: 0, rotZ: 0, active: true };
  }
  if (reducedMotion || ageSeconds >= 1.9) {
    return { scale: 1, rotX: 0, rotZ: 0, active: false };
  }

  // Elastic scale pop-in: 0.01 -> ~1.13 overshoot -> settle to 1.0 by ~0.55s
  let scale = 1;
  if (ageSeconds < 0.62) {
    const t = ageSeconds;
    const pop = 1 - Math.exp(-8.5 * t) * Math.cos(11.5 * t);
    scale = Math.max(0.01, Math.min(1.18, pop));
  }

  // Damped pendulum oscillation on X and Z axes over ~1.8s
  const damping = 2.65;
  const freq = 9.8;
  const env = Math.exp(-damping * ageSeconds);
  const ampZ = 0.34;
  const ampX = 0.16;
  const rotZ = ampZ * env * Math.sin(freq * ageSeconds + phaseSeed);
  const rotX = ampX * env * Math.cos(freq * 0.85 * ageSeconds + phaseSeed * 1.7);

  return {
    scale,
    rotX,
    rotZ,
    active: true,
  };
}

export function generateRibbonSpiralPoints(turns = 4, segments = 160): THREE.Vector3[] {
  const points: THREE.Vector3[] = [];
  const startY = 0.44;
  const endY = 2.34;

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const yBase = startY + t * (endY - startY);
    const theta = t * turns * Math.PI * 2 + Math.PI * 0.25;
    // Gentle vertical sinusoidal drape wave between boughs
    const drapeWave = Math.sin(theta * 3.0) * 0.032 * (1 - t * 0.35);
    const y = yBase + drapeWave;
    // +0.13 beyond outer tree profile so organza drapes cleanly over needle tips
    const r = treeOuterBranchProfileAtY(y) + 0.13;
    points.push(new THREE.Vector3(Math.cos(theta) * r, y, Math.sin(theta) * r));
  }

  return points;
}

export interface PlannedOrnamentPlacement {
  typeId: OrnamentTypeId;
  position: THREE.Vector3;
  delaySeconds: number;
}

export function planAutoDecorations(
  branchTips: ReadonlyArray<THREE.Vector3>,
  collectionId: OrnamentCollectionId,
  maxItems = 15,
): PlannedOrnamentPlacement[] {
  const specs = getOrnamentsForCollection(collectionId);
  if (specs.length === 0) return [];

  const targetCount = Math.max(0, Math.min(16, maxItems));
  const placements: PlannedOrnamentPlacement[] = [];
  const minSpacingSq = 0.38 * 0.38;

  // Front hemisphere candidates within [-105°, +105°] around +Z, pushed +0.16 outward along radial vector
  const maxFrontAngle = (105 * Math.PI) / 180;
  const validTips = branchTips
    .filter((tip) => {
      if (tip.y < 0.52 || tip.y > 2.32) return false;
      const angleFromZ = Math.abs(Math.atan2(tip.x, tip.z));
      return angleFromZ <= maxFrontAngle;
    })
    .map((tip) => {
      const targetR = treeOuterBranchProfileAtY(tip.y) + 0.16;
      const curR = Math.hypot(tip.x, tip.z);
      if (curR < 0.04) return pushPointOutward(tip, 0.16);
      const scale = Math.max(targetR, curR + 0.15) / curR;
      return new THREE.Vector3(tip.x * scale, tip.y, tip.z * scale);
    });

  // Harmonious bottom-to-top spiral distribution across front hemisphere (-100° .. +100° around +Z)
  const goldenOffsets = [-0.68, 0.72, -0.34, 0.38, -0.82, 0.85, -0.14, 0.24, -0.58, 0.56, -0.92, 0.12, 0.78, -0.44, 0.48, -0.22];

  for (let idx = 0; idx < targetCount; idx++) {
    const t = (idx + 0.5) / targetCount;
    const targetY = 0.56 + t * 1.72;
    const angleFromZ = goldenOffsets[idx % goldenOffsets.length] * ((100 * Math.PI) / 180);
    const targetR = treeOuterBranchProfileAtY(targetY) + 0.16;
    const idealPoint = new THREE.Vector3(
      Math.sin(angleFromZ) * targetR,
      targetY,
      Math.cos(angleFromZ) * targetR,
    );

    // Pick closest non-overlapping front branch tip if within 0.26m, else keep exact front guide
    let chosen = idealPoint;
    let bestDistSq = 0.26 * 0.26;
    for (const cand of validTips) {
      const dSq = cand.distanceToSquared(idealPoint);
      if (dSq < bestDistSq) {
        const overlaps = placements.some((p) => p.position.distanceToSquared(cand) < minSpacingSq);
        if (!overlaps) {
          bestDistSq = dSq;
          chosen = cand.clone();
        }
      }
    }

    // Resolve any remaining spacing collision cleanly within the front hemisphere
    if (placements.some((p) => p.position.distanceToSquared(chosen) < minSpacingSq * 0.85)) {
      for (const deltaStep of [0.34, -0.34, 0.62, -0.62]) {
        const altAngle = Math.max(-maxFrontAngle * 0.96, Math.min(maxFrontAngle * 0.96, angleFromZ + deltaStep));
        const altPoint = new THREE.Vector3(
          Math.sin(altAngle) * targetR,
          targetY,
          Math.cos(altAngle) * targetR,
        );
        if (!placements.some((p) => p.position.distanceToSquared(altPoint) < minSpacingSq * 0.85)) {
          chosen = altPoint;
          break;
        }
      }
    }

    const typeSpec = specs[idx % specs.length];
    placements.push({
      typeId: typeSpec.id,
      position: chosen,
      delaySeconds: idx * 0.06,
    });
  }

  return placements;
}
