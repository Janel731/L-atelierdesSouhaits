import { Suspense, lazy, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createSoundEngine, type SoundEngine } from './audio/soundEngine';
import { IntroOverlay } from './components/IntroOverlay';
import { PostcardPreviewModal } from './components/PostcardPreviewModal';
import type { SceneCanvasActions } from './components/SceneCanvas';
import { WelcomeModal } from './components/WelcomeModal';

const SceneCanvas = lazy(() =>
  import('./components/SceneCanvas').then((m) => ({ default: m.SceneCanvas })),
);
const HudOverlay = lazy(() =>
  import('./components/HudOverlay').then((m) => ({ default: m.HudOverlay })),
);
import {
  GUIDE_ACTS,
  type GarlandColorId,
  type GuideAct,
  type LumaMood,
  type SnowMode,
  getNextAct,
} from './scene/atmospherePresets';
import { type CatProjectionState, clampBubbleAnchor } from './scene/catAnchor';
import type { SceneMode } from './scene/lightingPresets';
import {
  type OrnamentCollectionId,
  type OrnamentTypeId,
  getOrnamentsForCollection,
} from './scene/ornamentCatalog';
import {
  type ExperienceMode,
  MOBILE_BREAKPOINT_PX,
  STORY_CHAPTERS,
  getResponsiveAtelierPose,
  stepStoryChapterIndex,
} from './scene/storyChapters';
import { DEFAULT_POSTCARD_WISH, generatePostcardDataUrl } from './utils/exportPostcard';

type AppStage = 'intro' | 'welcome' | 'travelling' | 'atelier';

function shouldAutostart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [stage, setStage] = useState<AppStage>(() => (shouldAutostart() ? 'atelier' : 'intro'));
  const [mountScene, setMountScene] = useState<boolean>(() => shouldAutostart());
  const [experienceMode, setExperienceMode] = useState<ExperienceMode>('atelier');
  const [storyChapterIndex, setStoryChapterIndex] = useState<number>(0);

  const [mode, setMode] = useState<SceneMode>('day');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [activeAct, setActiveAct] = useState<GuideAct>('ornaments');
  const [isBubbleCollapsed, setIsBubbleCollapsed] = useState<boolean>(false);
  const [isMobileViewport, setIsMobileViewport] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < MOBILE_BREAKPOINT_PX : false,
  );
  const [isMobileDockExpanded, setIsMobileDockExpanded] = useState<boolean>(false);
  const [hasOpenedOrnaments, setHasOpenedOrnaments] = useState<boolean>(false);
  const [selectedCollection, setSelectedCollection] = useState<OrnamentCollectionId>('velvet-gold');
  const [selectedOrnament, setSelectedOrnament] = useState<OrnamentTypeId>('bow-burgundy');
  const [ribbonEnabled, setRibbonEnabled] = useState<boolean>(false);
  const [garlandEnabled, setGarlandEnabled] = useState<boolean>(false);
  const [garlandColor, setGarlandColor] = useState<GarlandColorId>('warm-gold');
  const [snowMode, setSnowMode] = useState<SnowMode>('calm');
  const [wishText, setWishText] = useState<string>(DEFAULT_POSTCARD_WISH);
  const [isExportingPostcard, setIsExportingPostcard] = useState<boolean>(false);
  const [postcardPreviewUrl, setPostcardPreviewUrl] = useState<string | null>(null);
  const [postcardSaved, setPostcardSaved] = useState<boolean>(false);
  const [placedCount, setPlacedCount] = useState<number>(0);
  const [limitNoticeVisible, setLimitNoticeVisible] = useState<boolean>(false);
  const [transientMood, setTransientMood] = useState<LumaMood | null>(null);
  const [lookAtTreeToken, setLookAtTreeToken] = useState<number>(0);

  const canvasActionsRef = useRef<SceneCanvasActions | null>(null);
  const soundEngineRef = useRef<SoundEngine | null>(null);
  const catAnchorRef = useRef<HTMLDivElement | null>(null);
  const bubbleAnchorRef = useRef<HTMLDivElement | null>(null);
  const bubbleTailRef = useRef<HTMLSpanElement | null>(null);
  const catCanvasExportRef = useRef<HTMLCanvasElement | null>(null);

  const lastProjectionRef = useRef<{
    projection: CatProjectionState;
    viewportW: number;
    viewportH: number;
  } | null>(null);

  const limitTimerRef = useRef<number>(0);
  const moodTimerRef = useRef<number>(0);
  const savedTimerRef = useRef<number>(0);
  const travellingGuardRef = useRef<number>(0);

  useEffect(() => {
    const engine = createSoundEngine();
    soundEngineRef.current = engine;
    return () => {
      window.clearTimeout(limitTimerRef.current);
      window.clearTimeout(moodTimerRef.current);
      window.clearTimeout(savedTimerRef.current);
      window.clearTimeout(travellingGuardRef.current);
      engine.dispose();
      soundEngineRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (mountScene) return;
    const timerId = window.setTimeout(() => {
      setMountScene(true);
    }, 3200);
    return () => window.clearTimeout(timerId);
  }, [mountScene]);

  useEffect(() => {
    soundEngineRef.current?.setMuted(!audioEnabled);
  }, [audioEnabled]);

  useEffect(() => {
    const updateMobileFlag = () => {
      setIsMobileViewport(window.innerWidth < MOBILE_BREAKPOINT_PX);
    };
    updateMobileFlag();
    window.addEventListener('resize', updateMobileFlag);
    return () => window.removeEventListener('resize', updateMobileFlag);
  }, []);

  const applyProjectionToDom = useCallback(
    (projection: CatProjectionState, viewportW: number, viewportH: number) => {
      lastProjectionRef.current = {
        projection: { ...projection },
        viewportW,
        viewportH,
      };

      const isMobile = viewportW < MOBILE_BREAKPOINT_PX;
      const catEl = catAnchorRef.current;
      if (catEl) {
        if (isMobile) {
          catEl.style.transform = '';
          catEl.style.opacity = '';
        } else {
          catEl.style.transform = `translate3d(${projection.catX.toFixed(1)}px, ${projection.catY.toFixed(1)}px, 0) translate(-50%, -49%) scale(${projection.catScale.toFixed(3)})`;
          catEl.style.opacity = projection.catVisible ? '1' : '0';
        }
      }

      const bubbleEl = bubbleAnchorRef.current;
      if (bubbleEl) {
        if (viewportW < 640) {
          bubbleEl.style.transform = '';
          bubbleEl.style.opacity = projection.bubbleVisible ? '1' : '0';
          bubbleEl.style.pointerEvents = projection.bubbleVisible ? 'auto' : 'none';
        } else {
          const bubbleW = bubbleEl.offsetWidth || 330;
          const bubbleH = bubbleEl.offsetHeight || 220;
          const clamped = clampBubbleAnchor(
            projection.bubbleX,
            projection.bubbleY,
            bubbleW,
            bubbleH,
            viewportW,
            viewportH,
            16,
          );
          bubbleEl.style.transform = `translate3d(${clamped.left.toFixed(1)}px, ${clamped.top.toFixed(1)}px, 0)`;
          bubbleEl.style.opacity = projection.bubbleVisible ? '1' : '0';
          bubbleEl.style.pointerEvents = projection.bubbleVisible ? 'auto' : 'none';

          if (bubbleTailRef.current) {
            bubbleTailRef.current.style.transform = `translate3d(${clamped.tailOffsetX.toFixed(1)}px, 0, 0) translateX(-50%)`;
          }
        }
      }
    },
    [],
  );

  useLayoutEffect(() => {
    if (lastProjectionRef.current) {
      const { projection, viewportW, viewportH } = lastProjectionRef.current;
      applyProjectionToDom(projection, viewportW, viewportH);
    }
  }, [
    activeAct,
    applyProjectionToDom,
    experienceMode,
    isBubbleCollapsed,
    placedCount,
    postcardSaved,
    selectedCollection,
    stage,
  ]);

  const pulseCatMood = useCallback((mood: LumaMood, durationMs = 1200) => {
    setTransientMood(mood);
    window.clearTimeout(moodTimerRef.current);
    moodTimerRef.current = window.setTimeout(() => {
      setTransientMood(null);
    }, durationMs);
  }, []);

  const effectiveCatMood: LumaMood =
    transientMood ??
    (activeAct === 'light'
      ? 'glow'
      : activeAct === 'snow' || snowMode !== 'calm'
        ? 'snow'
        : 'idle');

  const handleSelectAct = useCallback((act: GuideAct) => {
    setActiveAct(act);
    setIsBubbleCollapsed(false);
    if (act === 'ornaments') {
      setHasOpenedOrnaments(true);
    }
    soundEngineRef.current?.playChime('soft');
  }, []);

  const handlePrevAct = useCallback(() => {
    const idx = GUIDE_ACTS.findIndex((a) => a.id === activeAct);
    if (idx > 0) {
      setActiveAct(GUIDE_ACTS[idx - 1].id);
      setIsBubbleCollapsed(false);
      soundEngineRef.current?.playChime('soft');
    }
  }, [activeAct]);

  const handleNextAct = useCallback(() => {
    const next = getNextAct(activeAct);
    setActiveAct(next);
    setIsBubbleCollapsed(false);
    if (next === 'ornaments') {
      setHasOpenedOrnaments(true);
    }
    soundEngineRef.current?.playChime('soft');
  }, [activeAct]);

  const handleIntroStartEnter = useCallback(() => {
    setMountScene(true);
    soundEngineRef.current?.unlock();
    soundEngineRef.current?.playChime('soft');
  }, []);

  const handleIntroRevealComplete = useCallback(() => {
    setMountScene(true);
  }, []);

  const handleIntroCurtainFaded = useCallback(() => {
    setStage((prev) => (prev === 'intro' ? 'welcome' : prev));
  }, []);

  const finishTravelling = useCallback(() => {
    window.clearTimeout(travellingGuardRef.current);
    travellingGuardRef.current = 0;
    setStage((prev) => (prev === 'travelling' ? 'atelier' : prev));
  }, []);

  const handleWelcomeStartAtelier = useCallback(() => {
    setMountScene(true);
    setStage('travelling');
    soundEngineRef.current?.unlock();
    soundEngineRef.current?.playChime('soft');

    window.clearTimeout(travellingGuardRef.current);
    travellingGuardRef.current = window.setTimeout(() => {
      finishTravelling();
    }, 1800);

    if (canvasActionsRef.current) {
      canvasActionsRef.current.startIntroTravelling(finishTravelling);
    } else {
      finishTravelling();
    }
  }, [finishTravelling]);

  const handleExperienceModeChange = useCallback((nextMode: ExperienceMode) => {
    setExperienceMode(nextMode);
    soundEngineRef.current?.playChime('soft');
    if (nextMode === 'histoire') {
      setStoryChapterIndex(0);
      const firstChapter = STORY_CHAPTERS[0];
      if (firstChapter.suggestedMode) {
        setMode(firstChapter.suggestedMode);
      }
      canvasActionsRef.current?.flyToCamera(firstChapter.camera, {
        durationSec: 1.1,
        easing: 'inOut',
        reenableControlsOnEnd: false,
      });
    } else {
      canvasActionsRef.current?.flyToCamera(
        getResponsiveAtelierPose(window.innerWidth, window.innerHeight),
        {
          durationSec: 1.1,
          easing: 'inOut',
          reenableControlsOnEnd: true,
        },
      );
    }
  }, []);

  const handleStepStoryChapter = useCallback(
    (delta: -1 | 1) => {
      const nextIndex = stepStoryChapterIndex(storyChapterIndex, delta);
      setStoryChapterIndex(nextIndex);
      const nextChapter = STORY_CHAPTERS[nextIndex];
      if (nextChapter.suggestedMode) {
        setMode(nextChapter.suggestedMode);
      }
      soundEngineRef.current?.playChime('soft');
      canvasActionsRef.current?.flyToCamera(nextChapter.camera, {
        durationSec: 1.1,
        easing: 'inOut',
        reenableControlsOnEnd: false,
      });
    },
    [storyChapterIndex],
  );

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (postcardPreviewUrl) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === 'Escape' && stage === 'atelier' && experienceMode === 'atelier') {
        if (isMobileViewport && isMobileDockExpanded) {
          setIsMobileDockExpanded(false);
          soundEngineRef.current?.playChime('soft');
          return;
        }
        if (!isMobileViewport && !isBubbleCollapsed) {
          setIsBubbleCollapsed(true);
          soundEngineRef.current?.playChime('soft');
          return;
        }
      }

      if (stage === 'atelier' && experienceMode === 'histoire') {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleStepStoryChapter(1);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handleStepStoryChapter(-1);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    experienceMode,
    handleStepStoryChapter,
    isBubbleCollapsed,
    isMobileDockExpanded,
    isMobileViewport,
    postcardPreviewUrl,
    stage,
  ]);

  const handleToggleBubble = useCallback(() => {
    if (isMobileViewport) {
      setIsMobileDockExpanded((prev) => !prev);
    } else {
      setIsBubbleCollapsed((prev) => !prev);
    }
    soundEngineRef.current?.playChime('soft');
  }, [isMobileViewport]);

  const handleCollapseBubble = useCallback(() => {
    setIsBubbleCollapsed(true);
    soundEngineRef.current?.playChime('soft');
  }, []);

  const handleOpenOrnamentsFromAnnotation = useCallback(() => {
    setActiveAct('ornaments');
    setIsBubbleCollapsed(false);
    setIsMobileDockExpanded(true);
    setHasOpenedOrnaments(true);
  }, []);

  const handleSelectCollection = useCallback((collectionId: OrnamentCollectionId) => {
    setSelectedCollection(collectionId);
    setHasOpenedOrnaments(true);
    const items = getOrnamentsForCollection(collectionId);
    if (items.length > 0) {
      setSelectedOrnament(items[0].id);
    }
  }, []);

  const handleAutoDecorate = useCallback(() => {
    setHasOpenedOrnaments(true);
    canvasActionsRef.current?.autoDecorate(selectedCollection);
    pulseCatMood('happy', 1300);
    setLookAtTreeToken((t) => t + 1);
    soundEngineRef.current?.playChime('ornament');
  }, [pulseCatMood, selectedCollection]);

  const handleOrnamentPlaced = useCallback(() => {
    setHasOpenedOrnaments(true);
    pulseCatMood('happy', 1200);
    setLookAtTreeToken((t) => t + 1);
    soundEngineRef.current?.playChime('ornament');
  }, [pulseCatMood]);

  const handleUndo = useCallback(() => {
    canvasActionsRef.current?.undoLast();
  }, []);

  const handleClear = useCallback(() => {
    canvasActionsRef.current?.clearAll();
  }, []);

  const handleToggleGarland = useCallback(() => {
    setGarlandEnabled((prev) => {
      const next = !prev;
      if (next) {
        pulseCatMood('glow', 1600);
        soundEngineRef.current?.playChime('light');
        window.setTimeout(() => {
          canvasActionsRef.current?.triggerGarlandWave();
        }, 0);
      }
      return next;
    });
  }, [pulseCatMood]);

  const handleSelectGarlandColor = useCallback(
    (colorId: GarlandColorId) => {
      setGarlandColor(colorId);
      setGarlandEnabled(true);
      pulseCatMood('glow', 1500);
      soundEngineRef.current?.playChime('light');
      window.setTimeout(() => {
        canvasActionsRef.current?.triggerGarlandWave();
      }, 0);
    },
    [pulseCatMood],
  );

  const handleSelectSnowMode = useCallback(
    (nextSnow: SnowMode) => {
      setSnowMode(nextSnow);
      if (nextSnow !== 'calm') {
        pulseCatMood('snow', 1400);
        soundEngineRef.current?.playChime('snow');
      } else {
        setTransientMood(null);
      }
    },
    [pulseCatMood],
  );

  const handleCreatePostcard = useCallback(async () => {
    if (!canvasActionsRef.current || isExportingPostcard) return;
    setIsExportingPostcard(true);
    pulseCatMood('photo', 1800);
    try {
      // Allow 2 animation frames so React commits mood='photo' and the wink paints onto the cat canvas
      await new Promise<void>((resolve) => {
        window.requestAnimationFrame(() => {
          window.requestAnimationFrame(() => resolve());
        });
      });
      const sceneDataUrl = canvasActionsRef.current.captureSceneDataUrl();
      const proj = canvasActionsRef.current.getCatProjection();
      const catCanvas = catCanvasExportRef.current;
      const dataUrl = await generatePostcardDataUrl({
        sceneDataUrl,
        wishText,
        catSnapshot: catCanvas
          ? {
              canvas: catCanvas,
              screenX: proj.catX,
              screenY: proj.catY,
              scale: proj.catScale,
              visible: proj.catVisible,
              viewportWidth: proj.viewportWidth,
              viewportHeight: proj.viewportHeight,
            }
          : null,
      });
      pulseCatMood('happy', 1400);
      if (audioEnabled) {
        soundEngineRef.current?.unlock();
        soundEngineRef.current?.playChime('photo');
      }
      setPostcardPreviewUrl(dataUrl);
    } finally {
      setIsExportingPostcard(false);
    }
  }, [audioEnabled, isExportingPostcard, pulseCatMood, wishText]);

  const handlePostcardDownloaded = useCallback(() => {
    setPostcardSaved(true);
    window.clearTimeout(savedTimerRef.current);
    savedTimerRef.current = window.setTimeout(() => {
      setPostcardSaved(false);
    }, 3200);
  }, []);

  const handleMaxOrnamentsReached = useCallback(() => {
    setLimitNoticeVisible(true);
    window.clearTimeout(limitTimerRef.current);
    limitTimerRef.current = window.setTimeout(() => {
      setLimitNoticeVisible(false);
    }, 2400);
  }, []);

  const showCatBubble = stage === 'atelier' && experienceMode === 'atelier';

  return (
    <main
      className="relative h-[100dvh] w-screen overflow-hidden bg-[#1E1A16]"
      data-mode={mode}
      data-active-act={activeAct}
      data-audio={audioEnabled ? 'on' : 'off'}
      data-intro={stage}
      data-experience-mode={experienceMode}
      data-story-chapter={storyChapterIndex}
    >
      {mountScene && (
        <Suspense fallback={null}>
          <SceneCanvas
            mode={mode}
            startAtIntro={stage !== 'atelier'}
            isAtelierInteractive={stage === 'atelier' && experienceMode === 'atelier'}
            isOrnamentsActActive={activeAct === 'ornaments'}
            selectedCollection={selectedCollection}
            selectedOrnament={selectedOrnament}
            ribbonEnabled={ribbonEnabled}
            garlandEnabled={garlandEnabled}
            garlandColor={garlandColor}
            snowMode={snowMode}
            actionsRef={canvasActionsRef}
            onPlacedCountChange={setPlacedCount}
            onOrnamentPlaced={handleOrnamentPlaced}
            onMaxOrnamentsReached={handleMaxOrnamentsReached}
            onCatProjectionUpdate={applyProjectionToDom}
          />
          <HudOverlay
            mode={mode}
            onModeChange={setMode}
            experienceMode={experienceMode}
            onExperienceModeChange={handleExperienceModeChange}
            storyChapterIndex={storyChapterIndex}
            onPrevStoryChapter={() => handleStepStoryChapter(-1)}
            onNextStoryChapter={() => handleStepStoryChapter(1)}
            showCatBubble={showCatBubble}
            placedCount={placedCount}
            audioEnabled={audioEnabled}
            onToggleAudio={() => {
              soundEngineRef.current?.unlock();
              setAudioEnabled((prev) => !prev);
            }}
            activeAct={activeAct}
            onSelectAct={handleSelectAct}
            onPrevAct={handlePrevAct}
            onNextAct={handleNextAct}
            isBubbleCollapsed={isBubbleCollapsed}
            onToggleBubbleCollapsed={handleToggleBubble}
            onCollapseBubble={handleCollapseBubble}
            isMobileViewport={isMobileViewport}
            isMobileDockExpanded={isMobileDockExpanded}
            onExpandMobileDock={() => {
              setIsMobileDockExpanded(true);
              soundEngineRef.current?.playChime('soft');
            }}
            onCollapseMobileDock={() => {
              setIsMobileDockExpanded(false);
              soundEngineRef.current?.playChime('soft');
            }}
            catMood={effectiveCatMood}
            lookAtTreeToken={lookAtTreeToken}
            hasOpenedOrnaments={hasOpenedOrnaments}
            selectedCollection={selectedCollection}
            onSelectCollection={handleSelectCollection}
            selectedOrnament={selectedOrnament}
            onSelectOrnament={setSelectedOrnament}
            ribbonEnabled={ribbonEnabled}
            onToggleRibbon={() => setRibbonEnabled((prev) => !prev)}
            onAutoDecorate={handleAutoDecorate}
            onUndo={handleUndo}
            onClear={handleClear}
            onOpenOrnamentsFromAnnotation={handleOpenOrnamentsFromAnnotation}
            garlandEnabled={garlandEnabled}
            onToggleGarland={handleToggleGarland}
            garlandColor={garlandColor}
            onSelectGarlandColor={handleSelectGarlandColor}
            snowMode={snowMode}
            onSelectSnowMode={handleSelectSnowMode}
            wishText={wishText}
            onWishTextChange={setWishText}
            onDownloadPostcard={handleCreatePostcard}
            isExportingPostcard={isExportingPostcard}
            postcardSaved={postcardSaved}
            limitNoticeVisible={limitNoticeVisible}
            catAnchorRef={catAnchorRef}
            bubbleAnchorRef={bubbleAnchorRef}
            bubbleTailRef={bubbleTailRef}
            catCanvasExportRef={catCanvasExportRef}
          />
        </Suspense>
      )}
      {stage === 'welcome' && (
        <WelcomeModal onStartAtelier={handleWelcomeStartAtelier} />
      )}
      {stage === 'intro' && (
        <IntroOverlay
          onStartEnter={handleIntroStartEnter}
          onCurtainFaded={handleIntroCurtainFaded}
          onRevealComplete={handleIntroRevealComplete}
        />
      )}
      {postcardPreviewUrl && (
        <PostcardPreviewModal
          postcardDataUrl={postcardPreviewUrl}
          onClose={() => setPostcardPreviewUrl(null)}
          onDownloaded={handlePostcardDownloaded}
        />
      )}
    </main>
  );
}
