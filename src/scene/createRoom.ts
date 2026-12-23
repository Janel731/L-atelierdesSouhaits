import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { RoomTextures } from './textures';

export interface CandleFlameHandle {
  flameMesh: THREE.Mesh;
  glowMesh: THREE.Mesh;
  baseY: number;
  phase: number;
}

export interface RoomHandles {
  group: THREE.Group;
  coveLedMaterial: THREE.MeshStandardMaterial;
  spotWashMaterial: THREE.MeshBasicMaterial;
  wallTextMaterial: THREE.MeshBasicMaterial;
  exteriorSkyMaterial: THREE.MeshBasicMaterial;
  exteriorFoliageMaterial: THREE.MeshBasicMaterial;
  candleFlames: CandleFlameHandle[];
  candleMaterials: THREE.MeshBasicMaterial[];
  candleGlowMaterials: THREE.MeshBasicMaterial[];
  curtainMaterials: THREE.MeshPhysicalMaterial[];
}

function createVotiveCandle(
  x: number,
  y: number,
  z: number,
  radius: number,
  height: number,
  phase: number,
  glassMat: THREE.Material,
  waxMat: THREE.Material,
  glowTexture: THREE.Texture,
  candleFlames: CandleFlameHandle[],
  candleMaterials: THREE.MeshBasicMaterial[],
  candleGlowMaterials: THREE.MeshBasicMaterial[],
): THREE.Group {
  const candle = new THREE.Group();
  candle.position.set(x, y, z);

  // Outer glass cylinder
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 0.94, height, 18, 1, true),
    glassMat,
  );
  glass.position.y = height / 2;
  glass.renderOrder = 4;
  candle.add(glass);

  // Glass base disc
  const glassBottom = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.94, radius * 0.94, 0.012, 18),
    glassMat,
  );
  glassBottom.position.y = 0.006;
  candle.add(glassBottom);

  // Cream wax body
  const waxH = height * 0.62;
  const wax = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.82, radius * 0.82, waxH, 16),
    waxMat,
  );
  wax.position.y = waxH / 2 + 0.01;
  candle.add(wax);

  // Warm glowing flame teardrop
  const flameMat = new THREE.MeshBasicMaterial({
    color: 0xffe4a0,
  });
  candleMaterials.push(flameMat);

  const flameGeo = new THREE.ConeGeometry(radius * 0.23, radius * 0.7, 10);
  const flame = new THREE.Mesh(flameGeo, flameMat);
  const baseY = waxH + 0.025 + radius * 0.34;
  flame.position.y = baseY;
  candle.add(flame);

  // Soft amber aura disc around flame
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xff9f3d,
    alphaMap: glowTexture,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  candleGlowMaterials.push(glowMat);

  const glowMesh = new THREE.Mesh(new THREE.PlaneGeometry(radius * 3.8, radius * 3.8), glowMat);
  glowMesh.position.set(0, baseY + 0.005, 0.002);
  glowMesh.renderOrder = 5;
  candle.add(glowMesh);

  candleFlames.push({
    flameMesh: flame,
    glowMesh,
    baseY,
    phase,
  });

  return candle;
}

function addContactShadow(
  parent: THREE.Object3D,
  texture: THREE.Texture,
  x: number,
  y: number,
  z: number,
  w: number,
  d: number,
  opacity = 0.38,
  rotY = 0,
): THREE.Mesh {
  const mat = new THREE.MeshBasicMaterial({
    map: texture,
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const shadowPlane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.rotation.z = rotY;
  shadowPlane.position.set(x, y, z);
  shadowPlane.renderOrder = 1;
  parent.add(shadowPlane);
  return shadowPlane;
}

function createPleatedCurtainMesh(
  width: number,
  height: number,
  material: THREE.Material,
  seedOffset: number,
): THREE.Mesh {
  const geo = new THREE.PlaneGeometry(width, height, 28, 8);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i);
    const py = pos.getY(i);
    const t = (px / width + 0.5) * Math.PI * 10 + seedOffset;
    const verticalRelax = 1 - (py / height + 0.5) * 0.15;
    const foldZ = Math.sin(t) * 0.05 * verticalRelax;
    pos.setZ(i, foldZ);
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createRoom(textures: RoomTextures, isSoftwareGl: boolean): RoomHandles {
  const group = new THREE.Group();
  const candleFlames: CandleFlameHandle[] = [];
  const candleMaterials: THREE.MeshBasicMaterial[] = [];
  const candleGlowMaterials: THREE.MeshBasicMaterial[] = [];

  // Calibrated PBR materials
  const oakMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.oakColor,
    bumpMap: textures.oakBump,
    bumpScale: 0.008,
    roughness: 1.0,
    roughnessMap: textures.oakRoughness,
    envMapIntensity: 0.7,
    metalness: 0.0,
  });

  const rugMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.rugColor,
    bumpMap: textures.rugBump,
    bumpScale: 0.014,
    roughness: 0.94,
    metalness: 0.0,
  });

  const plasterMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.plasterColor,
    bumpMap: textures.plasterBump,
    bumpScale: 0.007,
    roughness: 1.0,
    roughnessMap: textures.plasterRoughness,
    metalness: 0.0,
  });

  const sideWallPlasterMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.sideWallColor,
    bumpMap: textures.plasterBump,
    bumpScale: 0.004,
    roughness: 0.92,
    metalness: 0.0,
  });

  const ceilingMaterial = new THREE.MeshStandardMaterial({
    color: 0xb7aa98,
    roughness: 0.92,
    metalness: 0.0,
  });

  const walnutMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.walnutColor,
    bumpMap: textures.walnutBump,
    bumpScale: 0.006,
    roughness: 0.54,
    metalness: 0.04,
  });

  const slatDarkBackingMat = new THREE.MeshStandardMaterial({
    color: 0x160e09,
    roughness: 0.94,
    metalness: 0.0,
  });

  const matteBlackMetal = new THREE.MeshStandardMaterial({
    color: 0x1c1d1f,
    roughness: 0.36,
    metalness: 0.65,
  });

  const ceramicBeigeMat = new THREE.MeshStandardMaterial({
    color: 0xc5b9a8,
    roughness: 0.76,
    metalness: 0.0,
  });

  const ceramicCharcoalMat = new THREE.MeshStandardMaterial({
    color: 0x2a2622,
    roughness: 0.72,
    metalness: 0.05,
  });

  const candleGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xefe7da,
    roughness: 0.14,
    metalness: 0.0,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const waxMat = new THREE.MeshStandardMaterial({
    color: 0xe6d6bc,
    roughness: 0.72,
    metalness: 0.0,
  });

  // 1. FLOOR, WOVEN RUG & SOFT CONTACT SHADOWS
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 7.6), oakMaterial);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, 1.3);
  floor.receiveShadow = true;
  group.add(floor);

  const rug = new THREE.Mesh(new RoundedBoxGeometry(4.15, 0.024, 3.65, 2, 0.008), rugMaterial);
  rug.position.set(-0.15, 0.014, 0.52);
  rug.receiveShadow = true;
  group.add(rug);

  // Soft floor contact shadows under tree & each gift box (placed cleanly at rug level y = 0.0285)
  addContactShadow(group, textures.contactShadow, 0, 0.0282, 0, 2.55, 2.55, 0.34);
  const giftShadowSpots = [
    { x: -0.78, z: 0.48, w: 0.58, d: 0.54, rotY: 0.32 },
    { x: -0.38, z: 0.72, w: 0.52, d: 0.48, rotY: -0.25 },
    { x: 0.08, z: 0.74, w: 0.48, d: 0.46, rotY: 0.14 },
    { x: 0.56, z: 0.56, w: 0.6, d: 0.55, rotY: -0.38 },
    { x: 0.94, z: 0.22, w: 0.54, d: 0.5, rotY: 0.48 },
    { x: -0.98, z: -0.06, w: 0.55, d: 0.52, rotY: 0.62 },
  ];
  giftShadowSpots.forEach((gs) => {
    addContactShadow(group, textures.contactShadow, gs.x, 0.0286, gs.z, gs.w, gs.d, 0.38, gs.rotY);
  });

  // Soft contact shadows under sofa, coffee table, right media console & floating credenza
  addContactShadow(group, textures.contactShadow, -2.94, 0.005, 0.3, 1.48, 2.55, 0.38);
  addContactShadow(group, textures.contactShadow, -2.14, 0.005, -0.14, 1.95, 1.56, 0.34);
  addContactShadow(group, textures.contactShadow, -1.98, 0.005, 2.08, 1.38, 1.34, 0.34);
  addContactShadow(group, textures.contactShadow, -1.92, 0.0285, 2.08, 1.24, 1.2, 0.34);
  addContactShadow(group, textures.contactShadow, 2.74, 0.005, 2.38, 1.08, 1.82, 0.38);
  addContactShadow(group, textures.contactShadow, -0.1, 0.005, -2.06, 6.45, 0.95, 0.28);

  // 2. BACK WALL (z = -2.4)
  // Center béton ciré panel
  const centerWall = new THREE.Mesh(new THREE.BoxGeometry(4.02, 4.1, 0.14), plasterMaterial);
  centerWall.position.set(0, 2.05, -2.47);
  centerWall.receiveShadow = true;
  group.add(centerWall);

  // Baseboard
  const baseboard = new THREE.Mesh(
    new THREE.BoxGeometry(7.2, 0.16, 0.03),
    new THREE.MeshStandardMaterial({ color: 0xafa393, roughness: 0.85 }),
  );
  baseboard.position.set(-0.1, 0.08, -2.385);
  baseboard.receiveShadow = true;
  group.add(baseboard);

  // Left & Right slat backing walls
  const leftSlatBack = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.1, 0.14), slatDarkBackingMat);
  leftSlatBack.position.set(-2.8, 2.05, -2.49);
  leftSlatBack.receiveShadow = true;
  group.add(leftSlatBack);

  const rightSlatBack = new THREE.Mesh(new THREE.BoxGeometry(1.35, 4.1, 0.14), slatDarkBackingMat);
  rightSlatBack.position.set(2.68, 2.05, -2.49);
  rightSlatBack.receiveShadow = true;
  group.add(rightSlatBack);

  // InstancedMesh vertical walnut slats on left and right flanking zones
  const slatSpacing = 0.066;
  const slatPositions: number[] = [];
  for (let sx = -3.44; sx <= -2.04; sx += slatSpacing) {
    slatPositions.push(sx);
  }
  for (let sx = 2.04; sx <= 3.16; sx += slatSpacing) {
    slatPositions.push(sx);
  }

  const slatGeo = new THREE.BoxGeometry(0.03, 3.96, 0.044);
  const slatInstanced = new THREE.InstancedMesh(slatGeo, walnutMaterial, slatPositions.length);
  slatInstanced.castShadow = true;
  slatInstanced.receiveShadow = true;
  const dummy = new THREE.Object3D();
  slatPositions.forEach((sx, idx) => {
    dummy.position.set(sx, 1.98, -2.405);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    slatInstanced.setMatrixAt(idx, dummy.matrix);
  });
  slatInstanced.instanceMatrix.needsUpdate = true;
  slatInstanced.computeBoundingSphere();
  group.add(slatInstanced);

  // Ceiling & Recessed Cove Cornice
  const ceiling = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 7.6), ceilingMaterial);
  ceiling.rotation.x = Math.PI / 2;
  ceiling.position.set(0, 4.05, 1.3);
  ceiling.receiveShadow = true;
  group.add(ceiling);

  const ceilingSoffit = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.16, 6.8), ceilingMaterial);
  ceilingSoffit.position.set(-0.1, 3.97, 1.18);
  ceilingSoffit.receiveShadow = true;
  group.add(ceilingSoffit);

  const coveLedMaterial = new THREE.MeshStandardMaterial({
    color: 0xffd29d,
    emissive: new THREE.Color(0xffd29d),
    emissiveIntensity: 1.15,
    roughness: 0.3,
  });
  const coveLedBar = new THREE.Mesh(new THREE.BoxGeometry(6.74, 0.024, 0.036), coveLedMaterial);
  coveLedBar.position.set(-0.12, 3.935, -2.335);
  group.add(coveLedBar);

  // Soft architectural spotlight beam scallops & ceiling cove wall wash on center concrete panel
  const spotWashMaterial = new THREE.MeshBasicMaterial({
    map: textures.spotWash,
    transparent: true,
    opacity: 0.45,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const spotWashPlane = new THREE.Mesh(new THREE.PlaneGeometry(4.02, 2.35), spotWashMaterial);
  spotWashPlane.position.set(0, 2.8, -2.394);
  spotWashPlane.renderOrder = 1;
  group.add(spotWashPlane);

  // Monumental "DECEMBER 2026" typography plane at z = -2.32
  const wallTextMaterial = new THREE.MeshBasicMaterial({
    map: textures.decemberText,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const wallTextMesh = new THREE.Mesh(new THREE.PlaneGeometry(3.85, 0.96), wallTextMaterial);
  wallTextMesh.position.set(0, 2.48, -2.32);
  wallTextMesh.renderOrder = 1;
  group.add(wallTextMesh);

  // Floating low walnut credenza along the back wall (softened chamfered edges)
  const credenzaGroup = new THREE.Group();
  credenzaGroup.position.set(-0.1, 0.56, -2.14);

  const credenzaBody = new THREE.Mesh(new RoundedBoxGeometry(6.1, 0.38, 0.44, 3, 0.015), walnutMaterial);
  credenzaBody.castShadow = true;
  credenzaBody.receiveShadow = true;
  credenzaGroup.add(credenzaBody);

  for (let i = -2; i <= 2; i++) {
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.34, 0.01), slatDarkBackingMat);
    seam.position.set(i * 1.02, 0, 0.221);
    credenzaGroup.add(seam);
  }
  group.add(credenzaGroup);

  // Credenza decor (left books + dark bowl, right vase + dried branches + 2 candles)
  const credenzaBook1 = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.04, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x35322e, roughness: 0.85 }),
  );
  credenzaBook1.position.set(-2.55, 0.77, -2.12);
  credenzaBook1.castShadow = true;
  group.add(credenzaBook1);

  const credenzaBook2 = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.035, 0.21), ceramicBeigeMat);
  credenzaBook2.position.set(-2.54, 0.808, -2.12);
  credenzaBook2.rotation.y = 0.08;
  credenzaBook2.castShadow = true;
  group.add(credenzaBook2);

  const credenzaBowl = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.09, 0.0),
        new THREE.Vector2(0.16, 0.065),
        new THREE.Vector2(0.15, 0.08),
        new THREE.Vector2(0.08, 0.02),
        new THREE.Vector2(0.0, 0.018),
      ],
      22,
    ),
    new THREE.MeshStandardMaterial({ color: 0x5c4734, roughness: 0.55, metalness: 0.15 }),
  );
  credenzaBowl.position.set(-1.95, 0.75, -2.12);
  credenzaBowl.castShadow = true;
  group.add(credenzaBowl);

  // Right credenza vase + dried botanical twigs + candles
  const rightVase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.075, 0.0),
        new THREE.Vector2(0.115, 0.12),
        new THREE.Vector2(0.095, 0.24),
        new THREE.Vector2(0.045, 0.30),
        new THREE.Vector2(0.052, 0.33),
        new THREE.Vector2(0.042, 0.33),
      ],
      22,
    ),
    ceramicBeigeMat,
  );
  rightVase.position.set(2.58, 0.75, -2.12);
  rightVase.castShadow = true;
  group.add(rightVase);

  const twigMat = new THREE.MeshStandardMaterial({ color: 0x453629, roughness: 0.9 });
  for (let t = 0; t < 7; t++) {
    const angle = (t / 7) * Math.PI * 2;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.58, 1.04, -2.12),
      new THREE.Vector3(2.58 + Math.cos(angle) * 0.11, 1.24 + (t % 3) * 0.05, -2.12 + Math.sin(angle) * 0.08),
      new THREE.Vector3(2.58 + Math.cos(angle) * 0.22, 1.42 + (t % 2) * 0.08, -2.12 + Math.sin(angle) * 0.14),
    ]);
    const twig = new THREE.Mesh(new THREE.TubeGeometry(curve, 8, 0.005, 5, false), twigMat);
    group.add(twig);
  }

  group.add(
    createVotiveCandle(
      2.24,
      0.75,
      -2.08,
      0.048,
      0.13,
      0.4,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  group.add(
    createVotiveCandle(
      2.37,
      0.75,
      -2.04,
      0.04,
      0.095,
      1.9,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );

  // Two Floating Walnut Shelves on left back wall
  const shelfHeights = [1.48, 2.15];
  shelfHeights.forEach((sy) => {
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(1.58, 0.046, 0.28, 2, 0.01), walnutMaterial);
    shelf.position.set(-1.95, sy, -2.25);
    shelf.castShadow = true;
    shelf.receiveShadow = true;
    group.add(shelf);
  });

  // Top shelf items
  const topShelfVase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.06, 0),
        new THREE.Vector2(0.095, 0.11),
        new THREE.Vector2(0.042, 0.22),
        new THREE.Vector2(0.048, 0.24),
      ],
      20,
    ),
    ceramicBeigeMat,
  );
  topShelfVase.position.set(-2.44, 2.173, -2.24);
  topShelfVase.castShadow = true;
  group.add(topShelfVase);

  const topShelfBowl = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.05, 0),
        new THREE.Vector2(0.11, 0.085),
        new THREE.Vector2(0.1, 0.095),
      ],
      20,
    ),
    ceramicBeigeMat,
  );
  topShelfBowl.position.set(-2.16, 2.173, -2.24);
  topShelfBowl.castShadow = true;
  group.add(topShelfBowl);

  group.add(
    createVotiveCandle(
      -1.56,
      2.173,
      -2.22,
      0.036,
      0.095,
      0.8,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  group.add(
    createVotiveCandle(
      -1.42,
      2.173,
      -2.22,
      0.032,
      0.08,
      2.4,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );

  // Bottom shelf items (books + ceramic vase + candles)
  const bookColors = [0xc2b6a4, 0x363330, 0x7d6d5b, 0xd4cbbd];
  bookColors.forEach((col, i) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.24 - i * 0.012, 0.18),
      new THREE.MeshStandardMaterial({ color: col, roughness: 0.82 }),
    );
    b.position.set(-2.58 + i * 0.045, 1.503 + (0.24 - i * 0.012) / 2, -2.24);
    b.castShadow = true;
    group.add(b);
  });

  const midShelfVase = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.05, 0),
        new THREE.Vector2(0.078, 0.1),
        new THREE.Vector2(0.036, 0.19),
      ],
      18,
    ),
    ceramicBeigeMat,
  );
  midShelfVase.position.set(-2.3, 1.503, -2.24);
  midShelfVase.castShadow = true;
  group.add(midShelfVase);

  const flatBook = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.042, 0.21), ceramicBeigeMat);
  flatBook.position.set(-1.95, 1.524, -2.23);
  flatBook.castShadow = true;
  group.add(flatBook);

  group.add(
    createVotiveCandle(
      -1.56,
      1.503,
      -2.22,
      0.036,
      0.092,
      1.2,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  group.add(
    createVotiveCandle(
      -1.4,
      1.503,
      -2.22,
      0.034,
      0.088,
      3.1,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );

  // Small dark pot on credenza under shelves
  const leftCredenzaPot = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, 0),
        new THREE.Vector2(0.055, 0),
        new THREE.Vector2(0.09, 0.09),
        new THREE.Vector2(0.05, 0.16),
      ],
      18,
    ),
    ceramicCharcoalMat,
  );
  leftCredenzaPot.position.set(-2.54, 0.826, -2.12);
  leftCredenzaPot.castShadow = true;
  group.add(leftCredenzaPot);

  // 3. LEFT WALL + CORNER PLANT + OLIVE VELVET L-SECTIONAL SOFA + COFFEE TABLE
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.16, 4.1, 7.6), sideWallPlasterMaterial);
  leftWall.position.set(-3.55, 2.05, 1.3);
  leftWall.receiveShadow = true;
  group.add(leftWall);

  // Corner indoor broad-leaf plant behind sofa
  const plantGroup = new THREE.Group();
  plantGroup.position.set(-3.12, 0, -1.62);
  const planter = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.15, 0.44, 20), ceramicCharcoalMat);
  planter.position.y = 0.22;
  planter.castShadow = true;
  plantGroup.add(planter);

  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x24381e,
    roughness: 0.62,
    side: THREE.DoubleSide,
  });
  for (let l = 0; l < 8; l++) {
    const angle = (l / 8) * Math.PI * 2 + 0.3;
    const h = 0.92 + (l % 3) * 0.26;
    const spread = 0.32 + (l % 2) * 0.16;
    const stemCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.4, 0),
      new THREE.Vector3(Math.cos(angle) * spread * 0.4, h * 0.8, Math.sin(angle) * spread * 0.4),
      new THREE.Vector3(Math.cos(angle) * spread, h, Math.sin(angle) * spread),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(stemCurve, 6, 0.011, 5, false), leafMat);
    plantGroup.add(stem);

    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 8), leafMat);
    blade.scale.set(0.52, 1.75, 0.14);
    blade.position.set(
      Math.cos(angle) * (spread + 0.11),
      h + 0.11,
      Math.sin(angle) * (spread + 0.11),
    );
    blade.rotation.set(0.55 * Math.sin(angle), -angle, -0.55 * Math.cos(angle));
    blade.castShadow = true;
    plantGroup.add(blade);
  }
  group.add(plantGroup);

  // Olive Green Velvet L-Sectional Sofa (#35422D with RoundedBoxGeometry chamfer 0.06–0.09)
  const sofaGroup = new THREE.Group();
  const velvetOliveMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    map: textures.velvetColor,
    bumpMap: textures.velvetBump,
    bumpScale: 0.006,
    roughness: 0.92,
    metalness: 0.0,
    sheen: 0.65,
    sheenRoughness: 0.72,
    sheenColor: new THREE.Color(0x5c6d4d),
  });

  // Inset shadow plinth under sofa (tucked cleanly underneath)
  const sofaPlinthMain = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.07, 1.88), matteBlackMetal);
  sofaPlinthMain.position.set(-2.96, 0.035, 0.3);
  sofaGroup.add(sofaPlinthMain);

  const sofaPlinthChaise = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.07, 0.95), matteBlackMetal);
  sofaPlinthChaise.position.set(-2.55, 0.035, -0.15);
  sofaGroup.add(sofaPlinthChaise);

  // Softly rounded sofa bases & cushions
  const mainSeatBase = new THREE.Mesh(new RoundedBoxGeometry(1.06, 0.24, 2.15, 4, 0.06), velvetOliveMat);
  mainSeatBase.position.set(-2.94, 0.19, 0.3);
  mainSeatBase.castShadow = true;
  mainSeatBase.receiveShadow = true;
  sofaGroup.add(mainSeatBase);

  const chaiseBase = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.24, 1.24, 4, 0.06), velvetOliveMat);
  chaiseBase.position.set(-2.06, 0.19, -0.14);
  chaiseBase.castShadow = true;
  chaiseBase.receiveShadow = true;
  sofaGroup.add(chaiseBase);

  const seatCushion1 = new THREE.Mesh(new RoundedBoxGeometry(0.96, 0.18, 1.02, 4, 0.075), velvetOliveMat);
  seatCushion1.position.set(-2.86, 0.38, 0.84);
  seatCushion1.castShadow = true;
  seatCushion1.receiveShadow = true;
  sofaGroup.add(seatCushion1);

  const chaiseCushion = new THREE.Mesh(new RoundedBoxGeometry(1.78, 0.18, 1.18, 4, 0.075), velvetOliveMat);
  chaiseCushion.position.set(-2.38, 0.38, -0.14);
  chaiseCushion.castShadow = true;
  chaiseCushion.receiveShadow = true;
  sofaGroup.add(chaiseCushion);

  // Rounded armrests & backrests
  const frontArmRest = new THREE.Mesh(new RoundedBoxGeometry(0.98, 0.34, 0.22, 4, 0.075), velvetOliveMat);
  frontArmRest.position.set(-2.92, 0.44, 1.28);
  frontArmRest.castShadow = true;
  frontArmRest.receiveShadow = true;
  sofaGroup.add(frontArmRest);

  const backRestSide = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.62, 2.16, 4, 0.07), velvetOliveMat);
  backRestSide.position.set(-3.36, 0.48, 0.3);
  backRestSide.castShadow = true;
  backRestSide.receiveShadow = true;
  sofaGroup.add(backRestSide);

  const backRestRear = new THREE.Mesh(new RoundedBoxGeometry(2.04, 0.62, 0.26, 4, 0.07), velvetOliveMat);
  backRestRear.position.set(-2.46, 0.48, -0.66);
  backRestRear.castShadow = true;
  backRestRear.receiveShadow = true;
  sofaGroup.add(backRestRear);

  // Plush rounded backrest cushions
  const backPillow1 = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.42, 0.88, 4, 0.085), velvetOliveMat);
  backPillow1.position.set(-3.16, 0.62, 0.68);
  backPillow1.rotation.z = -0.12;
  backPillow1.castShadow = true;
  sofaGroup.add(backPillow1);

  const backPillow2 = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.42, 0.22, 4, 0.085), velvetOliveMat);
  backPillow2.position.set(-2.68, 0.62, -0.46);
  backPillow2.rotation.x = 0.12;
  backPillow2.castShadow = true;
  sofaGroup.add(backPillow2);

  // Linen throw pillows (oatmeal + deep taupe)
  const oatmealPillowMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.linenColor,
    roughness: 0.9,
  });
  const taupePillowMat = new THREE.MeshStandardMaterial({
    color: 0x3e342b,
    roughness: 0.92,
  });

  const throwPillow1 = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.4, 0.15, 4, 0.065), oatmealPillowMat);
  throwPillow1.position.set(-2.92, 0.62, -0.34);
  throwPillow1.rotation.set(0.24, 0.55, -0.08);
  throwPillow1.castShadow = true;
  sofaGroup.add(throwPillow1);

  const throwPillow2 = new THREE.Mesh(new RoundedBoxGeometry(0.36, 0.36, 0.14, 4, 0.06), taupePillowMat);
  throwPillow2.position.set(-2.54, 0.6, -0.39);
  throwPillow2.rotation.set(0.2, 0.15, 0.06);
  throwPillow2.castShadow = true;
  sofaGroup.add(throwPillow2);

  // Draped knitted throw blanket over chaise edge
  const throwMat = new THREE.MeshStandardMaterial({
    color: 0xe8dfd0,
    map: textures.linenColor,
    bumpMap: textures.linenColor,
    bumpScale: 0.008,
    roughness: 0.94,
  });
  const throwBlanket = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.05, 1.02, 3, 0.022), throwMat);
  throwBlanket.position.set(-1.98, 0.482, -0.02);
  throwBlanket.rotation.y = 0.12;
  throwBlanket.castShadow = true;
  sofaGroup.add(throwBlanket);

  const throwDrape = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.32, 0.055, 3, 0.022), throwMat);
  throwDrape.position.set(-1.98, 0.335, 0.485);
  throwDrape.rotation.y = 0.12;
  throwDrape.castShadow = true;
  sofaGroup.add(throwDrape);

  group.add(sofaGroup);

  // Foreground Left Walnut Square Coffee Table (chamfered 0.015) + 2 Lit Glass Candles
  const coffeeTable = new THREE.Group();
  coffeeTable.position.set(-1.98, 0, 2.08);

  const tableTop = new THREE.Mesh(new RoundedBoxGeometry(1.08, 0.055, 1.04, 3, 0.015), walnutMaterial);
  tableTop.position.y = 0.34;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  coffeeTable.add(tableTop);

  const tablePlinth = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.31, 0.8, 3, 0.015), walnutMaterial);
  tablePlinth.position.y = 0.155;
  tablePlinth.castShadow = true;
  tablePlinth.receiveShadow = true;
  coffeeTable.add(tablePlinth);

  coffeeTable.add(
    createVotiveCandle(
      -0.14,
      0.368,
      -0.14,
      0.055,
      0.135,
      0.2,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  coffeeTable.add(
    createVotiveCandle(
      0.02,
      0.368,
      -0.04,
      0.046,
      0.105,
      2.1,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  group.add(coffeeTable);

  // 4. RIGHT SIDE: WINDOW WALL (x = +3.24), MATTE BLACK FRAME, LINEN CURTAINS, WINTER EXTERIOR & RIGHT CONSOLE
  const rightWallX = 3.24;
  const rightPierBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 1.38), sideWallPlasterMaterial);
  rightPierBack.position.set(rightWallX, 2.05, -1.78);
  rightPierBack.receiveShadow = true;
  group.add(rightPierBack);

  const rightPierFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 4.1, 2.75), sideWallPlasterMaterial);
  rightPierFront.position.set(rightWallX, 2.05, 3.35);
  rightPierFront.receiveShadow = true;
  group.add(rightPierFront);

  const rightLintel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.44, 3.15), sideWallPlasterMaterial);
  rightLintel.position.set(rightWallX, 3.88, 0.45);
  rightLintel.receiveShadow = true;
  group.add(rightLintel);

  const rightSill = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 3.15), matteBlackMetal);
  rightSill.position.set(rightWallX, 0.04, 0.45);
  group.add(rightSill);

  // Matte black window frame & vertical mullions
  const frameTop = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.07, 3.12), matteBlackMetal);
  frameTop.position.set(rightWallX, 3.63, 0.45);
  group.add(frameTop);

  const frameBackJamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.62, 0.07), matteBlackMetal);
  frameBackJamb.position.set(rightWallX, 1.84, -1.08);
  group.add(frameBackJamb);

  const frameFrontJamb = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.62, 0.07), matteBlackMetal);
  frameFrontJamb.position.set(rightWallX, 1.84, 1.98);
  group.add(frameFrontJamb);

  [-0.08, 0.96].forEach((mz) => {
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.08, 3.6, 0.05), matteBlackMetal);
    mullion.position.set(rightWallX, 1.84, mz);
    mullion.castShadow = true;
    group.add(mullion);
  });

  // Subtle window glass pane
  const windowGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(3.04, 3.54),
    new THREE.MeshPhysicalMaterial({
      color: 0xeaf2fa,
      roughness: 0.08,
      metalness: 0.05,
      transparent: true,
      opacity: isSoftwareGl ? 0.12 : 0.14,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
  );
  windowGlass.rotation.y = -Math.PI / 2;
  windowGlass.position.set(rightWallX + 0.01, 1.84, 0.45);
  windowGlass.renderOrder = 3;
  group.add(windowGlass);

  // Flanking Semi-Translucent Linen Curtains
  const curtainMatLeft = new THREE.MeshPhysicalMaterial({
    color: 0xcabfaa,
    map: textures.linenColor,
    roughness: 0.9,
    metalness: 0.0,
    transparent: true,
    opacity: 0.93,
    sheen: 0.25,
    side: THREE.DoubleSide,
  });
  const curtainMatRight = curtainMatLeft.clone();

  const backCurtain = createPleatedCurtainMesh(0.98, 3.96, curtainMatLeft, 0.2);
  backCurtain.rotation.y = -Math.PI / 2;
  backCurtain.position.set(3.04, 1.99, -1.32);
  group.add(backCurtain);

  const frontCurtain = createPleatedCurtainMesh(1.05, 3.96, curtainMatRight, 1.7);
  frontCurtain.rotation.y = -Math.PI / 2;
  frontCurtain.position.set(3.04, 1.99, 2.2);
  group.add(frontCurtain);

  // Exterior Winter Backdrop Plane + Snow Trees outside window
  const exteriorSkyMaterial = new THREE.MeshBasicMaterial({
    color: 0xdce4ec,
  });
  const exteriorSkyPlane = new THREE.Mesh(new THREE.PlaneGeometry(11.0, 7.5), exteriorSkyMaterial);
  exteriorSkyPlane.rotation.y = -Math.PI / 2;
  exteriorSkyPlane.position.set(6.8, 2.4, 0.45);
  group.add(exteriorSkyPlane);

  const exteriorFoliageMaterial = new THREE.MeshBasicMaterial({
    map: textures.winterFoliage,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  });
  const exteriorFoliagePlane = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 5.2), exteriorFoliageMaterial);
  exteriorFoliagePlane.rotation.y = -Math.PI / 2;
  exteriorFoliagePlane.position.set(4.95, 2.2, 0.45);
  group.add(exteriorFoliagePlane);

  // Foreground Right Low Walnut Media Console (chamfered 0.015) + 3 Glass Candles + Wall TV edge
  const rightConsole = new THREE.Group();
  rightConsole.position.set(2.74, 0, 2.38);

  const consoleBody = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.52, 1.45, 3, 0.015), walnutMaterial);
  consoleBody.position.y = 0.26;
  consoleBody.castShadow = true;
  consoleBody.receiveShadow = true;
  rightConsole.add(consoleBody);

  rightConsole.add(
    createVotiveCandle(
      -0.13,
      0.52,
      -0.36,
      0.05,
      0.155,
      0.9,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  rightConsole.add(
    createVotiveCandle(
      -0.02,
      0.52,
      -0.2,
      0.042,
      0.105,
      2.7,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  rightConsole.add(
    createVotiveCandle(
      -0.15,
      0.52,
      -0.12,
      0.038,
      0.088,
      4.1,
      candleGlassMat,
      waxMat,
      textures.radialGlow,
      candleFlames,
      candleMaterials,
      candleGlowMaterials,
    ),
  );
  group.add(rightConsole);

  // Subtle dark wall-mounted TV frame on right foreground wall
  const tvFrame = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.9, 1.35), matteBlackMetal);
  tvFrame.position.set(3.14, 1.42, 2.65);
  group.add(tvFrame);

  return {
    group,
    coveLedMaterial,
    spotWashMaterial,
    wallTextMaterial,
    exteriorSkyMaterial,
    exteriorFoliageMaterial,
    candleFlames,
    candleMaterials,
    candleGlowMaterials,
    curtainMaterials: [curtainMatLeft, curtainMatRight],
  };
}
