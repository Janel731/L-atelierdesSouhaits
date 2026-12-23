import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { type AtmosphereManager, createAtmosphere } from '../scene/createAtmosphere';
import type { GarlandColorId, SnowMode } from '../scene/atmospherePresets';
import { createLighting, type LightingRig } from '../scene/createLighting';
import { type OrnamentsManager, createOrnamentsManager } from '../scene/createOrnaments';
import { createRoom } from '../scene/createRoom';
import { createTree } from '../scene/createTree';
import {
  CAMERA_CONFIG,
  LIGHTING_PRESETS,
  type SceneMode,
  TOTAL_ORNAMENT_SLOTS,
} from '../scene/lightingPresets';
import {
  type OrnamentCollectionId,
  type OrnamentTypeId,
  pushPointOutward,
} from '../scene/ornamentCatalog';
import {
  BUBBLE_WORLD_POS,
  CAT_SHADOW_POS,
  CAT_WORLD_POS,
  type CatProjectionState,
  computeCatScale,
} from '../scene/catAnchor';
import {
  type CameraPose,
  INTRO_CAMERA_START,
  MOBILE_BREAKPOINT_PX,
  easeInOutCubic,
  easeOutCubic,
  getMaxOrbitDistance,
  getResponsiveAtelierPose,
  getResponsiveCameraFov,
} from '../scene/storyChapters';
import { createRoomTextures } from '../scene/textures';
import { getDeviceTier } from '../utils/deviceTier';

export interface FlyToCameraOptions {
  durationSec?: number;
  easing?: 'out' | 'inOut';
  reenableControlsOnEnd?: boolean;
  onDone?: () => void;
}

export interface SceneCanvasActions {
  autoDecorate: (collectionId: OrnamentCollectionId) => void;
  undoLast: () => void;
  clearAll: () => void;
  triggerGarlandWave: () => void;
  captureSceneDataUrl: () => string;
  getCatProjection: () => CatProjectionState & { viewportWidth: number; viewportHeight: number };
  startIntroTravelling: (onDone?: () => void) => void;
  flyToCamera: (pose: CameraPose, options?: FlyToCameraOptions) => void;
  setControlsEnabled: (enabled: boolean) => void;
}

interface SceneCanvasProps {
  mode: SceneMode;
  startAtIntro: boolean;
  isAtelierInteractive: boolean;
  isOrnamentsActActive: boolean;
  selectedCollection: OrnamentCollectionId;
  selectedOrnament: OrnamentTypeId;
  ribbonEnabled: boolean;
  garlandEnabled: boolean;
  garlandColor: GarlandColorId;
  snowMode: SnowMode;
  actionsRef: MutableRefObject<SceneCanvasActions | null>;
  onPlacedCountChange: (count: number) => void;
  onOrnamentPlaced: () => void;
  onMaxOrnamentsReached: () => void;
  onCatProjectionUpdate: (
    projection: CatProjectionState,
    viewportWidth: number,
    viewportHeight: number,
  ) => void;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createCatShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(size * 0.5, size * 0.5, 2, size * 0.5, size * 0.5, size * 0.5);
    grad.addColorStop(0, 'rgba(14, 10, 7, 1)');
    grad.addColorStop(0.5, 'rgba(14, 10, 7, 0.55)');
    grad.addColorStop(1, 'rgba(14, 10, 7, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function SceneCanvas({
  mode,
  startAtIntro,
  isAtelierInteractive,
  isOrnamentsActActive,
  selectedCollection,
  selectedOrnament,
  ribbonEnabled,
  garlandEnabled,
  garlandColor,
  snowMode,
  actionsRef,
  onPlacedCountChange,
  onOrnamentPlaced,
  onMaxOrnamentsReached,
  onCatProjectionUpdate,
}: SceneCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const lightingRigRef = useRef<LightingRig | null>(null);
  const ornamentsRef = useRef<OrnamentsManager | null>(null);
  const atmosphereRef = useRef<AtmosphereManager | null>(null);
  const requestRenderRef = useRef<(() => void) | null>(null);

  const startAtIntroRef = useRef<boolean>(startAtIntro);
  const modeRef = useRef<SceneMode>(mode);
  const atelierInteractiveRef = useRef<boolean>(isAtelierInteractive);
  const ornamentsActiveRef = useRef<boolean>(isOrnamentsActActive);
  const selectedOrnamentRef = useRef<OrnamentTypeId>(selectedOrnament);
  const onPlacedCountChangeRef = useRef(onPlacedCountChange);
  const onOrnamentPlacedRef = useRef(onOrnamentPlaced);
  const onMaxOrnamentsReachedRef = useRef(onMaxOrnamentsReached);
  const onCatProjectionUpdateRef = useRef(onCatProjectionUpdate);

  const [webglUnavailable, setWebglUnavailable] = useState(false);

  modeRef.current = mode;
  atelierInteractiveRef.current = isAtelierInteractive;
  ornamentsActiveRef.current = isOrnamentsActActive;
  selectedOrnamentRef.current = selectedOrnament;
  onPlacedCountChangeRef.current = onPlacedCountChange;
  onOrnamentPlacedRef.current = onOrnamentPlaced;
  onMaxOrnamentsReachedRef.current = onMaxOrnamentsReached;
  onCatProjectionUpdateRef.current = onCatProjectionUpdate;

  useEffect(() => {
    if (lightingRigRef.current) {
      lightingRigRef.current.setMode(mode);
      requestRenderRef.current?.();
    }
  }, [mode]);

  useEffect(() => {
    if (ornamentsRef.current) {
      ornamentsRef.current.setRibbonVisible(ribbonEnabled);
      requestRenderRef.current?.();
    }
  }, [ribbonEnabled]);

  useEffect(() => {
    if (ornamentsRef.current) {
      ornamentsRef.current.setActiveCollection(selectedCollection);
      requestRenderRef.current?.();
    }
  }, [selectedCollection]);

  useEffect(() => {
    if ((!isOrnamentsActActive || !isAtelierInteractive) && ornamentsRef.current) {
      ornamentsRef.current.setGhostPreview(selectedOrnamentRef.current, null);
      requestRenderRef.current?.();
    }
  }, [isAtelierInteractive, isOrnamentsActActive]);

  useEffect(() => {
    if (atmosphereRef.current) {
      atmosphereRef.current.setGarlandEnabled(garlandEnabled);
      requestRenderRef.current?.();
    }
  }, [garlandEnabled]);

  useEffect(() => {
    if (atmosphereRef.current) {
      atmosphereRef.current.setGarlandColor(garlandColor);
      requestRenderRef.current?.();
    }
  }, [garlandColor]);

  useEffect(() => {
    if (atmosphereRef.current) {
      atmosphereRef.current.setSnowMode(snowMode);
      requestRenderRef.current?.();
    }
  }, [snowMode]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const { isLowPower } = getDeviceTier();

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl && !isLowPower,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true,
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = LIGHTING_PRESETS[modeRef.current].toneMappingExposure;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, isLowPower ? 1.25 : 2),
    );
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.cursor = 'grab';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRenderTarget.texture;
    scene.environmentIntensity = LIGHTING_PRESETS[modeRef.current].envIntensity;
    pmremGenerator.dispose();

    const initialAspect = width / Math.max(1, height);
    const camera = new THREE.PerspectiveCamera(
      getResponsiveCameraFov(initialAspect, width),
      initialAspect,
      CAMERA_CONFIG.near,
      CAMERA_CONFIG.far,
    );
    const initialPose = startAtIntroRef.current
      ? INTRO_CAMERA_START
      : getResponsiveAtelierPose(width, height);
    camera.position.set(...initialPose.position);

    const controls = new OrbitControls(camera, canvas);
    controls.target.set(...initialPose.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = CAMERA_CONFIG.dampingFactor;
    controls.enablePan = false;
    controls.minAzimuthAngle = CAMERA_CONFIG.minAzimuthAngle;
    controls.maxAzimuthAngle = CAMERA_CONFIG.maxAzimuthAngle;
    controls.minPolarAngle = CAMERA_CONFIG.minPolarAngle;
    controls.maxPolarAngle = CAMERA_CONFIG.maxPolarAngle;
    controls.minDistance = CAMERA_CONFIG.minDistance;
    controls.maxDistance = getMaxOrbitDistance(width);
    controls.enabled = !startAtIntroRef.current;
    if (controls.enabled) {
      controls.update();
    } else {
      camera.lookAt(controls.target);
    }

    let needsRender = true;
    let disposed = false;
    let isPageHidden =
      typeof document !== 'undefined' && document.visibilityState === 'hidden';
    let rafId = 0;
    let timerId = 0;
    let isLoopScheduled = false;

    const requestRender = () => {
      needsRender = true;
      if (isPageHidden || disposed) return;
      if (isSoftwareGl && !isLoopScheduled) {
        isLoopScheduled = true;
        afterDraw(tick);
      }
    };
    requestRenderRef.current = requestRender;

    const maxAnisotropy = isSoftwareGl ? 1 : renderer.capabilities.getMaxAnisotropy();
    const textures = createRoomTextures(maxAnisotropy, () => {
      requestRender();
    });

    const room = createRoom(textures, isSoftwareGl);
    scene.add(room.group);

    const tree = createTree(textures, isLowPower);
    scene.add(tree.group);

    const ornaments = createOrnamentsManager(isSoftwareGl, (count) => {
      onPlacedCountChangeRef.current(count);
    });
    ornamentsRef.current = ornaments;
    scene.add(ornaments.group);

    const atmosphere = createAtmosphere(isSoftwareGl, isLowPower);
    atmosphereRef.current = atmosphere;
    scene.add(atmosphere.group);

    const getCatAnchorX = (w: number) => (w < 640 ? 0.82 : CAT_WORLD_POS.x);
    const initialCatX = getCatAnchorX(width);

    // Soft contact shadow disc on the carpet for the fluffy cat companion
    const catShadowTexture = createCatShadowTexture();
    const catShadowMaterial = new THREE.MeshBasicMaterial({
      map: catShadowTexture,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const catShadowMesh = new THREE.Mesh(new THREE.CircleGeometry(0.42, 32), catShadowMaterial);
    catShadowMesh.rotation.x = -Math.PI / 2;
    catShadowMesh.position.set(initialCatX, CAT_SHADOW_POS.y, CAT_SHADOW_POS.z);
    catShadowMesh.renderOrder = 2;
    catShadowMesh.visible = width >= MOBILE_BREAKPOINT_PX;
    scene.add(catShadowMesh);

    const catWorldVec = new THREE.Vector3(initialCatX, CAT_WORLD_POS.y, CAT_WORLD_POS.z);
    const bubbleWorldVec = new THREE.Vector3(initialCatX, BUBBLE_WORLD_POS.y, BUBBLE_WORLD_POS.z);
    const catProjVec = new THREE.Vector3();
    const bubbleProjVec = new THREE.Vector3();

    let viewportW = width;
    let viewportH = height;
    const latestProjection: CatProjectionState = {
      catX: width * 0.65,
      catY: height * 0.68,
      catScale: 1,
      catVisible: true,
      bubbleX: width * 0.65,
      bubbleY: height * 0.5,
      bubbleVisible: true,
    };

    const updateCatProjection = () => {
      camera.updateMatrixWorld();
      catProjVec.copy(catWorldVec).project(camera);
      bubbleProjVec.copy(bubbleWorldVec).project(camera);

      const camDist = camera.position.distanceTo(catWorldVec);
      latestProjection.catX = (catProjVec.x * 0.5 + 0.5) * viewportW;
      latestProjection.catY = (-catProjVec.y * 0.5 + 0.5) * viewportH;
      latestProjection.catScale = computeCatScale(camDist);
      latestProjection.catVisible = catProjVec.z >= -1 && catProjVec.z <= 1;

      latestProjection.bubbleX = (bubbleProjVec.x * 0.5 + 0.5) * viewportW;
      latestProjection.bubbleY = (-bubbleProjVec.y * 0.5 + 0.5) * viewportH;
      latestProjection.bubbleVisible = bubbleProjVec.z >= -1 && bubbleProjVec.z <= 1;

      onCatProjectionUpdateRef.current(latestProjection, viewportW, viewportH);
    };

    interface ActiveCameraFlight {
      fromPos: THREE.Vector3;
      toPos: THREE.Vector3;
      fromTarget: THREE.Vector3;
      toTarget: THREE.Vector3;
      startMs: number;
      durationMs: number;
      easing: 'out' | 'inOut';
      reenableControlsOnEnd: boolean;
      onDone?: () => void;
    }

    let activeFlight: ActiveCameraFlight | null = null;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let reducedMotion = motionQuery.matches;

    const startCameraFlight = (pose: CameraPose, options: FlyToCameraOptions = {}) => {
      const durationMs = Math.max(50, (options.durationSec ?? 1.1) * 1000);
      const easing = options.easing ?? 'inOut';
      const reenableControlsOnEnd = options.reenableControlsOnEnd ?? false;

      if (reducedMotion) {
        activeFlight = null;
        camera.position.set(...pose.position);
        controls.target.set(...pose.target);
        controls.enabled = reenableControlsOnEnd;
        if (controls.enabled) {
          controls.update();
        } else {
          camera.lookAt(controls.target);
        }
        updateCatProjection();
        requestRender();
        options.onDone?.();
        return;
      }

      controls.enabled = false;
      activeFlight = {
        fromPos: camera.position.clone(),
        toPos: new THREE.Vector3(...pose.position),
        fromTarget: controls.target.clone(),
        toTarget: new THREE.Vector3(...pose.target),
        startMs: performance.now(),
        durationMs,
        easing,
        reenableControlsOnEnd,
        onDone: options.onDone,
      };
      requestRender();
    };

    actionsRef.current = {
      autoDecorate: (collectionId) => {
        ornaments.autoDecorate(collectionId, tree.branchTips);
        ornaments.setActiveCollection(collectionId);
        requestRender();
      },
      undoLast: () => {
        if (ornaments.undoLast()) {
          requestRender();
        }
      },
      clearAll: () => {
        ornaments.clearAll();
        requestRender();
      },
      triggerGarlandWave: () => {
        atmosphere.triggerGarlandWave();
        requestRender();
      },
      captureSceneDataUrl: () => {
        renderer.render(scene, camera);
        return renderer.domElement.toDataURL('image/png');
      },
      getCatProjection: () => ({
        ...latestProjection,
        viewportWidth: viewportW,
        viewportHeight: viewportH,
      }),
      startIntroTravelling: (onDone) => {
        startCameraFlight(getResponsiveAtelierPose(viewportW, viewportH), {
          durationSec: 1.5,
          easing: 'out',
          reenableControlsOnEnd: true,
          onDone,
        });
      },
      flyToCamera: (pose, options) => {
        startCameraFlight(pose, options);
      },
      setControlsEnabled: (enabled) => {
        controls.enabled = enabled;
        if (enabled) {
          controls.update();
        }
        requestRender();
      },
    };

    const lightingRig = createLighting(
      scene,
      renderer,
      room,
      tree,
      modeRef.current,
      isSoftwareGl,
      isLowPower,
    );
    lightingRigRef.current = lightingRig;

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting & click (<6px) vs orbit drag detection
    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downButton = 0;
    let isPointerDown = false;
    let lastHoverTime = 0;

    const updateNdc = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1;
      ndc.y = -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1;
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!atelierInteractiveRef.current) return;
      isPointerDown = true;
      downX = e.clientX;
      downY = e.clientY;
      downButton = e.button;
      if (e.button === 0) {
        canvas.style.cursor = 'grabbing';
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (!atelierInteractiveRef.current) {
        if (canvas.style.cursor !== 'default') {
          canvas.style.cursor = 'default';
        }
        return;
      }

      if (isPointerDown) {
        if (Math.hypot(e.clientX - downX, e.clientY - downY) >= 6) {
          ornaments.setGhostPreview(selectedOrnamentRef.current, null);
        }
        return;
      }

      if (!ornamentsActiveRef.current || e.pointerType === 'touch') {
        if (canvas.style.cursor !== 'grab') {
          canvas.style.cursor = 'grab';
        }
        return;
      }

      // Throttle software-GL hover checks slightly so raycasting + redraw stays responsive
      const now = performance.now();
      if (isSoftwareGl && now - lastHoverTime < 65) return;
      lastHoverTime = now;

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObject(ornaments.collisionCone, false);

      if (hits.length > 0) {
        const outwardPoint = pushPointOutward(hits[0].point, 0.04);
        ornaments.setGhostPreview(selectedOrnamentRef.current, outwardPoint);
        canvas.style.cursor =
          ornaments.getPlacedCount() >= TOTAL_ORNAMENT_SLOTS ? 'not-allowed' : 'pointer';
        requestRender();
      } else {
        ornaments.setGhostPreview(selectedOrnamentRef.current, null);
        canvas.style.cursor = 'grab';
        requestRender();
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isPointerDown) return;
      isPointerDown = false;
      canvas.style.cursor = atelierInteractiveRef.current ? 'grab' : 'default';
      if (!atelierInteractiveRef.current) return;

      const moveDist = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moveDist >= 6) return; // Camera orbit drag — do not place or remove

      updateNdc(e.clientX, e.clientY);
      raycaster.setFromCamera(ndc, camera);

      if (downButton === 2) {
        const placedHits = raycaster.intersectObjects(ornaments.placedGroup.children, true);
        if (placedHits.length > 0 && ornaments.removeOrnamentObject(placedHits[0].object)) {
          requestRender();
        }
        return;
      }

      if (downButton === 0 && ornamentsActiveRef.current) {
        const hits = raycaster.intersectObject(ornaments.collisionCone, false);
        if (hits.length > 0) {
          if (ornaments.getPlacedCount() >= TOTAL_ORNAMENT_SLOTS) {
            onMaxOrnamentsReachedRef.current();
          } else {
            const outwardPoint = pushPointOutward(hits[0].point, 0.04);
            if (ornaments.placeOrnament(selectedOrnamentRef.current, outwardPoint)) {
              ornaments.setGhostPreview(selectedOrnamentRef.current, null);
              onOrnamentPlacedRef.current();
              requestRender();
            }
          }
        }
      }
    };

    const handlePointerLeave = () => {
      isPointerDown = false;
      ornaments.setGhostPreview(selectedOrnamentRef.current, null);
      canvas.style.cursor = atelierInteractiveRef.current ? 'grab' : 'default';
      requestRender();
    };

    const handleContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    canvas.addEventListener('pointerdown', handlePointerDown);
    canvas.addEventListener('pointermove', handlePointerMove);
    canvas.addEventListener('pointerup', handlePointerUp);
    canvas.addEventListener('pointerleave', handlePointerLeave);
    canvas.addEventListener('contextmenu', handleContextMenu);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      reducedMotion = e.matches;
      requestRender();
    };
    motionQuery.addEventListener('change', handleMotionChange);

    const handleContextLost = (event: Event) => {
      event.preventDefault();
      setWebglUnavailable(true);
    };
    const handleContextRestored = () => {
      setWebglUnavailable(false);
      requestRender();
    };
    canvas.addEventListener('webglcontextlost', handleContextLost);
    canvas.addEventListener('webglcontextrestored', handleContextRestored);

    const handleControlsChange = () => {
      requestRender();
    };
    controls.addEventListener('change', handleControlsChange);

    const handleResize = () => {
      const prevW = viewportW;
      const prevH = viewportH;
      const nextW = container.clientWidth || window.innerWidth;
      const nextH = container.clientHeight || window.innerHeight;
      viewportW = nextW;
      viewportH = nextH;
      const prevPortrait = prevW / Math.max(1, prevH) < 0.85;
      const nextAspect = nextW / Math.max(1, nextH);
      const nextPortrait = nextAspect < 0.85;
      camera.aspect = nextAspect;
      camera.fov = getResponsiveCameraFov(nextAspect, nextW);
      camera.updateProjectionMatrix();
      controls.maxDistance = getMaxOrbitDistance(nextW);
      const nextCatX = getCatAnchorX(nextW);
      catShadowMesh.position.x = nextCatX;
      catWorldVec.x = nextCatX;
      bubbleWorldVec.x = nextCatX;
      catShadowMesh.visible = nextW >= MOBILE_BREAKPOINT_PX;
      if (
        ((prevW < MOBILE_BREAKPOINT_PX) !== (nextW < MOBILE_BREAKPOINT_PX) ||
          prevPortrait !== nextPortrait) &&
        !activeFlight &&
        controls.enabled
      ) {
        const nextPose = getResponsiveAtelierPose(nextW, nextH);
        camera.position.set(...nextPose.position);
        controls.target.set(...nextPose.target);
        controls.update();
      }
      const nextLowPower = getDeviceTier().isLowPower;
      renderer.setPixelRatio(
        isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, nextLowPower ? 1.25 : 2),
      );
      renderer.setSize(nextW, nextH);
      updateCatProjection();
      renderer.render(scene, camera);
      requestRender();
    };
    window.addEventListener('resize', handleResize);

    const startTimeMs = performance.now();
    let lastTimeMs = startTimeMs;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 16);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 16);
      }
    }

    const tick = () => {
      if (disposed || isPageHidden) return;
      isLoopScheduled = false;

      const nowMs = performance.now();
      const rawDelta = (nowMs - lastTimeMs) / 1000;
      lastTimeMs = nowMs;
      const delta = Math.min(Math.max(rawDelta, 0), isSoftwareGl ? 1.2 : 0.1);
      const elapsed = (nowMs - startTimeMs) / 1000;

      const transitioning = lightingRig.update(delta, elapsed, reducedMotion);
      const ornamentsAnimating = ornaments.update(delta, reducedMotion);
      const atmosphereAnimating = atmosphere.update(delta, elapsed, reducedMotion);

      let cameraAnimating = false;
      if (activeFlight) {
        cameraAnimating = true;
        const flightElapsedMs = Math.max(0, nowMs - activeFlight.startMs);
        const rawT = Math.min(1, flightElapsedMs / activeFlight.durationMs);
        const easedT =
          activeFlight.easing === 'out' ? easeOutCubic(rawT) : easeInOutCubic(rawT);

        camera.position.lerpVectors(activeFlight.fromPos, activeFlight.toPos, easedT);
        controls.target.lerpVectors(activeFlight.fromTarget, activeFlight.toTarget, easedT);
        camera.lookAt(controls.target);

        if (rawT >= 1) {
          const finished = activeFlight;
          activeFlight = null;
          cameraAnimating = false;
          controls.enabled = finished.reenableControlsOnEnd;
          if (controls.enabled) {
            controls.update();
          }
          needsRender = true;
          finished.onDone?.();
        }
      } else if (controls.enabled) {
        controls.update();
      } else {
        camera.lookAt(controls.target);
      }

      updateCatProjection();

      const hasWork =
        needsRender || transitioning || ornamentsAnimating || atmosphereAnimating || cameraAnimating;

      if (!isSoftwareGl || hasWork) {
        renderer.render(scene, camera);
        needsRender = false;
      }

      if (isSoftwareGl) {
        if (hasWork && !isPageHidden) {
          isLoopScheduled = true;
          afterDraw(tick);
        }
      } else if (!isPageHidden) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const handleVisibilityChange = () => {
      if (disposed) return;
      if (document.visibilityState === 'hidden') {
        isPageHidden = true;
        cancelAnimationFrame(rafId);
        clearTimeout(timerId);
        rafId = 0;
        timerId = 0;
        isLoopScheduled = false;
      } else {
        isPageHidden = false;
        lastTimeMs = performance.now();
        needsRender = true;
        if (isSoftwareGl) {
          if (!isLoopScheduled) {
            isLoopScheduled = true;
            afterDraw(tick);
          }
        } else {
          cancelAnimationFrame(rafId);
          rafId = requestAnimationFrame(tick);
        }
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    lightingRig.update(0, 0, reducedMotion);
    updateCatProjection();
    renderer.render(scene, camera);
    needsRender = false;
    if (!isSoftwareGl && !isPageHidden) {
      rafId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('resize', handleResize);
      controls.removeEventListener('change', handleControlsChange);
      motionQuery.removeEventListener('change', handleMotionChange);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerup', handlePointerUp);
      canvas.removeEventListener('pointerleave', handlePointerLeave);
      canvas.removeEventListener('contextmenu', handleContextMenu);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);

      controls.dispose();
      lightingRig.dispose();
      lightingRigRef.current = null;
      ornaments.dispose();
      ornamentsRef.current = null;
      atmosphere.dispose();
      atmosphereRef.current = null;
      catShadowTexture.dispose();
      actionsRef.current = null;
      requestRenderRef.current = null;
      envRenderTarget.dispose();
      textures.dispose();

      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.InstancedMesh) {
          obj.geometry.dispose();
          if (obj.customDepthMaterial) {
            obj.customDepthMaterial.dispose();
          }
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });

      renderer.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, [actionsRef]);

  return (
    <div
      ref={mountRef}
      data-testid="scene-canvas-mount"
      className="absolute inset-0 h-full w-full overflow-hidden bg-[#1E1A16]"
    >
      {webglUnavailable && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-[#1E1A16] px-6 text-center text-[#F4EFE6]">
          <p className="font-display text-3xl font-medium">L&apos;Atelier des Souhaits</p>
          <p className="mt-2 max-w-md text-sm text-[#F4EFE6]/75">
            Le rendu WebGL 3D n&apos;est pas disponible dans ce navigateur.
          </p>
        </div>
      )}
    </div>
  );
}
