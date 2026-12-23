import * as THREE from 'three';
import {
  type GarlandColorId,
  type SnowMode,
  generateGarlandBulbPositions,
  getGarlandPalette,
} from './atmospherePresets';

export interface AtmosphereManager {
  group: THREE.Group;
  setGarlandEnabled: (enabled: boolean) => void;
  setGarlandColor: (colorId: GarlandColorId) => void;
  triggerGarlandWave: () => void;
  setSnowMode: (mode: SnowMode) => void;
  update: (deltaSeconds: number, elapsedSeconds: number, reducedMotion: boolean) => boolean;
  dispose: () => void;
}

function createSnowflakeSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    grad.addColorStop(0.45, 'rgba(235, 244, 255, 0.72)');
    grad.addColorStop(1, 'rgba(235, 244, 255, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 64);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createAtmosphere(isSoftwareGl: boolean, isLowPower = false): AtmosphereManager {
  const group = new THREE.Group();

  // 1. Fairy Light Garland (InstancedMesh bulbs + wire + subtle warm PointLight)
  const bulbs = generateGarlandBulbPositions(isSoftwareGl || isLowPower ? 110 : 136);
  const wireCurve = new THREE.CatmullRomCurve3(bulbs.map((b) => b.position));
  const wireGeo = new THREE.TubeGeometry(wireCurve, 180, 0.0028, 4, false);
  const wireMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c1e,
    roughness: 0.85,
    metalness: 0.15,
    transparent: true,
    opacity: 0,
  });
  const wireMesh = new THREE.Mesh(wireGeo, wireMat);
  wireMesh.visible = false;
  group.add(wireMesh);

  const bulbGeo = new THREE.SphereGeometry(0.017, 10, 8);
  const bulbMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const bulbInstanced = new THREE.InstancedMesh(bulbGeo, bulbMat, bulbs.length);
  bulbInstanced.visible = false;
  bulbInstanced.renderOrder = 3;

  const _matrix = new THREE.Matrix4();
  const _pos = new THREE.Vector3();
  const _quat = new THREE.Quaternion();
  const _scale = new THREE.Vector3(1, 1, 1);

  bulbs.forEach((b, i) => {
    _matrix.compose(b.position, _quat, _scale);
    bulbInstanced.setMatrixAt(i, _matrix);
    bulbInstanced.setColorAt(i, new THREE.Color('#FFD17A'));
  });
  bulbInstanced.instanceMatrix.needsUpdate = true;
  if (bulbInstanced.instanceColor) bulbInstanced.instanceColor.needsUpdate = true;
  group.add(bulbInstanced);

  const garlandLight = new THREE.PointLight(0xffae42, 0, 4.8, 1.5);
  garlandLight.position.set(0, 1.45, 0.95);
  group.add(garlandLight);

  let garlandEnabled = false;
  let garlandBrightness = 0;
  let waveTime = 1.6;
  let activeColorId: GarlandColorId = 'warm-gold';
  const currentBulbColor = new THREE.Color(getGarlandPalette('warm-gold').bulbHex);
  const targetBulbColor = new THREE.Color(getGarlandPalette('warm-gold').bulbHex);
  const currentGlowColor = new THREE.Color(getGarlandPalette('warm-gold').glowHex);
  const targetGlowColor = new THREE.Color(getGarlandPalette('warm-gold').glowHex);
  const _instColor = new THREE.Color();

  // 2. Exterior Falling Snow (strictly outside right window x in [3.65, 6.2])
  const snowCount = isLowPower ? 180 : isSoftwareGl ? 220 : 380;
  const snowPositions = new Float32Array(snowCount * 3);
  const snowSeeds = new Float32Array(snowCount * 3); // [speed, phase, drift]

  for (let i = 0; i < snowCount; i++) {
    snowPositions[i * 3] = 3.65 + Math.random() * 2.55;
    snowPositions[i * 3 + 1] = 0.1 + Math.random() * 4.3;
    snowPositions[i * 3 + 2] = -1.6 + Math.random() * 4.5;

    snowSeeds[i * 3] = 0.45 + Math.random() * 0.65;
    snowSeeds[i * 3 + 1] = Math.random() * Math.PI * 2;
    snowSeeds[i * 3 + 2] = 0.5 + Math.random() * 0.8;
  }

  const snowGeo = new THREE.BufferGeometry();
  const snowPosAttr = new THREE.BufferAttribute(snowPositions, 3);
  snowGeo.setAttribute('position', snowPosAttr);

  const snowTex = createSnowflakeSpriteTexture();
  const snowMat = new THREE.PointsMaterial({
    color: 0xf4f8ff,
    map: snowTex,
    size: 0.085,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const snowPoints = new THREE.Points(snowGeo, snowMat);
  snowPoints.visible = false;
  snowPoints.renderOrder = 3;
  group.add(snowPoints);

  let snowMode: SnowMode = 'calm';
  let snowOpacity = 0;

  return {
    group,
    setGarlandEnabled(enabled: boolean) {
      if (enabled && !garlandEnabled) {
        waveTime = 0;
      }
      garlandEnabled = enabled;
      if (enabled) {
        wireMesh.visible = true;
        bulbInstanced.visible = true;
      }
    },
    setGarlandColor(colorId: GarlandColorId) {
      activeColorId = colorId;
      const palette = getGarlandPalette(activeColorId);
      targetBulbColor.set(palette.bulbHex);
      targetGlowColor.set(palette.glowHex);
      if (garlandEnabled) {
        waveTime = 0;
      }
    },
    triggerGarlandWave() {
      if (garlandEnabled) {
        waveTime = 0;
      }
    },
    setSnowMode(mode: SnowMode) {
      snowMode = mode;
      if (mode !== 'calm') {
        snowPoints.visible = true;
      }
    },
    update(deltaSeconds: number, elapsedSeconds: number, reducedMotion: boolean) {
      let animating = false;

      // Garland brightness & color interpolation
      const targetGarland = garlandEnabled ? 1 : 0;
      if (Math.abs(garlandBrightness - targetGarland) > 0.004) {
        const step = reducedMotion ? 1 : Math.min(1, deltaSeconds * 3.8);
        garlandBrightness += (targetGarland - garlandBrightness) * step;
        if (Math.abs(garlandBrightness - targetGarland) <= 0.004) {
          garlandBrightness = targetGarland;
        } else {
          animating = true;
        }
      }

      if (!currentBulbColor.equals(targetBulbColor)) {
        const step = reducedMotion ? 1 : Math.min(1, deltaSeconds * 5.0);
        currentBulbColor.lerp(targetBulbColor, step);
        currentGlowColor.lerp(targetGlowColor, step);
        const delta =
          Math.abs(currentBulbColor.r - targetBulbColor.r) +
          Math.abs(currentBulbColor.g - targetBulbColor.g) +
          Math.abs(currentBulbColor.b - targetBulbColor.b);
        if (delta <= 0.003) {
          currentBulbColor.copy(targetBulbColor);
          currentGlowColor.copy(targetGlowColor);
        } else {
          animating = true;
        }
      }

      if (waveTime < 1.5) {
        waveTime = reducedMotion ? 1.5 : Math.min(1.5, waveTime + deltaSeconds);
        animating = true;
      }

      if (garlandBrightness > 0.004) {
        wireMesh.visible = true;
        wireMat.opacity = garlandBrightness * 0.85;
        bulbInstanced.visible = true;
        bulbMat.opacity = garlandBrightness;
        garlandLight.color.copy(currentGlowColor);
        garlandLight.intensity = garlandBrightness * 0.72;

        const waveFront = waveTime / 1.15;
        for (let i = 0; i < bulbs.length; i++) {
          const b = bulbs[i];
          const waveDist = Math.abs(b.heightNorm - waveFront);
          const waveBoost = waveTime < 1.45 ? Math.max(0, 1 - waveDist * 4.5) * 0.65 : 0;
          const twinkle = reducedMotion
            ? 1
            : 0.78 + 0.22 * Math.sin(elapsedSeconds * 3.1 + b.phase);
          const intensity = Math.min(1.6, twinkle + waveBoost);

          const s = 0.85 + intensity * 0.35;
          _pos.copy(b.position);
          _scale.set(s, s, s);
          _matrix.compose(_pos, _quat, _scale);
          bulbInstanced.setMatrixAt(i, _matrix);

          _instColor.copy(currentBulbColor).multiplyScalar(intensity);
          bulbInstanced.setColorAt(i, _instColor);
        }
        bulbInstanced.instanceMatrix.needsUpdate = true;
        if (bulbInstanced.instanceColor) bulbInstanced.instanceColor.needsUpdate = true;

        if (!reducedMotion && !isSoftwareGl) {
          animating = true;
        } else if (!reducedMotion && waveTime < 1.48) {
          animating = true;
        }
      } else {
        wireMesh.visible = false;
        bulbInstanced.visible = false;
        garlandLight.intensity = 0;
      }

      // Exterior Snow update
      const targetSnowOp = snowMode === 'calm' ? 0 : snowMode === 'gentle' ? 0.65 : 0.92;
      if (Math.abs(snowOpacity - targetSnowOp) > 0.004) {
        const step = reducedMotion ? 1 : Math.min(1, deltaSeconds * 3.0);
        snowOpacity += (targetSnowOp - snowOpacity) * step;
        if (Math.abs(snowOpacity - targetSnowOp) <= 0.004) {
          snowOpacity = targetSnowOp;
        } else {
          animating = true;
        }
      }

      if (snowOpacity > 0.004) {
        snowPoints.visible = true;
        snowMat.opacity = snowOpacity;
        snowMat.size = snowMode === 'blizzard' ? 0.1 : 0.082;

        if (!reducedMotion) {
          const fallMult = snowMode === 'blizzard' ? 1.55 : 0.58;
          const windZ = snowMode === 'blizzard' ? -1.45 : -0.18;
          for (let i = 0; i < snowCount; i++) {
            const speed = snowSeeds[i * 3];
            const phase = snowSeeds[i * 3 + 1];
            const drift = snowSeeds[i * 3 + 2];

            let y = snowPositions[i * 3 + 1] - speed * fallMult * deltaSeconds;
            let z =
              snowPositions[i * 3 + 2] +
              (windZ + Math.sin(elapsedSeconds * 1.4 + phase) * 0.22 * drift) * deltaSeconds;

            if (y < 0.05) {
              y = 4.35;
              z = -1.6 + Math.random() * 4.5;
            }
            if (z < -1.9) z = 2.9;
            if (z > 3.1) z = -1.7;

            snowPositions[i * 3 + 1] = y;
            snowPositions[i * 3 + 2] = z;
          }
          snowPosAttr.needsUpdate = true;
          if (!isSoftwareGl) {
            animating = true;
          }
        }
      } else {
        snowPoints.visible = false;
      }

      return animating;
    },
    dispose() {
      wireGeo.dispose();
      wireMat.dispose();
      bulbGeo.dispose();
      bulbMat.dispose();
      snowGeo.dispose();
      snowMat.dispose();
      snowTex.dispose();
    },
  };
}
