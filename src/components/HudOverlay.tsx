import { type MutableRefObject } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Plus, Volume2, VolumeX } from 'lucide-react';
import type { GarlandColorId, GuideAct, LumaMood, SnowMode } from '../scene/atmospherePresets';
import {
  type SceneMode,
  TOTAL_ORNAMENT_SLOTS,
  formatOrnamentCounter,
} from '../scene/lightingPresets';
import type { OrnamentCollectionId, OrnamentTypeId } from '../scene/ornamentCatalog';
import { type ExperienceMode, STORY_CHAPTERS } from '../scene/storyChapters';
import { CatDialogueBubble } from './CatDialogueBubble';
import { FluffyCatCompanion } from './FluffyCatCompanion';
import { MobileAtelierDock } from './MobileAtelierDock';

interface HudOverlayProps {
  mode: SceneMode;
  onModeChange: (mode: SceneMode) => void;
  experienceMode: ExperienceMode;
  onExperienceModeChange: (mode: ExperienceMode) => void;
  storyChapterIndex: number;
  onPrevStoryChapter: () => void;
  onNextStoryChapter: () => void;
  showCatBubble: boolean;
  placedCount: number;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  activeAct: GuideAct;
  onSelectAct: (act: GuideAct) => void;
  onPrevAct: () => void;
  onNextAct: () => void;
  isBubbleCollapsed: boolean;
  onToggleBubbleCollapsed: () => void;
  onCollapseBubble: () => void;
  isMobileViewport: boolean;
  isMobileDockExpanded: boolean;
  onExpandMobileDock: () => void;
  onCollapseMobileDock: () => void;
  catMood: LumaMood;
  lookAtTreeToken: number;
  hasOpenedOrnaments: boolean;
  selectedCollection: OrnamentCollectionId;
  onSelectCollection: (collectionId: OrnamentCollectionId) => void;
  selectedOrnament: OrnamentTypeId;
  onSelectOrnament: (typeId: OrnamentTypeId) => void;
  ribbonEnabled: boolean;
  onToggleRibbon: () => void;
  onAutoDecorate: () => void;
  onUndo: () => void;
  onClear: () => void;
  onOpenOrnamentsFromAnnotation: () => void;
  garlandEnabled: boolean;
  onToggleGarland: () => void;
  garlandColor: GarlandColorId;
  onSelectGarlandColor: (colorId: GarlandColorId) => void;
  snowMode: SnowMode;
  onSelectSnowMode: (mode: SnowMode) => void;
  wishText: string;
  onWishTextChange: (value: string) => void;
  onDownloadPostcard: () => void;
  isExportingPostcard: boolean;
  postcardSaved: boolean;
  limitNoticeVisible: boolean;
  catAnchorRef: MutableRefObject<HTMLDivElement | null>;
  bubbleAnchorRef: MutableRefObject<HTMLDivElement | null>;
  bubbleTailRef: MutableRefObject<HTMLSpanElement | null>;
  catCanvasExportRef: MutableRefObject<HTMLCanvasElement | null>;
}

export function HudOverlay({
  mode,
  onModeChange,
  experienceMode,
  onExperienceModeChange,
  storyChapterIndex,
  onPrevStoryChapter,
  onNextStoryChapter,
  showCatBubble,
  placedCount,
  audioEnabled,
  onToggleAudio,
  activeAct,
  onSelectAct,
  onPrevAct,
  onNextAct,
  isBubbleCollapsed,
  onToggleBubbleCollapsed,
  onCollapseBubble,
  isMobileViewport,
  isMobileDockExpanded,
  onExpandMobileDock,
  onCollapseMobileDock,
  catMood,
  lookAtTreeToken,
  hasOpenedOrnaments,
  selectedCollection,
  onSelectCollection,
  selectedOrnament,
  onSelectOrnament,
  ribbonEnabled,
  onToggleRibbon,
  onAutoDecorate,
  onUndo,
  onClear,
  onOpenOrnamentsFromAnnotation,
  garlandEnabled,
  onToggleGarland,
  garlandColor,
  onSelectGarlandColor,
  snowMode,
  onSelectSnowMode,
  wishText,
  onWishTextChange,
  onDownloadPostcard,
  isExportingPostcard,
  postcardSaved,
  limitNoticeVisible,
  catAnchorRef,
  bubbleAnchorRef,
  bubbleTailRef,
  catCanvasExportRef,
}: HudOverlayProps) {
  const counterLabel = formatOrnamentCounter(placedCount, TOTAL_ORNAMENT_SLOTS);
  const showAnnotation = showCatBubble && placedCount === 0 && !hasOpenedOrnaments;
  const activeChapter = STORY_CHAPTERS[storyChapterIndex] ?? STORY_CHAPTERS[0];

  return (
    <div className="pointer-events-none fixed inset-0 z-10 h-[100dvh] w-screen select-none overflow-hidden px-3 py-3 sm:px-8 sm:py-6">
      {/* Subtle Cinema Radial Vignette & Photographic Micro-Grain */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_center,transparent_58%,rgba(12,10,8,0.85)_100%)] opacity-25"
      />
      <svg
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 h-full w-full opacity-[0.035]"
      >
        <filter id="atelier-cinema-grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.82"
            numOctaves={3}
            stitchTiles="stitch"
          />
        </filter>
        <rect width="100%" height="100%" filter="url(#atelier-cinema-grain)" />
      </svg>

      {/* Top Bar: Title (Left) + Atelier|Histoire (Center) + Lighting, Counter & Audio (Right) */}
      <header className="relative z-20 grid grid-cols-[1fr_auto] items-center gap-x-2 gap-y-2 md:flex md:items-start md:justify-between md:gap-4">
        <div className="col-start-1 row-start-1 min-w-0">
          <h1 className="font-display whitespace-nowrap text-[19px] font-medium leading-[1.05] tracking-[-0.01em] text-[#F4EFE6] [text-shadow:0_2px_14px_rgba(18,14,10,0.62)] sm:text-[23px] lg:text-[34px]">
            L&apos;Atelier des Souhaits
          </h1>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.2em] text-[#F4EFE6]/90 [text-shadow:0_1px_10px_rgba(18,14,10,0.65)] sm:mt-1 sm:text-[11px] sm:tracking-[0.24em]">
            ATELIER DE NOËL
          </p>
        </div>

        {/* Atelier / Histoire Segmented Pill */}
        <div
          role="group"
          aria-label="Mode de visite"
          className="pointer-events-auto col-start-1 row-start-2 flex shrink-0 items-center justify-self-start rounded-full border border-[#F4EFE6]/20 bg-[#1E1A16]/45 p-1 backdrop-blur-md shadow-[0_8px_24px_rgba(15,12,10,0.22)] md:mt-0.5"
        >
          <button
            type="button"
            data-testid="mode-atelier-btn"
            onClick={() => onExperienceModeChange('atelier')}
            aria-pressed={experienceMode === 'atelier'}
            className={`min-h-[36px] whitespace-nowrap rounded-full px-3.5 text-[11px] font-semibold tracking-[0.08em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:px-4 ${
              experienceMode === 'atelier'
                ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                : 'text-[#F4EFE6]/85 hover:text-[#F4EFE6]'
            }`}
          >
            Atelier
          </button>
          <button
            type="button"
            data-testid="mode-histoire-btn"
            onClick={() => onExperienceModeChange('histoire')}
            aria-pressed={experienceMode === 'histoire'}
            className={`min-h-[36px] whitespace-nowrap rounded-full px-3.5 text-[11px] font-semibold tracking-[0.08em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:px-4 ${
              experienceMode === 'histoire'
                ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                : 'text-[#F4EFE6]/85 hover:text-[#F4EFE6]'
            }`}
          >
            Histoire
          </button>
        </div>

        <div className="contents md:flex md:shrink-0 md:items-center md:gap-2.5">
          {/* JOUR / SOIR Segmented Pill */}
          <div
            role="group"
            aria-label="Ambiance lumineuse"
            className="pointer-events-auto col-start-2 row-start-2 flex shrink-0 items-center justify-self-end rounded-full border border-[#F4EFE6]/20 bg-[#1E1A16]/45 p-1 backdrop-blur-md shadow-[0_8px_24px_rgba(15,12,10,0.22)]"
          >
            <button
              type="button"
              onClick={() => onModeChange('day')}
              aria-pressed={mode === 'day'}
              className={`min-h-[36px] min-w-[50px] whitespace-nowrap rounded-full px-3 text-[11px] font-semibold tracking-[0.12em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:min-w-[54px] sm:px-4 ${
                mode === 'day'
                  ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                  : 'text-[#F4EFE6]/85 hover:text-[#F4EFE6]'
              }`}
            >
              JOUR
            </button>
            <button
              type="button"
              onClick={() => onModeChange('evening')}
              aria-pressed={mode === 'evening'}
              className={`min-h-[36px] min-w-[50px] whitespace-nowrap rounded-full px-3 text-[11px] font-semibold tracking-[0.12em] transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:min-w-[54px] sm:px-4 ${
                mode === 'evening'
                  ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                  : 'text-[#F4EFE6]/85 hover:text-[#F4EFE6]'
              }`}
            >
              SOIR
            </button>
          </div>

          <div className="pointer-events-auto col-start-2 row-start-1 flex shrink-0 items-center justify-self-end gap-1.5 sm:gap-2.5">
            {/* Ornament Counter Badge */}
            <div
              data-testid="ornament-counter"
              aria-label={`Ornements placés : ${placedCount} sur ${TOTAL_ORNAMENT_SLOTS}`}
              className="flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full border border-[#F4EFE6]/20 bg-[#1E1A16]/45 px-3 text-[11px] font-medium tracking-[0.12em] text-[#F4EFE6] tabular-nums backdrop-blur-md shadow-[0_8px_24px_rgba(15,12,10,0.22)] sm:min-h-[44px] sm:px-4 sm:text-xs"
            >
              {counterLabel}
            </div>

            {/* Round Audio Toggle Button */}
            <button
              type="button"
              onClick={onToggleAudio}
              aria-pressed={audioEnabled}
              aria-label={audioEnabled ? "Couper l'ambiance sonore" : "Activer l'ambiance sonore"}
              className={`flex min-h-[40px] min-w-[40px] items-center justify-center rounded-full border backdrop-blur-md transition-all duration-200 shadow-[0_8px_24px_rgba(15,12,10,0.22)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] sm:min-h-[44px] sm:min-w-[44px] ${
                audioEnabled
                  ? 'border-[#F4EFE6]/25 bg-[#1E1A16]/45 text-[#F4EFE6] hover:bg-[#1E1A16]/60'
                  : 'border-[#F4EFE6]/20 bg-[#1E1A16]/55 text-[#F4EFE6]/65 hover:text-[#F4EFE6]'
              }`}
            >
              {audioEnabled ? (
                <Volume2 className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <VolumeX className="h-[18px] w-[18px]" strokeWidth={1.5} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Limit Notice (below header so it never overlaps mobile 2-row header or floor) */}
      {limitNoticeVisible && (
        <div
          role="status"
          className="pointer-events-none fixed left-1/2 top-[116px] z-20 max-w-[calc(100vw-24px)] -translate-x-1/2 rounded-full border border-[#D8B67A]/40 bg-[#1E1A16]/85 px-4 py-1.5 text-center text-xs font-medium text-[#F4EFE6] backdrop-blur-md shadow-lg sm:top-20"
        >
          16 / 16 ornements posés — clic droit sur un ornement pour le retirer
        </div>
      )}

      {/* Editorial Dashed Micro-Annotation ("Velours & Or +") on quiet left side of tree */}
      {showAnnotation && (
        <div className="pointer-events-auto fixed left-[8%] top-[36%] z-10 flex items-center transition-opacity duration-300 motion-reduce:transition-none sm:left-[26%] sm:top-[27%]">
          <button
            type="button"
            data-testid="velvet-annotation-pill"
            onClick={onOpenOrnamentsFromAnnotation}
            className="flex min-h-[44px] items-center gap-2 whitespace-nowrap rounded-full border border-[#F4EFE6]/30 bg-[#1E1A16]/55 px-4 text-xs font-medium tracking-[0.04em] text-[#F4EFE6] backdrop-blur-md shadow-[0_10px_28px_rgba(12,10,8,0.28)] transition-all duration-200 hover:border-[#D8B67A]/70 hover:bg-[#1E1A16]/75 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
          >
            <span>Velours &amp; Or</span>
            <Plus className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
          </button>
          <svg
            viewBox="0 0 88 52"
            className="-ml-1 mt-5 h-11 w-16 shrink-0 sm:h-13 sm:w-20"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M2 10 C36 8, 60 20, 80 44"
              stroke="#F4EFE6"
              strokeOpacity="0.82"
              strokeWidth="1.25"
              strokeDasharray="3 4"
              strokeLinecap="round"
            />
            <polygon points="84,47 75,44 81,38" fill="#F4EFE6" fillOpacity="0.85" />
          </svg>
        </div>
      )}

      {/* Editorial Left Chapter Card in Histoire Mode */}
      {experienceMode === 'histoire' && (
        <aside
          data-testid="story-chapter-card"
          aria-label="Récit de l'Atelier"
          className="pointer-events-auto fixed bottom-4 left-3 z-20 w-[calc(100vw-24px)] max-w-[310px] rounded-2xl border border-[#F4EFE6]/20 bg-[#1E1A16]/70 p-5 text-[#F4EFE6] backdrop-blur-xl shadow-[0_18px_44px_rgba(10,8,6,0.45)] sm:bottom-auto sm:left-8 sm:top-1/2 sm:-translate-y-1/2"
        >
          <div className="flex items-center justify-between gap-2">
            <span
              data-testid="story-chapter-number"
              className="text-[11px] font-semibold uppercase tracking-[0.2em] text-[#D8B67A] tabular-nums"
            >
              {activeChapter.numberLabel}
            </span>
            <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-[#F4EFE6]/60">
              Histoire
            </span>
          </div>

          <h2 className="font-display mt-2 text-2xl font-medium leading-[1.12] text-[#F4EFE6]">
            {activeChapter.title}
          </h2>

          <p className="mt-2.5 text-[13px] leading-[1.55] text-[#F4EFE6]/85">
            {activeChapter.description}
          </p>

          <div className="mt-4 flex items-center gap-2">
            <button
              type="button"
              data-testid="story-prev-btn"
              onClick={onPrevStoryChapter}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#F4EFE6]/20 bg-[#F4EFE6]/8 px-3 text-xs font-medium text-[#F4EFE6] transition-colors hover:border-[#F4EFE6]/40 hover:bg-[#F4EFE6]/16 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              <ChevronLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Précédent</span>
            </button>
            <button
              type="button"
              data-testid="story-next-btn"
              onClick={onNextStoryChapter}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D8B67A]/45 bg-[#D8B67A]/16 px-3 text-xs font-semibold text-[#F4EFE6] transition-colors hover:border-[#D8B67A] hover:bg-[#D8B67A] hover:text-[#1E1A16] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              <span>Suivant</span>
              <ChevronRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-testid="story-exit-btn"
            onClick={() => onExperienceModeChange('atelier')}
            className="mt-2.5 flex min-h-[40px] w-full items-center justify-center gap-2 rounded-full border border-[#F4EFE6]/15 bg-transparent px-3 text-xs font-medium text-[#F4EFE6]/80 transition-colors hover:border-[#F4EFE6]/35 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
          >
            <ArrowLeft className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            <span>Retour à l&apos;Atelier</span>
          </button>
        </aside>
      )}

      {/* 3D-Projected Fluffy Cat on Carpet (Desktop lg+) / Compact w-16 h-16 Corner Companion (< lg) */}
      <div
        ref={catAnchorRef}
        data-testid="cat-anchor-wrapper"
        className={`fixed z-20 lg:left-0 lg:top-0 lg:z-10 lg:origin-center lg:will-change-transform ${
          showCatBubble
            ? 'pointer-events-auto max-lg:bottom-[130px] max-lg:right-3 max-lg:flex max-lg:h-16 max-lg:w-16 max-lg:items-center max-lg:justify-center'
            : 'pointer-events-none max-lg:hidden'
        }`}
      >
        <div
          className={`transition-opacity duration-200 max-lg:origin-center max-lg:scale-[0.6667] ${
            isMobileDockExpanded ? 'max-lg:pointer-events-none max-lg:opacity-0' : ''
          }`}
        >
          <FluffyCatCompanion
            mood={catMood}
            isBubbleCollapsed={
              showCatBubble
                ? isMobileViewport
                  ? !isMobileDockExpanded
                  : isBubbleCollapsed
                : false
            }
            lookAtTreeToken={lookAtTreeToken}
            onToggleBubble={onToggleBubbleCollapsed}
            canvasExportRef={catCanvasExportRef}
          />
        </div>
      </div>

      {/* Desktop Only (lg:): 3D-Projected Smoked-Glass Dialogue Bubble Above the Cat */}
      {showCatBubble && !isBubbleCollapsed && (
        <div
          ref={bubbleAnchorRef}
          className="pointer-events-auto fixed left-0 top-0 z-20 hidden will-change-transform lg:block"
        >
          <CatDialogueBubble
            tailRef={bubbleTailRef}
            activeAct={activeAct}
            onSelectAct={onSelectAct}
            onPrevAct={onPrevAct}
            onNextAct={onNextAct}
            onCollapse={onCollapseBubble}
            placedCount={placedCount}
            selectedCollection={selectedCollection}
            onSelectCollection={onSelectCollection}
            selectedOrnament={selectedOrnament}
            onSelectOrnament={onSelectOrnament}
            ribbonEnabled={ribbonEnabled}
            onToggleRibbon={onToggleRibbon}
            onAutoDecorate={onAutoDecorate}
            onUndo={onUndo}
            onClear={onClear}
            garlandEnabled={garlandEnabled}
            onToggleGarland={onToggleGarland}
            garlandColor={garlandColor}
            onSelectGarlandColor={onSelectGarlandColor}
            mode={mode}
            onModeChange={onModeChange}
            snowMode={snowMode}
            onSelectSnowMode={onSelectSnowMode}
            wishText={wishText}
            onWishTextChange={onWishTextChange}
            onDownloadPostcard={onDownloadPostcard}
            isExportingPostcard={isExportingPostcard}
            postcardSaved={postcardSaved}
          />
        </div>
      )}

      {/* Mobile Only (< md): Compact Bottom Dock + Expandable Options Sheet */}
      {showCatBubble && (
        <MobileAtelierDock
          isExpanded={isMobileDockExpanded}
          onExpand={onExpandMobileDock}
          onCollapse={onCollapseMobileDock}
          activeAct={activeAct}
          onSelectAct={onSelectAct}
          onPrevAct={onPrevAct}
          onNextAct={onNextAct}
          placedCount={placedCount}
          selectedCollection={selectedCollection}
          onSelectCollection={onSelectCollection}
          selectedOrnament={selectedOrnament}
          onSelectOrnament={onSelectOrnament}
          ribbonEnabled={ribbonEnabled}
          onToggleRibbon={onToggleRibbon}
          onAutoDecorate={onAutoDecorate}
          onUndo={onUndo}
          onClear={onClear}
          garlandEnabled={garlandEnabled}
          onToggleGarland={onToggleGarland}
          garlandColor={garlandColor}
          onSelectGarlandColor={onSelectGarlandColor}
          mode={mode}
          onModeChange={onModeChange}
          snowMode={snowMode}
          onSelectSnowMode={onSelectSnowMode}
          wishText={wishText}
          onWishTextChange={onWishTextChange}
          onDownloadPostcard={onDownloadPostcard}
          isExportingPostcard={isExportingPostcard}
          postcardSaved={postcardSaved}
        />
      )}
    </div>
  );
}
