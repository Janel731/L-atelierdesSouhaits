import * as THREE from 'three';
import { TOTAL_ORNAMENT_SLOTS } from './lightingPresets';
import {
  type OrnamentCollectionId,
  type OrnamentTypeId,
  evaluateOrnamentSpring,
  generateRibbonSpiralPoints,
  getRibbonColorForCollection,
  planAutoDecorations,
  treeCollisionRadiusAtY,
} from './ornamentCatalog';

interface PlacedOrnamentRecord {
  id: number;
  typeId: OrnamentTypeId;
  pivotGroup: THREE.Group;
  ageSeconds: number;
  phaseSeed: number;
}

export interface OrnamentsManager {
  group: THREE.Group;
  collisionCone: THREE.Mesh;
  placedGroup: THREE.Group;
  placeOrnament: (typeId: OrnamentTypeId, worldPoint: THREE.Vector3, delaySeconds?: number) => boolean;
  removeOrnamentObject: (hitObject: THREE.Object3D) => boolean;
  undoLast: () => boolean;
  clearAll: () => void;
  autoDecorate: (collectionId: OrnamentCollectionId, branchTips: ReadonlyArray<THREE.Vector3>) => number;
  setGhostPreview: (typeId: OrnamentTypeId, worldPoint: THREE.Vector3 | null) => void;
  setRibbonVisible: (visible: boolean) => void;
  setActiveCollection: (collectionId: OrnamentCollectionId) => void;
  getPlacedCount: () => number;
  update: (deltaSeconds: number, reducedMotion: boolean) => boolean;
  dispose: () => void;
}

function createBowTailGeometry(sideSign: number): THREE.TubeGeometry {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.032, 0.008),
    new THREE.Vector3(sideSign * 0.034, -0.095, 0.022),
    new THREE.Vector3(sideSign * 0.062, -0.16, 0.012),
    new THREE.Vector3(sideSign * 0.076, -0.215, -0.004),
  ]);
  const geo = new THREE.TubeGeometry(curve, 14, 0.017, 7, false);
  geo.scale(1.36, 1, 0.36);
  return geo;
}

function createOrganzaRibbonGeometry(): THREE.BufferGeometry {
  const spiralPoints = generateRibbonSpiralPoints(4, 160);
  const curve = new THREE.CatmullRomCurve3(spiralPoints);
  const samples = 260;
  const pts = curve.getSpacedPoints(samples);

  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  // Total band width = 0.10m (in [0.09, 0.11])
  const halfWidth = 0.05;
  const _radial = new THREE.Vector3();
  const _tangent = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _stripDir = new THREE.Vector3();
  const _norm = new THREE.Vector3();

  for (let i = 0; i <= samples; i++) {
    const t = i / samples;
    const p = pts[i];
    const pPrev = pts[Math.max(0, i - 1)];
    const pNext = pts[Math.min(samples, i + 1)];
    _tangent.subVectors(pNext, pPrev).normalize();

    _radial.set(p.x, 0, p.z).normalize();
    // Face ribbon primarily outward toward the room with a gentle silk wave
    const tilt = 0.22 + Math.sin(t * Math.PI * 16) * 0.1;
    _stripDir.copy(_up).lerp(_radial, tilt).normalize();

    _norm.crossVectors(_tangent, _stripDir).normalize();

    // Taper smoothly at very bottom & top ends
    const endTaper = Math.min(1, Math.min(t * 14, (1 - t) * 14));
    const hw = halfWidth * (0.3 + 0.7 * endTaper);

    const topX = p.x + _stripDir.x * hw;
    const topY = p.y + _stripDir.y * hw;
    const topZ = p.z + _stripDir.z * hw;

    const botX = p.x - _stripDir.x * hw;
    const botY = p.y - _stripDir.y * hw;
    const botZ = p.z - _stripDir.z * hw;

    positions.push(topX, topY, topZ, botX, botY, botZ);
    normals.push(_norm.x, _norm.y, _norm.z, _norm.x, _norm.y, _norm.z);
    uvs.push(t * 16, 1, t * 16, 0);

    if (i < samples) {
      const base = i * 2;
      indices.push(base, base + 2, base + 1);
      indices.push(base + 1, base + 2, base + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  return geo;
}

export function createOrnamentsManager(
  isSoftwareGl: boolean,
  onCountChange?: (count: number) => void,
): OrnamentsManager {
  const group = new THREE.Group();
  const placedGroup = new THREE.Group();
  group.add(placedGroup);

  // Invisible raycast collision cone matching Nordmann silhouette
  const conePoints: THREE.Vector2[] = [];
  const coneSteps = 18;
  for (let i = 0; i <= coneSteps; i++) {
    const y = 0.28 + (i / coneSteps) * 2.4;
    conePoints.push(new THREE.Vector2(treeCollisionRadiusAtY(y), y));
  }
  conePoints.push(new THREE.Vector2(0.005, 2.7));
  const collisionGeo = new THREE.LatheGeometry(conePoints, 24);
  const collisionMat = new THREE.MeshBasicMaterial({ visible: false });
  const collisionCone = new THREE.Mesh(collisionGeo, collisionMat);
  collisionCone.visible = false;
  group.add(collisionCone);

  // Shared Geometries (generous camera-readable proportions)
  const hookGeo = new THREE.TorusGeometry(0.014, 0.003, 8, 14);
  const capGeo = new THREE.CylinderGeometry(0.017, 0.022, 0.025, 12);
  const baubleGeo = new THREE.SphereGeometry(0.084, 24, 20);
  const bowLoopGeo = new THREE.TorusGeometry(0.052, 0.021, 12, 22);
  const bowKnotGeo = new THREE.SphereGeometry(0.026, 14, 12);
  const bowTailLeftGeo = createBowTailGeometry(-1);
  const bowTailRightGeo = createBowTailGeometry(1);
  const pendantBodyGeo = new THREE.OctahedronGeometry(0.058, 0);
  pendantBodyGeo.scale(0.76, 1.56, 0.76);
  const pendantTipGeo = new THREE.SphereGeometry(0.011, 10, 8);
  const flakeArmGeo = new THREE.BoxGeometry(0.18, 0.013, 0.009);
  const flakeTickGeo = new THREE.BoxGeometry(0.052, 0.01, 0.009);
  const flakeHubGeo = new THREE.OctahedronGeometry(0.021, 0);

  const sharedGeos: THREE.BufferGeometry[] = [
    collisionGeo,
    hookGeo,
    capGeo,
    baubleGeo,
    bowLoopGeo,
    bowKnotGeo,
    bowTailLeftGeo,
    bowTailRightGeo,
    pendantBodyGeo,
    pendantTipGeo,
    flakeArmGeo,
    flakeTickGeo,
    flakeHubGeo,
  ];

  // Shared PBR Materials reacting to RoomEnvironment
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xdcb97b,
    metalness: 0.9,
    roughness: 0.22,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xdcb97b),
    emissiveIntensity: 0.12,
  });

  const goldBaubleMat = new THREE.MeshStandardMaterial({
    color: 0xdcb97b,
    metalness: 0.85,
    roughness: 0.23,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xd8b67a),
    emissiveIntensity: 0.06,
  });

  const crimsonBaubleMat = new THREE.MeshStandardMaterial({
    color: 0x8f1527,
    metalness: 0.35,
    roughness: 0.18,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0x7a1422),
    emissiveIntensity: 0.06,
  });

  const burgundyVelvetMat = new THREE.MeshPhysicalMaterial({
    color: 0x7a1022,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.92,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(0xc9455b),
    emissive: new THREE.Color(0x4a0914),
    emissiveIntensity: 0.1,
  });

  const porcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf6f1e9,
    roughness: 0.72,
    metalness: 0.05,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xf4efe6),
    emissiveIntensity: 0.06,
  });

  const champagneGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8d6b6,
    metalness: 0.5,
    roughness: 0.15,
    transparent: true,
    opacity: 0.9,
    clearcoat: 0.65,
    clearcoatRoughness: 0.12,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xe5d3b3),
    emissiveIntensity: 0.06,
  });

  const ivoryRibbonMat = new THREE.MeshPhysicalMaterial({
    color: 0xf5efe4,
    roughness: 0.62,
    metalness: 0.04,
    sheen: 0.68,
    sheenRoughness: 0.45,
    sheenColor: new THREE.Color(0xffffff),
    emissive: new THREE.Color(0xded5c5),
    emissiveIntensity: 0.08,
  });

  const frostFlakeMat = new THREE.MeshStandardMaterial({
    color: 0xe2eaf2,
    metalness: 0.82,
    roughness: 0.22,
    envMapIntensity: 1.4,
    emissive: new THREE.Color(0xcfdbe8),
    emissiveIntensity: 0.12,
  });

  const ghostMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe6,
    emissive: new THREE.Color(0xd8b67a),
    emissiveIntensity: 0.45,
    roughness: 0.4,
    metalness: 0.2,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
  });

  const sharedMats: THREE.Material[] = [
    collisionMat,
    brassMat,
    goldBaubleMat,
    crimsonBaubleMat,
    burgundyVelvetMat,
    porcelainMat,
    champagneGlassMat,
    ivoryRibbonMat,
    frostFlakeMat,
    ghostMat,
  ];

  function buildOrnamentVisual(typeId: OrnamentTypeId, isGhost: boolean): THREE.Group {
    const visual = new THREE.Group();

    const hook = new THREE.Mesh(hookGeo, isGhost ? ghostMat : brassMat);
    hook.position.y = -0.008;
    visual.add(hook);

    const applyShadow = (mesh: THREE.Mesh) => {
      if (!isGhost && !isSoftwareGl) {
        mesh.castShadow = true;
      }
      mesh.receiveShadow = !isGhost;
    };

    if (typeId === 'bauble-gold' || typeId === 'bauble-crimson' || typeId === 'bauble-porcelain' || typeId === 'bauble-champagne') {
      const cap = new THREE.Mesh(capGeo, isGhost ? ghostMat : brassMat);
      cap.position.y = -0.032;
      visual.add(cap);

      const matMap = {
        'bauble-gold': goldBaubleMat,
        'bauble-crimson': crimsonBaubleMat,
        'bauble-porcelain': porcelainMat,
        'bauble-champagne': champagneGlassMat,
      };
      const sphere = new THREE.Mesh(baubleGeo, isGhost ? ghostMat : matMap[typeId]);
      sphere.position.y = -0.118;
      applyShadow(sphere);
      visual.add(sphere);
      return visual;
    }

    if (typeId === 'bow-burgundy' || typeId === 'bow-ivory') {
      const mat = isGhost ? ghostMat : typeId === 'bow-burgundy' ? burgundyVelvetMat : ivoryRibbonMat;

      const leftLoop = new THREE.Mesh(bowLoopGeo, mat);
      leftLoop.position.set(-0.056, -0.048, 0.015);
      leftLoop.rotation.set(0.16, 0.24, 0.2);
      leftLoop.scale.set(1.28, 0.84, 0.7);
      applyShadow(leftLoop);
      visual.add(leftLoop);

      const rightLoop = new THREE.Mesh(bowLoopGeo, mat);
      rightLoop.position.set(0.056, -0.048, 0.015);
      rightLoop.rotation.set(0.16, -0.24, -0.2);
      rightLoop.scale.set(1.28, 0.84, 0.7);
      applyShadow(rightLoop);
      visual.add(rightLoop);

      const knot = new THREE.Mesh(bowKnotGeo, mat);
      knot.position.set(0, -0.048, 0.022);
      knot.scale.set(1.1, 0.94, 0.92);
      applyShadow(knot);
      visual.add(knot);

      const tailL = new THREE.Mesh(bowTailLeftGeo, mat);
      tailL.position.y = -0.018;
      applyShadow(tailL);
      visual.add(tailL);

      const tailR = new THREE.Mesh(bowTailRightGeo, mat);
      tailR.position.y = -0.018;
      applyShadow(tailR);
      visual.add(tailR);

      return visual;
    }

    if (typeId === 'pendant-brass') {
      const mat = isGhost ? ghostMat : brassMat;
      const cap = new THREE.Mesh(capGeo, mat);
      cap.position.y = -0.03;
      visual.add(cap);

      const drop = new THREE.Mesh(pendantBodyGeo, mat);
      drop.position.y = -0.122;
      applyShadow(drop);
      visual.add(drop);

      const tip = new THREE.Mesh(pendantTipGeo, mat);
      tip.position.y = -0.215;
      visual.add(tip);
      return visual;
    }

    // 'flake-frost' (6-branched crystalline star, ~0.20m height facing outward)
    const mat = isGhost ? ghostMat : frostFlakeMat;
    const flakeGroup = new THREE.Group();
    flakeGroup.position.y = -0.105;

    for (let i = 0; i < 3; i++) {
      const arm = new THREE.Mesh(flakeArmGeo, mat);
      arm.rotation.z = (i * Math.PI) / 3;
      applyShadow(arm);
      flakeGroup.add(arm);

      for (const dir of [-1, 1] as const) {
        const armAngle = (i * Math.PI) / 3 + (dir < 0 ? Math.PI : 0);
        const rMid = 0.058;
        const cx = Math.cos(armAngle) * rMid;
        const cy = Math.sin(armAngle) * rMid;

        for (const side of [-1, 1] as const) {
          const tick = new THREE.Mesh(flakeTickGeo, mat);
          tick.position.set(cx, cy, 0);
          tick.rotation.z = armAngle + side * 0.72;
          flakeGroup.add(tick);
        }
      }
    }

    const hub = new THREE.Mesh(flakeHubGeo, isGhost ? ghostMat : brassMat);
    flakeGroup.add(hub);
    visual.add(flakeGroup);
    return visual;
  }

  // Translucent ghost preview container
  const ghostContainer = new THREE.Group();
  ghostContainer.visible = false;
  group.add(ghostContainer);
  let currentGhostType: OrnamentTypeId | null = null;
  let ghostVisual: THREE.Group | null = null;

  // Organza Spiral Ribbon (#EBD3A7 silky champagne gold)
  const ribbonGeo = createOrganzaRibbonGeometry();
  sharedGeos.push(ribbonGeo);
  const ribbonMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(0xebd3a7),
    emissive: new THREE.Color(0xc9a66b),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.15,
    sheen: 0.92,
    sheenRoughness: 0.35,
    sheenColor: new THREE.Color(0xfff4da),
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  sharedMats.push(ribbonMat);

  const ribbonMesh = new THREE.Mesh(ribbonGeo, ribbonMat);
  ribbonMesh.visible = false;
  ribbonMesh.renderOrder = 2;
  group.add(ribbonMesh);

  let ribbonTargetOpacity = 0;
  const ribbonTargetColor = new THREE.Color(getRibbonColorForCollection('velvet-gold'));

  let nextId = 1;
  const records: PlacedOrnamentRecord[] = [];

  const notifyCount = () => {
    onCountChange?.(records.length);
  };

  function orientPivotOutward(pivot: THREE.Group, pos: THREE.Vector3) {
    pivot.position.copy(pos);
    const yaw = Math.atan2(pos.x, pos.z);
    pivot.rotation.set(0, yaw, 0);
  }

  function placeOrnament(
    typeId: OrnamentTypeId,
    worldPoint: THREE.Vector3,
    delaySeconds = 0,
  ): boolean {
    if (records.length >= TOTAL_ORNAMENT_SLOTS) {
      return false;
    }
    const id = nextId++;
    const pivotGroup = new THREE.Group();
    pivotGroup.userData.ornamentId = id;

    orientPivotOutward(pivotGroup, worldPoint);

    const springInner = new THREE.Group();
    const visual = buildOrnamentVisual(typeId, false);
    springInner.add(visual);
    springInner.scale.setScalar(delaySeconds > 0 ? 0.001 : 0.01);
    pivotGroup.add(springInner);

    placedGroup.add(pivotGroup);

    records.push({
      id,
      typeId,
      pivotGroup,
      ageSeconds: -delaySeconds,
      phaseSeed: (id * 1.618) % (Math.PI * 2),
    });

    notifyCount();
    return true;
  }

  function findOrnamentIdFromObject(obj: THREE.Object3D | null): number | null {
    let curr: THREE.Object3D | null = obj;
    while (curr && curr !== placedGroup) {
      if (typeof curr.userData.ornamentId === 'number') {
        return curr.userData.ornamentId;
      }
      curr = curr.parent;
    }
    return null;
  }

  function removeOrnamentObject(hitObject: THREE.Object3D): boolean {
    const id = findOrnamentIdFromObject(hitObject);
    if (id === null) return false;
    const idx = records.findIndex((r) => r.id === id);
    if (idx === -1) return false;
    const [removed] = records.splice(idx, 1);
    placedGroup.remove(removed.pivotGroup);
    notifyCount();
    return true;
  }

  function undoLast(): boolean {
    const last = records.pop();
    if (!last) return false;
    placedGroup.remove(last.pivotGroup);
    notifyCount();
    return true;
  }

  function clearAll() {
    if (records.length === 0) return;
    while (records.length > 0) {
      const rec = records.pop()!;
      placedGroup.remove(rec.pivotGroup);
    }
    notifyCount();
  }

  function autoDecorate(
    collectionId: OrnamentCollectionId,
    branchTips: ReadonlyArray<THREE.Vector3>,
  ): number {
    clearAll();
    const plan = planAutoDecorations(branchTips, collectionId, 15);
    for (const item of plan) {
      placeOrnament(item.typeId, item.position, item.delaySeconds);
    }
    return plan.length;
  }

  function setGhostPreview(typeId: OrnamentTypeId, worldPoint: THREE.Vector3 | null) {
    if (!worldPoint || records.length >= TOTAL_ORNAMENT_SLOTS) {
      ghostContainer.visible = false;
      return;
    }

    if (currentGhostType !== typeId) {
      if (ghostVisual) {
        ghostContainer.remove(ghostVisual);
      }
      ghostVisual = buildOrnamentVisual(typeId, true);
      ghostContainer.add(ghostVisual);
      currentGhostType = typeId;
    }

    orientPivotOutward(ghostContainer, worldPoint);
    ghostContainer.visible = true;
  }

  function setRibbonVisible(visible: boolean) {
    ribbonTargetOpacity = visible ? 0.62 : 0;
    if (visible) {
      ribbonMesh.visible = true;
    }
  }

  function setActiveCollection(collectionId: OrnamentCollectionId) {
    ribbonTargetColor.set(getRibbonColorForCollection(collectionId));
  }

  function update(deltaSeconds: number, reducedMotion: boolean): boolean {
    let anyAnimating = false;

    for (const rec of records) {
      const springInner = rec.pivotGroup.children[0];
      if (!springInner) continue;

      if (rec.ageSeconds < 2.0) {
        rec.ageSeconds += deltaSeconds;
        const state = evaluateOrnamentSpring(rec.ageSeconds, reducedMotion, rec.phaseSeed);
        springInner.scale.setScalar(state.scale);
        springInner.rotation.set(state.rotX, 0, state.rotZ);
        if (state.active) {
          anyAnimating = true;
        }
      }
    }

    // Smoothly fade & tint organza ribbon
    const targetOp = ribbonTargetOpacity;
    if (Math.abs(ribbonMat.opacity - targetOp) > 0.004) {
      if (reducedMotion) {
        ribbonMat.opacity = targetOp;
      } else {
        const step = Math.min(1, deltaSeconds * 4.5);
        ribbonMat.opacity += (targetOp - ribbonMat.opacity) * step;
        if (Math.abs(ribbonMat.opacity - targetOp) <= 0.004) {
          ribbonMat.opacity = targetOp;
        } else {
          anyAnimating = true;
        }
      }
      ribbonMesh.visible = ribbonMat.opacity > 0.004;
    } else if (targetOp === 0 && ribbonMesh.visible) {
      ribbonMesh.visible = false;
    }

    if (!ribbonMat.color.equals(ribbonTargetColor)) {
      if (reducedMotion) {
        ribbonMat.color.copy(ribbonTargetColor);
      } else {
        ribbonMat.color.lerp(ribbonTargetColor, Math.min(1, deltaSeconds * 5));
        const colorDelta =
          Math.abs(ribbonMat.color.r - ribbonTargetColor.r) +
          Math.abs(ribbonMat.color.g - ribbonTargetColor.g) +
          Math.abs(ribbonMat.color.b - ribbonTargetColor.b);
        if (colorDelta > 0.002) {
          anyAnimating = true;
        } else {
          ribbonMat.color.copy(ribbonTargetColor);
        }
      }
    }

    return anyAnimating;
  }

  function dispose() {
    sharedGeos.forEach((g) => g.dispose());
    sharedMats.forEach((m) => m.dispose());
  }

  return {
    group,
    collisionCone,
    placedGroup,
    placeOrnament,
    removeOrnamentObject,
    undoLast,
    clearAll,
    autoDecorate,
    setGhostPreview,
    setRibbonVisible,
    setActiveCollection,
    getPlacedCount: () => records.length,
    update,
    dispose,
  };
}
