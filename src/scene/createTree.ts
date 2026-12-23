import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { RoomTextures } from './textures';

export interface TreeHandles {
  group: THREE.Group;
  starMesh: THREE.Mesh;
  tiers: THREE.Group[];
  warmHaloDisc: THREE.Mesh;
  branchTips: THREE.Vector3[];
}

export interface ClusterInstanceSpec {
  position: [number, number, number];
  quaternion: [number, number, number, number];
  scale: [number, number, number];
  radialRatio: number;
  tintJitter: number;
}

export interface NordmannLayout {
  clusters: ClusterInstanceSpec[];
  branchTips: THREE.Vector3[];
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function nordmannOuterRadius(hNorm: number): number {
  const h = Math.max(0, Math.min(1, hNorm));
  return 1.0 * Math.pow(1 - h * 0.94, 1.55) * (0.96 + 0.06 * Math.sin(h * Math.PI));
}

export function generateNordmannLayout(isLowPower = false): NordmannLayout {
  const rand = seededRandom(20261225);
  const clusters: ClusterInstanceSpec[] = [];
  const candidateTips: THREE.Vector3[] = [];

  const whorlCount = 21;
  const baseY = 0.30;
  const topY = 2.50;
  const goldenAngle = 2.399963229728653;

  const _dir = new THREE.Vector3();
  const _up = new THREE.Vector3(0, 1, 0);
  const _forward = new THREE.Vector3(0, 0, 1);
  const _qAim = new THREE.Quaternion();
  const _qRoll = new THREE.Quaternion();
  const _zAxis = new THREE.Vector3(0, 0, 1);
  const _mat = new THREE.Matrix4();

  const pushCluster = (
    px: number,
    py: number,
    pz: number,
    dx: number,
    dy: number,
    dz: number,
    rollAngle: number,
    scaleX: number,
    scaleY: number,
    scaleZ: number,
    radialRatio: number,
  ) => {
    _dir.set(dx, dy, dz);
    if (_dir.lengthSq() < 1e-6) _dir.set(0, 1, 0);
    _dir.normalize();

    // Aim local +Z toward _dir while keeping local +Y roughly upward
    if (Math.abs(_dir.y) > 0.96) {
      _qAim.setFromUnitVectors(_forward, _dir);
    } else {
      const right = new THREE.Vector3().crossVectors(_up, _dir).normalize();
      const orthoUp = new THREE.Vector3().crossVectors(_dir, right).normalize();
      _mat.makeBasis(right, orthoUp, _dir);
      _qAim.setFromRotationMatrix(_mat);
    }

    _qRoll.setFromAxisAngle(_zAxis, rollAngle);
    _qAim.multiply(_qRoll);

    clusters.push({
      position: [px, py, pz],
      quaternion: [_qAim.x, _qAim.y, _qAim.z, _qAim.w],
      scale: [scaleX, scaleY, scaleZ],
      radialRatio: Math.max(0, Math.min(1, radialRatio)),
      tintJitter: (rand() - 0.5) * 0.12,
    });
  };

  for (let w = 0; w < whorlCount; w++) {
    const h = w / (whorlCount - 1);
    const whorlY = baseY + h * (topY - baseY);
    const outerR = nordmannOuterRadius(h);
    const branchCount = Math.round(16 - h * 9); // 16 bottom -> 7 top
    const whorlBaseAngle = w * goldenAngle + (rand() - 0.5) * 0.25;

    for (let b = 0; b < branchCount; b++) {
      const az = whorlBaseAngle + (b / branchCount) * Math.PI * 2 + (rand() - 0.5) * 0.26;
      const bY = whorlY + (rand() - 0.5) * 0.04;
      const len = outerR * (0.88 + rand() * 0.2);

      const cosA = Math.cos(az);
      const sinA = Math.sin(az);
      const sideX = -sinA;
      const sideZ = cosA;

      const branchPoint = (t: number) => {
        const r = 0.035 + t * len;
        const droopFactor = w === 0 ? 0.72 : Math.max(0.25, 1.0 - h * 0.75);
        const droop = (-0.17 * len * Math.sin(t * Math.PI * 0.85) + 0.08 * len * Math.pow(t, 2.1)) * droopFactor;
        const upperSweep = Math.max(0, h - 0.48) * 0.36 * t * len;
        return {
          x: cosA * r,
          y: bY + droop + upperSweep,
          z: sinA * r,
          r,
        };
      };

      // Spine clusters along the main branch
      const spineSteps = Math.max(2, Math.round(6.6 - h * 4.2));
      for (let s = 0; s < spineSteps; s++) {
        const t = 0.14 + (s / Math.max(1, spineSteps - 1)) * 0.74;
        const p = branchPoint(t);
        const pNext = branchPoint(Math.min(1, t + 0.08));

        const tx = pNext.x - p.x;
        const ty = pNext.y - p.y + (0.03 + t * 0.06 + h * 0.14);
        const tz = pNext.z - p.z;

        const baseScale = (0.34 + Math.pow(1 - h, 0.85) * 0.62) * (1.02 - t * 0.22);
        const radialRatio = Math.min(1, p.r / Math.max(0.08, outerR));

        pushCluster(
          p.x,
          p.y,
          p.z,
          tx + (rand() - 0.5) * 0.04,
          ty + (rand() - 0.5) * 0.04,
          tz + (rand() - 0.5) * 0.04,
          (rand() - 0.5) * 0.7,
          baseScale * (0.95 + rand() * 0.16),
          baseScale * (0.95 + rand() * 0.16),
          baseScale * (0.92 + rand() * 0.18),
          radialRatio,
        );

        // Extra volumetric cross-tuft near inner/mid boughs for lush fullness
        if (s < spineSteps - 1 && s % 2 === 0 && w < 15) {
          pushCluster(
            p.x + (rand() - 0.5) * 0.04,
            p.y + 0.02 + (rand() - 0.5) * 0.03,
            p.z + (rand() - 0.5) * 0.04,
            tx + sideX * (rand() - 0.5) * 0.12,
            ty + 0.08,
            tz + sideZ * (rand() - 0.5) * 0.12,
            Math.PI * 0.35 + (rand() - 0.5) * 0.6,
            baseScale * 0.86,
            baseScale * 0.86,
            baseScale * 0.82,
            radialRatio * 0.85,
          );
        }
      }

      // 2 to 4 lateral sub-twigs fanning out on left & right sides
      const twigTAnchors = h < 0.72 ? [0.42, 0.7] : [0.48];
      for (const tAnchor of twigTAnchors) {
        const origin = branchPoint(tAnchor);
        const twigLength = len * (1 - tAnchor * 0.45) * 0.52;

        for (const side of [-1, 1] as const) {
          const fanAngle = az + side * (0.56 + (rand() - 0.5) * 0.18);
          const fCos = Math.cos(fanAngle);
          const fSin = Math.sin(fanAngle);
          const twigSteps = h < 0.45 ? 3 : 2;

          for (let ts = 0; ts < twigSteps; ts++) {
            const tt = (ts + 0.3) / twigSteps;
            const tr = tt * twigLength;
            const px = origin.x + fCos * tr;
            const pz = origin.z + fSin * tr;
            const py = origin.y + Math.sin(tt * Math.PI) * 0.025 + tt * 0.03 * (0.5 + h);
            const rDist = Math.hypot(px, pz);
            const radialRatio = Math.min(1, rDist / Math.max(0.15, outerR));

            const tScale = (0.42 + Math.pow(1 - h, 0.85) * 0.54) * (1.0 - tt * 0.22);
            pushCluster(
              px,
              py,
              pz,
              fCos,
              0.1 + tt * 0.14 + h * 0.16 + (rand() - 0.5) * 0.06,
              fSin,
              (rand() - 0.5) * 0.85,
              tScale * (0.94 + rand() * 0.18),
              tScale * (0.94 + rand() * 0.18),
              tScale * (0.9 + rand() * 0.2),
              radialRatio,
            );

            // Outer lateral tips make great ornament anchors too
            if (ts === twigSteps - 1 && w >= 1 && w <= 18) {
              candidateTips.push(new THREE.Vector3(px + fCos * 0.12, py + 0.02, pz + fSin * 0.12));
            }
          }
        }
      }

      // Primary outer tip position for ornament placement
      if (w >= 1 && w <= 18) {
        const endP = branchPoint(0.95);
        candidateTips.push(new THREE.Vector3(endP.x + cosA * 0.12, endP.y + 0.02, endP.z + sinA * 0.12));
      }
    }
  }

  // Lower-mid inner dark needle fill around trunk base to eliminate see-through gaps
  for (let i = 0; i < 150; i++) {
    const h = 0.04 + rand() * 0.8;
    const py = baseY + h * (topY - baseY);
    const outerR = nordmannOuterRadius(h);
    const r = outerR * (0.24 + rand() * 0.28);
    const az = rand() * Math.PI * 2;
    const px = Math.cos(az) * r;
    const pz = Math.sin(az) * r;
    const scale = 0.44 + (1 - h) * 0.48;
    pushCluster(
      px,
      py,
      pz,
      Math.cos(az),
      0.08 + rand() * 0.14,
      Math.sin(az),
      rand() * Math.PI,
      scale,
      scale,
      scale * 0.85,
      Math.min(0.42, (r / Math.max(0.08, outerR)) * 0.72),
    );
  }

  // Slender Nordmann Spire (Flèche sommitale): 3-tier upright leader twigs tapering smoothly into star collar
  for (let s = 0; s < 8; s++) {
    const az = (s / 8) * Math.PI * 2 + 0.2;
    const tilt = 0.22 + (s % 2) * 0.09;
    const py = 2.40 + (s % 3) * 0.04;
    const r = 0.026;
    pushCluster(
      Math.cos(az) * r,
      py,
      Math.sin(az) * r,
      Math.cos(az) * tilt,
      1.0,
      Math.sin(az) * tilt,
      az,
      0.38,
      0.38,
      0.56,
      0.86,
    );
  }
  for (let s = 0; s < 6; s++) {
    const az = (s / 6) * Math.PI * 2 + 0.55;
    const tilt = 0.13 + (s % 2) * 0.06;
    const py = 2.50 + (s % 2) * 0.04;
    const r = 0.015;
    pushCluster(
      Math.cos(az) * r,
      py,
      Math.sin(az) * r,
      Math.cos(az) * tilt,
      1.0,
      Math.sin(az) * tilt,
      az,
      0.29,
      0.29,
      0.48,
      0.92,
    );
  }
  // Central vertical terminal shoots wrapping cleanly up to finial collar at y = 2.72
  pushCluster(0, 2.55, 0, 0.02, 1.0, 0.01, 0.2, 0.26, 0.26, 0.56, 0.94);
  pushCluster(0, 2.60, 0, -0.02, 1.0, 0.02, 1.25, 0.22, 0.22, 0.48, 0.98);

  // Select 80 harmoniously spaced branch tips for Step 3 ornament placement
  const branchTips: THREE.Vector3[] = [];
  const minSpacingSq = 0.16 * 0.16;
  for (let i = 0; i < candidateTips.length && branchTips.length < 80; i++) {
    const cand = candidateTips[(i * 7) % candidateTips.length];
    if (cand.y < 0.28) continue;
    let tooClose = false;
    for (let j = 0; j < branchTips.length; j++) {
      if (cand.distanceToSquared(branchTips[j]) < minSpacingSq) {
        tooClose = true;
        break;
      }
    }
    if (!tooClose) {
      branchTips.push(cand);
    }
  }

  // On low-power / mobile devices, uniformly thin clusters to ~1,800 with 1.22x larger tufts
  // to preserve the same dense fluffy silhouette at half the GPU overdraw.
  let finalClusters = clusters;
  if (isLowPower && clusters.length > 1800) {
    const spireCount = 16;
    const bodyClusters = clusters.slice(0, Math.max(0, clusters.length - spireCount));
    const spireClusters = clusters.slice(Math.max(0, clusters.length - spireCount));
    const targetBodyCount = Math.max(1, 1800 - spireClusters.length);
    const thinned: ClusterInstanceSpec[] = [];
    for (let i = 0; i < targetBodyCount; i++) {
      const srcIdx = Math.min(
        bodyClusters.length - 1,
        Math.floor((i * bodyClusters.length) / targetBodyCount),
      );
      const spec = bodyClusters[srcIdx];
      thinned.push({
        ...spec,
        scale: [spec.scale[0] * 1.22, spec.scale[1] * 1.22, spec.scale[2] * 1.22],
      });
    }
    for (const spec of spireClusters) {
      thinned.push({
        ...spec,
        scale: [spec.scale[0] * 1.22, spec.scale[1] * 1.22, spec.scale[2] * 1.22],
      });
    }
    finalClusters = thinned;
  }

  return { clusters: finalClusters, branchTips };
}

function createCurvedBranchPlane(width: number, length: number): THREE.BufferGeometry {
  const geo = new THREE.PlaneGeometry(width, length, 1, 2);
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv;

  for (let i = 0; i < pos.count; i++) {
    const px = pos.getX(i); // [-width/2, width/2]
    const py = pos.getY(i); // [-length/2, length/2]
    const v = (py + length * 0.5) / length; // 0 at base -> 1 at tip

    // Map plane along +Z (0 at attachment base -> length at tip) with subtle outward arch
    const z = v * length;
    const archY = Math.sin(v * Math.PI) * 0.026 + v * v * 0.01;

    pos.setXYZ(i, px, archY, z);
    uv.setXY(i, (px + width * 0.5) / width, v);
  }

  geo.computeVertexNormals();
  return geo;
}

function createFluffyClusterGeometry(): THREE.BufferGeometry {
  const width = 0.24;
  const length = 0.34;
  const angles = [0, Math.PI / 3, (Math.PI * 2) / 3];
  const parts = angles.map((angle) => {
    const g = createCurvedBranchPlane(width, length);
    g.rotateZ(angle);
    return g;
  });
  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createOcclusionConeGeometry(): THREE.LatheGeometry {
  const points: THREE.Vector2[] = [];
  const steps = 14;
  const baseY = 0.24;
  const topY = 2.56;
  points.push(new THREE.Vector2(0, baseY));
  for (let i = 0; i <= steps; i++) {
    const h = i / steps;
    const y = baseY + h * (topY - baseY);
    const r = Math.max(0.02, nordmannOuterRadius(h) * 0.45);
    points.push(new THREE.Vector2(r, y));
  }
  points.push(new THREE.Vector2(0, topY + 0.05));
  return new THREE.LatheGeometry(points, 18);
}

function createSculptedStarGeometry(
  outerR: number,
  innerR: number,
  depth: number,
): THREE.BufferGeometry {
  const points = 5;
  const ring: Array<[number, number]> = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / points + Math.PI / 2;
    ring.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }

  const positions: number[] = [];
  const frontPeak: [number, number, number] = [0, 0, depth];
  const backPeak: [number, number, number] = [0, 0, -depth];

  const pushTri = (a: [number, number, number], b: [number, number, number], c: [number, number, number]) => {
    positions.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };

  for (let i = 0; i < ring.length; i++) {
    const curr = ring[i];
    const next = ring[(i + 1) % ring.length];
    const pCurr: [number, number, number] = [curr[0], curr[1], 0];
    const pNext: [number, number, number] = [next[0], next[1], 0];

    // Front bevel facet
    pushTri(frontPeak, pCurr, pNext);
    // Back bevel facet (reversed winding)
    pushTri(backPeak, pNext, pCurr);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

function createGiftBox(
  w: number,
  h: number,
  d: number,
  paperMat: THREE.Material,
  ribbonMat: THREE.Material,
): THREE.Group {
  const gift = new THREE.Group();

  const box = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), paperMat);
  box.position.y = h / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  gift.add(box);

  const ribbonW = Math.min(w, d) * 0.14;
  const ribbonX = new THREE.Mesh(new THREE.BoxGeometry(w + 0.008, h + 0.008, ribbonW), ribbonMat);
  ribbonX.position.y = h / 2;
  ribbonX.castShadow = true;
  gift.add(ribbonX);

  const ribbonZ = new THREE.Mesh(new THREE.BoxGeometry(ribbonW, h + 0.008, d + 0.008), ribbonMat);
  ribbonZ.position.y = h / 2;
  ribbonZ.castShadow = true;
  gift.add(ribbonZ);

  const loopGeo = new THREE.TorusGeometry(ribbonW * 0.85, ribbonW * 0.22, 8, 16);
  const loopL = new THREE.Mesh(loopGeo, ribbonMat);
  loopL.position.set(-ribbonW * 0.65, h + ribbonW * 0.55, 0);
  loopL.rotation.set(0.35, 0.2, 0.45);
  loopL.scale.set(1.15, 0.72, 0.8);
  gift.add(loopL);

  const loopR = new THREE.Mesh(loopGeo, ribbonMat);
  loopR.position.set(ribbonW * 0.65, h + ribbonW * 0.55, 0);
  loopR.rotation.set(-0.35, -0.2, -0.45);
  loopR.scale.set(1.15, 0.72, 0.8);
  gift.add(loopR);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(ribbonW * 0.36, 10, 8), ribbonMat);
  knot.position.y = h + ribbonW * 0.3;
  gift.add(knot);

  return gift;
}

export function createTree(textures: RoomTextures, isLowPower = false): TreeHandles {
  const group = new THREE.Group();
  group.position.set(0, 0, 0);

  const rugTopY = 0.026;

  // Feathered radial contact shadow beneath tree & gifts
  const contactShadow = new THREE.Mesh(
    new THREE.CircleGeometry(1.48, 36),
    new THREE.MeshBasicMaterial({
      color: 0x16110c,
      alphaMap: textures.radialGlow,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    }),
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = rugTopY + 0.004;
  group.add(contactShadow);

  // Subtle golden floor halo beneath tree skirt (intensifies in evening mode)
  const warmHaloMaterial = new THREE.MeshBasicMaterial({
    color: 0xffba5c,
    alphaMap: textures.radialGlow,
    transparent: true,
    opacity: 0.04,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const warmHaloDisc = new THREE.Mesh(new THREE.CircleGeometry(1.7, 36), warmHaloMaterial);
  warmHaloDisc.rotation.x = -Math.PI / 2;
  warmHaloDisc.position.y = rugTopY + 0.006;
  group.add(warmHaloDisc);

  // Minimalist iron tree stand + dark bark trunk (#2A1B12)
  const standMat = new THREE.MeshStandardMaterial({
    color: 0x221e1b,
    roughness: 0.48,
    metalness: 0.65,
  });
  const standRing = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.045, 18), standMat);
  standRing.position.y = rugTopY + 0.022;
  standRing.castShadow = true;
  group.add(standRing);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x2a1b12,
    roughness: 0.94,
    metalness: 0.0,
  });
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.075, 2.7, 12), trunkMat);
  trunk.position.y = rugTopY + 1.35;
  trunk.castShadow = true;
  group.add(trunk);

  // Internal matte dark occlusion core (45% of outer profile) to block light bleed
  const occlusionMat = new THREE.MeshStandardMaterial({
    color: 0x06110b,
    roughness: 1.0,
    metalness: 0.0,
  });
  const occlusionCone = new THREE.Mesh(createOcclusionConeGeometry(), occlusionMat);
  occlusionCone.castShadow = true;
  occlusionCone.receiveShadow = true;
  group.add(occlusionCone);

  // High-density InstancedMesh of 3-crossed-plane fluffy needle clusters
  const layout = generateNordmannLayout(isLowPower);
  const clusterGeo = createFluffyClusterGeometry();
  const clusterMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.pineBranch,
    alphaTest: 0.35,
    side: THREE.DoubleSide,
    roughness: 0.9,
    metalness: 0.01,
  });

  const foliageMesh = new THREE.InstancedMesh(clusterGeo, clusterMat, layout.clusters.length);
  foliageMesh.castShadow = true;
  foliageMesh.receiveShadow = true;
  foliageMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: textures.pineBranch,
    alphaTest: 0.35,
  });

  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3();
  const _matrix = new THREE.Matrix4();

  const _cInner = new THREE.Color('#283C2F');
  const _cMid = new THREE.Color('#527858');
  const _cOuter = new THREE.Color('#789E7C');
  const _instColor = new THREE.Color();

  layout.clusters.forEach((spec, idx) => {
    _pos.set(spec.position[0], spec.position[1], spec.position[2]);
    _quat.set(spec.quaternion[0], spec.quaternion[1], spec.quaternion[2], spec.quaternion[3]);
    _scale.set(spec.scale[0], spec.scale[1], spec.scale[2]);
    _matrix.compose(_pos, _quat, _scale);
    foliageMesh.setMatrixAt(idx, _matrix);

    const r = spec.radialRatio;
    if (r < 0.52) {
      _instColor.copy(_cInner).lerp(_cMid, r / 0.52);
    } else {
      _instColor.copy(_cMid).lerp(_cOuter, (r - 0.52) / 0.48);
    }
    const jitterMult = 1 + spec.tintJitter;
    _instColor.multiplyScalar(jitterMult);
    foliageMesh.setColorAt(idx, _instColor);
  });

  foliageMesh.instanceMatrix.needsUpdate = true;
  if (foliageMesh.instanceColor) {
    foliageMesh.instanceColor.needsUpdate = true;
  }
  foliageMesh.computeBoundingSphere();
  group.add(foliageMesh);

  // Sculpted 3D Faceted Brushed Brass Star (#D8B67A) atop the slender spire
  const brassStarMat = new THREE.MeshStandardMaterial({
    color: 0xd8b67a,
    roughness: 0.28,
    metalness: 0.85,
    emissive: new THREE.Color(0x4d3412),
    emissiveIntensity: 0.22,
    flatShading: true,
  });

  const finialCollar = new THREE.Mesh(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.014, 0),
        new THREE.Vector2(0.02, 0.022),
        new THREE.Vector2(0.009, 0.06),
        new THREE.Vector2(0.012, 0.09),
      ],
      12,
    ),
    brassStarMat,
  );
  finialCollar.position.y = 2.71;
  group.add(finialCollar);

  const starMesh = new THREE.Mesh(createSculptedStarGeometry(0.145, 0.055, 0.042), brassStarMat);
  starMesh.position.y = 2.88;
  starMesh.castShadow = true;
  group.add(starMesh);

  // 6 Kraft & Linen Gift Boxes nestled beneath the lower drooping Nordmann branches
  const kraftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.kraftColor,
    roughness: 0.86,
    metalness: 0.0,
  });

  const linenGiftMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    map: textures.linenColor,
    roughness: 0.88,
    metalness: 0.0,
  });

  const burgundyRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x6b1c28,
    roughness: 0.36,
    metalness: 0.14,
  });

  const champagneRibbonMat = new THREE.MeshStandardMaterial({
    color: 0xc8a462,
    roughness: 0.34,
    metalness: 0.35,
  });

  const giftConfigs = [
    { x: -0.78, z: 0.48, w: 0.38, h: 0.22, d: 0.34, rotY: 0.32, paper: kraftMat, ribbon: burgundyRibbonMat },
    { x: -0.38, z: 0.72, w: 0.32, h: 0.18, d: 0.28, rotY: -0.25, paper: linenGiftMat, ribbon: burgundyRibbonMat },
    { x: 0.08, z: 0.74, w: 0.28, h: 0.27, d: 0.26, rotY: 0.14, paper: kraftMat, ribbon: champagneRibbonMat },
    { x: 0.56, z: 0.56, w: 0.4, h: 0.23, d: 0.35, rotY: -0.38, paper: kraftMat, ribbon: burgundyRibbonMat },
    { x: 0.94, z: 0.22, w: 0.34, h: 0.2, d: 0.3, rotY: 0.48, paper: linenGiftMat, ribbon: champagneRibbonMat },
    { x: -0.98, z: -0.06, w: 0.35, h: 0.19, d: 0.32, rotY: 0.62, paper: linenGiftMat, ribbon: burgundyRibbonMat },
  ];

  giftConfigs.forEach((cfg) => {
    const gift = createGiftBox(cfg.w, cfg.h, cfg.d, cfg.paper, cfg.ribbon);
    gift.position.set(cfg.x, rugTopY, cfg.z);
    gift.rotation.y = cfg.rotY;
    group.add(gift);
  });

  // Expose outer branch tip coordinates for Step 3 ornament placement
  group.userData.branchTips = layout.branchTips;

  return {
    group,
    starMesh,
    tiers: [],
    warmHaloDisc,
    branchTips: layout.branchTips,
  };
}
