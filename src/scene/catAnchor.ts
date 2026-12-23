import type { AvatarDefinition } from 'open-bot-avatar';
import type { GuideAct } from './atmospherePresets';

export const CAT_WORLD_POS = { x: 1.32, y: 0.26, z: 0.85 } as const;
export const CAT_SHADOW_POS = { x: 1.32, y: 0.029, z: 0.85 } as const;
export const BUBBLE_WORLD_POS = { x: 1.32, y: 0.68, z: 0.85 } as const;

export const CAT_BASE_SIZE_PX = 96;

/**
 * Sitting rounded cat silhouette compatible with open-bot-avatar (0..100 viewBox, clockwise winding).
 */
export const CAT_AVATAR_DEFINITION: AvatarDefinition = {
  version: 1,
  id: 'cat',
  name: 'Chat de l Atelier',
  body: {
    path:
      'M28 13 C33 13 38 20 41 25 C45 24 55 24 59 25 C62 20 67 13 72 13 ' +
      'C77 13 80 24 81 33 C86 42 87 56 84 68 C81 79 73 85 62 85 L38 85 ' +
      'C27 85 19 79 16 68 C13 56 14 42 19 33 C20 24 23 13 28 13 Z',
  },
  eyes: {
    x: 50,
    y: 49,
    spacing: 18,
    scale: 1.15,
  },
};

export interface CatProjectionState {
  catX: number;
  catY: number;
  catScale: number;
  catVisible: boolean;
  bubbleX: number;
  bubbleY: number;
  bubbleVisible: boolean;
}

export interface ClampedBubbleLayout {
  left: number;
  top: number;
  tailOffsetX: number;
}

export function computeCatScale(cameraDistance: number): number {
  const safeDistance = Math.max(1.8, cameraDistance);
  return Math.min(1.45, Math.max(0.58, 6.2 / safeDistance));
}

export function clampBubbleAnchor(
  anchorX: number,
  anchorY: number,
  bubbleWidth: number,
  bubbleHeight: number,
  viewportWidth: number,
  viewportHeight: number,
  padding = 16,
): ClampedBubbleLayout {
  const safeW = Math.max(bubbleWidth + padding * 2, viewportWidth);
  const safeH = Math.max(bubbleHeight + padding * 2, viewportHeight);

  const desiredLeft = anchorX - bubbleWidth * 0.5;
  const desiredTop = anchorY - bubbleHeight - 10;

  const minLeft = padding;
  const maxLeft = safeW - bubbleWidth - padding;
  const left = Math.min(maxLeft, Math.max(minLeft, desiredLeft));

  const minTop = padding;
  const maxTop = safeH - bubbleHeight - padding;
  const top = Math.min(maxTop, Math.max(minTop, desiredTop));

  const bubbleCenterX = left + bubbleWidth * 0.5;
  const rawTailOffset = anchorX - bubbleCenterX;
  const maxTailOffset = Math.max(16, bubbleWidth * 0.5 - 24);
  const tailOffsetX = Math.min(maxTailOffset, Math.max(-maxTailOffset, rawTailOffset));

  return { left, top, tailOffsetX };
}

export function getCatDialogueLine(act: GuideAct, placedCount: number): string {
  switch (act) {
    case 'ornaments':
      return placedCount === 0
        ? 'Miaou ! On habille le sapin ensemble ? Choisis un ornement et clique sur les branches.'
        : 'Superbe ! Continue ou passons à la lumière.';
    case 'light':
      return 'Prêt pour la magie ? Allumons la guirlande pour la veillée !';
    case 'snow':
      return 'Je sens l’hiver derrière la fenêtre… tu préfères quoi ?';
    case 'postcard':
      return 'Écris ton vœu, je pose bien sagement à côté du sapin !';
  }
}
