import * as THREE from 'three';
import type { RoomHandles } from './createRoom';
import type { TreeHandles } from './createTree';
import {
  LIGHTING_PRESETS,
  type SceneMode,
  advanceTransitionAlpha,
  interpolateLightingNumbers,
  smoothstep01,
} from './lightingPresets';

export interface LightingRig {
  update: (deltaSeconds: number, elapsedSeconds: number, reducedMotion: boolean) => boolean;
  setMode: (mode: SceneMode) => void;
  getBlendAlpha: () => number;
  dispose: () => void;
}

export function createLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
  room: RoomHandles,
  tree: TreeHandles,
  initialMode: SceneMode,
  isSoftwareGl: boolean,
  isLowPower = false,
): LightingRig {

  const bgColor = new THREE.Color();
  const fogColor = new THREE.Color();
  const fog = new THREE.Fog(LIGHTING_PRESETS[initialMode].fogHex, 10.0, 26);
  scene.background = bgColor;
  scene.fog = fog;

  // 1. Hemisphere Light (subdued in day mode for sculpted contrast)
  const hemiLight = new THREE.HemisphereLight(0xebf2fa, 0x6e5a46, 0.36);
  hemiLight.position.set(0, 6, 0);
  scene.add(hemiLight);

  // 2. Primary Window Directional Key Light (warm soft directional sun from right window)
  const windowLight = new THREE.DirectionalLight(0xfff0d6, 2.55);
  windowLight.position.set(7.8, 4.1, 1.85);
  windowLight.target.position.set(-0.7, 1.05, 0.1);
  scene.add(windowLight.target);
  scene.add(windowLight);

  windowLight.castShadow = !isSoftwareGl;
  const shadowSize = isLowPower ? 512 : 2048;
  windowLight.shadow.mapSize.width = shadowSize;
  windowLight.shadow.mapSize.height = shadowSize;
  windowLight.shadow.camera.near = 1.0;
  windowLight.shadow.camera.far = 18;
  windowLight.shadow.camera.left = -4.8;
  windowLight.shadow.camera.right = 4.8;
  windowLight.shadow.camera.top = 4.4;
  windowLight.shadow.camera.bottom = -2.5;
  windowLight.shadow.bias = -0.0004;
  windowLight.shadow.normalBias = 0.018;
  windowLight.shadow.radius = 3.5;

  // 3. Soft Interior Front-Left Fill Light
  const fillLight = new THREE.DirectionalLight(0xede2d2, 0.22);
  fillLight.position.set(-4.5, 3.2, 5.4);
  fillLight.target.position.set(0, 1.2, -0.5);
  scene.add(fillLight.target);
  scene.add(fillLight);

  // 4. Ceiling Indirect LED Cove Lights (tucked tight to cornice for architectural wall wash)
  const coveLights: THREE.PointLight[] = [-2.05, 0, 2.05].map((cx) => {
    const pl = new THREE.PointLight(0xffd29d, 0.72, 3.6, 2.0);
    pl.position.set(cx, 3.74, -2.14);
    scene.add(pl);
    return pl;
  });

  // 5. Soft Wide Tree Halo Light (pulled outward with wider falloff so zero central green hotspot)
  const treeHaloLight = new THREE.PointLight(0xffc168, 0.22, 6.8, 1.4);
  treeHaloLight.position.set(0, 1.35, 1.35);
  scene.add(treeHaloLight);

  // 6. Foreground Candle Warm Accent Lights
  const leftCandleLight = new THREE.PointLight(0xffa947, 0.45, 2.5, 2.0);
  leftCandleLight.position.set(-2.04, 0.68, 2.02);
  scene.add(leftCandleLight);

  const rightCandleLight = new THREE.PointLight(0xffa947, 0.45, 2.5, 2.0);
  rightCandleLight.position.set(2.62, 0.86, 2.18);
  scene.add(rightCandleLight);

  // Scratch Colors
  const _dayBg = new THREE.Color(LIGHTING_PRESETS.day.backgroundHex);
  const _eveBg = new THREE.Color(LIGHTING_PRESETS.evening.backgroundHex);
  const _dayFog = new THREE.Color(LIGHTING_PRESETS.day.fogHex);
  const _eveFog = new THREE.Color(LIGHTING_PRESETS.evening.fogHex);
  const _dayHemiSky = new THREE.Color(LIGHTING_PRESETS.day.hemiSkyHex);
  const _eveHemiSky = new THREE.Color(LIGHTING_PRESETS.evening.hemiSkyHex);
  const _dayHemiGround = new THREE.Color(LIGHTING_PRESETS.day.hemiGroundHex);
  const _eveHemiGround = new THREE.Color(LIGHTING_PRESETS.evening.hemiGroundHex);
  const _dayWin = new THREE.Color(LIGHTING_PRESETS.day.windowLightHex);
  const _eveWin = new THREE.Color(LIGHTING_PRESETS.evening.windowLightHex);
  const _dayFill = new THREE.Color(LIGHTING_PRESETS.day.fillLightHex);
  const _eveFill = new THREE.Color(LIGHTING_PRESETS.evening.fillLightHex);
  const _dayCove = new THREE.Color(LIGHTING_PRESETS.day.coveLightHex);
  const _eveCove = new THREE.Color(LIGHTING_PRESETS.evening.coveLightHex);
  const _dayExt = new THREE.Color(LIGHTING_PRESETS.day.exteriorSkyHex);
  const _eveExt = new THREE.Color(LIGHTING_PRESETS.evening.exteriorSkyHex);

  let targetAlpha = initialMode === 'evening' ? 1 : 0;
  let currentAlpha = targetAlpha;

  const applyState = (alpha: number, elapsedSeconds: number, reducedMotion: boolean) => {
    const t = smoothstep01(alpha);
    const snap = interpolateLightingNumbers(LIGHTING_PRESETS.day, LIGHTING_PRESETS.evening, alpha);

    bgColor.copy(_dayBg).lerp(_eveBg, t);
    fogColor.copy(_dayFog).lerp(_eveFog, t);
    fog.color.copy(fogColor);
    fog.near = LIGHTING_PRESETS.day.fogNear + (LIGHTING_PRESETS.evening.fogNear - LIGHTING_PRESETS.day.fogNear) * t;
    fog.far = LIGHTING_PRESETS.day.fogFar + (LIGHTING_PRESETS.evening.fogFar - LIGHTING_PRESETS.day.fogFar) * t;

    hemiLight.color.copy(_dayHemiSky).lerp(_eveHemiSky, t);
    hemiLight.groundColor.copy(_dayHemiGround).lerp(_eveHemiGround, t);
    hemiLight.intensity = snap.hemiIntensity;

    windowLight.color.copy(_dayWin).lerp(_eveWin, t);
    windowLight.intensity = snap.windowLightIntensity;

    fillLight.color.copy(_dayFill).lerp(_eveFill, t);
    fillLight.intensity = snap.fillLightIntensity;

    coveLights.forEach((pl) => {
      pl.color.copy(_dayCove).lerp(_eveCove, t);
      pl.intensity = snap.coveLightIntensity;
    });
    room.coveLedMaterial.emissiveIntensity = snap.coveEmissiveIntensity;
    room.spotWashMaterial.opacity = 0.28 + t * 0.34;

    treeHaloLight.intensity = snap.treeHaloIntensity;
    const haloMat = tree.warmHaloDisc.material as THREE.MeshBasicMaterial;
    haloMat.opacity = 0.03 + t * 0.22;

    room.wallTextMaterial.opacity = snap.wallTextOpacity;

    room.exteriorSkyMaterial.color.copy(_dayExt).lerp(_eveExt, t);
    room.exteriorFoliageMaterial.opacity = 0.86 - t * 0.34;

    room.curtainMaterials.forEach((mat) => {
      mat.emissive.setHex(0x281c11);
      mat.emissiveIntensity = t * 0.14;
    });

    scene.environmentIntensity = snap.envIntensity;
    renderer.toneMappingExposure = snap.toneMappingExposure;

    const flickerAmt = reducedMotion ? 0 : 1;
    const lFlicker = 1 + flickerAmt * (Math.sin(elapsedSeconds * 5.2) * 0.06 + Math.cos(elapsedSeconds * 8.7) * 0.04);
    const rFlicker = 1 + flickerAmt * (Math.sin(elapsedSeconds * 4.8 + 1.4) * 0.06 + Math.cos(elapsedSeconds * 7.9) * 0.04);

    leftCandleLight.intensity = snap.candleLightIntensity * lFlicker;
    rightCandleLight.intensity = snap.candleLightIntensity * rFlicker;

    room.candleGlowMaterials.forEach((mat, idx) => {
      mat.opacity = 0.34 + t * 0.42 + (flickerAmt ? Math.sin(elapsedSeconds * 6 + idx) * 0.05 : 0);
    });

    room.candleFlames.forEach((cf) => {
      const wave = flickerAmt
        ? 1 + Math.sin(elapsedSeconds * 6.5 + cf.phase) * 0.11 + Math.cos(elapsedSeconds * 11.3 + cf.phase) * 0.06
        : 1;
      const sY = snap.candleFlameScale * wave;
      cf.flameMesh.scale.set(snap.candleFlameScale * (1 + (wave - 1) * 0.4), sY, snap.candleFlameScale);
      cf.flameMesh.position.y = cf.baseY + (sY - 1) * 0.008;
      cf.glowMesh.scale.setScalar(0.85 + t * 0.4 + (wave - 1) * 0.35);
    });
  };

  applyState(currentAlpha, 0, false);

  return {
    setMode(mode: SceneMode) {
      targetAlpha = mode === 'evening' ? 1 : 0;
    },
    update(deltaSeconds: number, elapsedSeconds: number, reducedMotion: boolean) {
      const prevAlpha = currentAlpha;
      currentAlpha = advanceTransitionAlpha(currentAlpha, targetAlpha, deltaSeconds, reducedMotion ? 0.15 : 1.2);
      applyState(currentAlpha, elapsedSeconds, reducedMotion);
      return Math.abs(currentAlpha - targetAlpha) > 0.0005 || Math.abs(currentAlpha - prevAlpha) > 0.0005;
    },
    getBlendAlpha() {
      return currentAlpha;
    },
    dispose() {
      // Scene environment PMREM render target is owned and disposed by SceneCanvas
    },
  };
}
