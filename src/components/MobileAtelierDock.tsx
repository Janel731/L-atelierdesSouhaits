import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronUp,
  Download,
  Moon,
  Ribbon,
  SlidersHorizontal,
  Snowflake,
  Sparkles,
  Sun,
  Trash2,
  Undo2,
  Wind,
  X,
} from 'lucide-react';
import {
  GARLAND_PALETTES,
  GUIDE_ACTS,
  type GarlandColorId,
  type GuideAct,
  SNOW_MODES,
  type SnowMode,
} from '../scene/atmospherePresets';
import { getCatDialogueLine } from '../scene/catAnchor';
import type { SceneMode } from '../scene/lightingPresets';
import {
  ORNAMENT_COLLECTIONS,
  type OrnamentCollectionId,
  type OrnamentTypeId,
  getOrnamentsForCollection,
} from '../scene/ornamentCatalog';
import { MAX_POSTCARD_WISH_LENGTH } from '../utils/exportPostcard';
import {
  GARLAND_DOT_CLASS,
  GARLAND_SHORT_LABEL,
  OrnamentSwatchGraphic,
} from './CatDialogueBubble';

interface MobileAtelierDockProps {
  isExpanded: boolean;
  onExpand: () => void;
  onCollapse: () => void;
  activeAct: GuideAct;
  onSelectAct: (act: GuideAct) => void;
  onPrevAct: () => void;
  onNextAct: () => void;
  placedCount: number;
  selectedCollection: OrnamentCollectionId;
  onSelectCollection: (collectionId: OrnamentCollectionId) => void;
  selectedOrnament: OrnamentTypeId;
  onSelectOrnament: (typeId: OrnamentTypeId) => void;
  ribbonEnabled: boolean;
  onToggleRibbon: () => void;
  onAutoDecorate: () => void;
  onUndo: () => void;
  onClear: () => void;
  garlandEnabled: boolean;
  onToggleGarland: () => void;
  garlandColor: GarlandColorId;
  onSelectGarlandColor: (colorId: GarlandColorId) => void;
  mode: SceneMode;
  onModeChange: (mode: SceneMode) => void;
  snowMode: SnowMode;
  onSelectSnowMode: (mode: SnowMode) => void;
  wishText: string;
  onWishTextChange: (value: string) => void;
  onDownloadPostcard: () => void;
  isExportingPostcard: boolean;
  postcardSaved: boolean;
}

export function MobileAtelierDock({
  isExpanded,
  onExpand,
  onCollapse,
  activeAct,
  onSelectAct,
  onPrevAct,
  onNextAct,
  placedCount,
  selectedCollection,
  onSelectCollection,
  selectedOrnament,
  onSelectOrnament,
  ribbonEnabled,
  onToggleRibbon,
  onAutoDecorate,
  onUndo,
  onClear,
  garlandEnabled,
  onToggleGarland,
  garlandColor,
  onSelectGarlandColor,
  mode,
  onModeChange,
  snowMode,
  onSelectSnowMode,
  wishText,
  onWishTextChange,
  onDownloadPostcard,
  isExportingPostcard,
  postcardSaved,
}: MobileAtelierDockProps) {
  const actIndex = GUIDE_ACTS.findIndex((a) => a.id === activeAct);
  const activeOrnaments = getOrnamentsForCollection(selectedCollection);
  const dialogueText = getCatDialogueLine(activeAct, placedCount);

  const handleSelectOrnamentAndAutoCollapse = (id: OrnamentTypeId) => {
    onSelectOrnament(id);
    if (isExpanded) {
      onCollapse();
    }
  };

  const handleAutoDecorateAndCollapse = () => {
    onAutoDecorate();
    onCollapse();
  };

  return (
    <section
      aria-label="Barre de décoration mobile"
      data-testid="mobile-atelier-dock"
      data-expanded={isExpanded ? 'true' : 'false'}
      className="pointer-events-auto fixed bottom-4 left-1/2 z-30 w-[calc(100%-24px)] max-w-[540px] -translate-x-1/2 rounded-[24px] border border-[#E5C168]/20 bg-[#161310]/88 text-[#F4EFE6] shadow-2xl backdrop-blur-xl lg:hidden"
    >
      {!isExpanded ? (
        /* MODE COMPACT (max ~110px) — dégage >70% de l'écran pour voir et toucher le sapin */
        <div className="px-2.5 py-2.5" data-testid="mobile-dock-compact">
          {activeAct === 'ornaments' && (
            <>
              <div className="flex items-center gap-1.5">
                <div className="grid flex-1 grid-cols-4 gap-1.5">
                  {activeOrnaments.map((item) => {
                    const isSelected = selectedOrnament === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`mobile-ornament-swatch-${item.id}`}
                        onClick={() => onSelectOrnament(item.id)}
                        aria-pressed={isSelected}
                        aria-label={item.label}
                        className={`flex h-[42px] items-center justify-center rounded-xl border p-1 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                          isSelected
                            ? 'border-[#E5C168] bg-[#E5C168]/22 shadow-[0_0_12px_rgba(229,193,104,0.28)]'
                            : 'border-[#F4EFE6]/12 bg-[#120F0C]/45 hover:border-[#F4EFE6]/28'
                        }`}
                      >
                        <OrnamentSwatchGraphic item={item} />
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="mobile-dock-expand-btn"
                  onClick={onExpand}
                  aria-expanded={false}
                  aria-label="Options et conseils de Luma"
                  className="flex h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#E5C168]/30 bg-[#1E1A16]/75 px-2.5 text-[#E5C168] transition-colors hover:bg-[#E5C168]/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  data-testid="mobile-undo-btn"
                  onClick={onUndo}
                  disabled={placedCount === 0}
                  aria-label="Annuler le dernier ornement"
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/50 text-[#F4EFE6]/85 transition-colors hover:bg-[#F4EFE6]/12 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <Undo2 className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="mobile-next-act-btn"
                  onClick={onNextAct}
                  className="flex h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
                >
                  <span>Passer à la lumière</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {activeAct === 'light' && (
            <>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="mobile-garland-toggle-btn"
                  onClick={onToggleGarland}
                  aria-pressed={garlandEnabled}
                  className={`flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                    garlandEnabled
                      ? 'border-[#E5C168] bg-[#E5C168]/22 text-[#F4EFE6]'
                      : 'border-[#F4EFE6]/15 bg-[#120F0C]/45 text-[#F4EFE6]/85'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Guirlande</span>
                </button>

                <button
                  type="button"
                  data-testid="mobile-mode-shortcut-btn"
                  onClick={() => onModeChange(mode === 'day' ? 'evening' : 'day')}
                  className="flex h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#F4EFE6]/15 bg-[#120F0C]/45 px-2.5 text-xs font-medium text-[#F4EFE6] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  {mode === 'day' ? (
                    <Moon className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>{mode === 'day' ? 'Soir' : 'Jour'}</span>
                </button>

                <button
                  type="button"
                  data-testid="mobile-dock-expand-btn"
                  onClick={onExpand}
                  aria-expanded={false}
                  aria-label="Options et conseils de Luma"
                  className="flex h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#E5C168]/30 bg-[#1E1A16]/75 px-2.5 text-[#E5C168] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  data-testid="mobile-prev-act-btn"
                  onClick={onPrevAct}
                  aria-label="Étape précédente"
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/50 text-[#F4EFE6]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="mobile-next-act-btn"
                  onClick={onNextAct}
                  className="flex h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
                >
                  <span>Regarder dehors</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {activeAct === 'snow' && (
            <>
              <div className="flex items-center gap-1.5">
                <div className="grid flex-1 grid-cols-3 gap-1">
                  {SNOW_MODES.map((item) => {
                    const isSelected = snowMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-testid={`mobile-snow-mode-${item.id}`}
                        onClick={() => onSelectSnowMode(item.id)}
                        aria-pressed={isSelected}
                        className={`flex h-[42px] items-center justify-center gap-1 rounded-xl border px-1.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                          isSelected
                            ? 'border-[#E5C168] bg-[#E5C168]/22 text-[#F4EFE6]'
                            : 'border-[#F4EFE6]/15 bg-[#120F0C]/45 text-[#F4EFE6]/82'
                        }`}
                      >
                        {item.id === 'blizzard' ? (
                          <Wind className="h-3.5 w-3.5 shrink-0 text-[#CFE4F7]" strokeWidth={1.5} aria-hidden="true" />
                        ) : (
                          <Snowflake
                            className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-[#CFE4F7]' : 'text-[#F4EFE6]/65'}`}
                            strokeWidth={1.5}
                            aria-hidden="true"
                          />
                        )}
                        <span className="truncate">{item.label}</span>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  data-testid="mobile-dock-expand-btn"
                  onClick={onExpand}
                  aria-expanded={false}
                  aria-label="Options et conseils de Luma"
                  className="flex h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#E5C168]/30 bg-[#1E1A16]/75 px-2.5 text-[#E5C168] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  data-testid="mobile-prev-act-btn"
                  onClick={onPrevAct}
                  aria-label="Étape précédente"
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/50 text-[#F4EFE6]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="mobile-next-act-btn"
                  onClick={onNextAct}
                  className="flex h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
                >
                  <span>Prendre la photo</span>
                  <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>
            </>
          )}

          {activeAct === 'postcard' && (
            <>
              <div className="flex items-center gap-1.5">
                <input
                  type="text"
                  data-testid="mobile-postcard-wish-input"
                  aria-label="Message de la carte de vœux"
                  maxLength={MAX_POSTCARD_WISH_LENGTH}
                  value={wishText}
                  onChange={(e) => onWishTextChange(e.target.value)}
                  placeholder="Joyeux Noël 2026"
                  className="h-[42px] min-w-0 flex-1 rounded-xl border border-[#F4EFE6]/22 bg-[#120F0C]/55 px-3 text-xs font-medium text-[#F4EFE6] placeholder-[#F4EFE6]/45 focus:border-[#E5C168] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                />

                <button
                  type="button"
                  data-testid="mobile-dock-expand-btn"
                  onClick={onExpand}
                  aria-expanded={false}
                  aria-label="Options et conseils de Luma"
                  className="flex h-[42px] shrink-0 items-center justify-center gap-1 rounded-xl border border-[#E5C168]/30 bg-[#1E1A16]/75 px-2.5 text-[#E5C168] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <SlidersHorizontal className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  <ChevronUp className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                </button>
              </div>

              <div className="mt-1.5 flex items-center gap-2">
                <button
                  type="button"
                  data-testid="mobile-prev-act-btn"
                  onClick={onPrevAct}
                  aria-label="Étape précédente"
                  className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/50 text-[#F4EFE6]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  data-testid="mobile-download-postcard-btn"
                  disabled={isExportingPostcard}
                  onClick={onDownloadPostcard}
                  className="flex h-[40px] flex-1 items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
                >
                  {postcardSaved ? (
                    <Check className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>
                    {postcardSaved ? 'Carte enregistrée !' : 'Télécharger ma carte PNG'}
                  </span>
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        /* MODE ÉTENDU (max-h-[42vh] overflow-y-auto) — options secondaires, collection & conseil de Luma */
        <div
          data-testid="mobile-dock-expanded"
          className="max-h-[42vh] overflow-y-auto p-3.5"
        >
          {/* Sheet Header: Step Dots + Close ✕ */}
          <div className="mb-2 flex items-center justify-between gap-2">
            <div className="flex min-w-[36px] items-center justify-start">
              {actIndex > 0 && (
                <button
                  type="button"
                  data-testid="mobile-expanded-prev-btn"
                  onClick={onPrevAct}
                  aria-label="Étape précédente"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-[#F4EFE6]/75 transition-colors hover:bg-[#F4EFE6]/10 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <ArrowLeft className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                </button>
              )}
            </div>

            <nav aria-label="Étapes de l'atelier" className="flex items-center gap-0.5">
              {GUIDE_ACTS.map((act, idx) => {
                const isCurrent = act.id === activeAct;
                return (
                  <button
                    key={act.id}
                    type="button"
                    data-testid={`mobile-dot-${act.id}`}
                    onClick={() => onSelectAct(act.id)}
                    aria-label={`Acte ${idx + 1} : ${act.label}`}
                    aria-current={isCurrent ? 'step' : undefined}
                    className="flex h-9 w-7 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                  >
                    <span
                      aria-hidden="true"
                      className={`block h-1.5 rounded-full transition-all duration-200 ${
                        isCurrent
                          ? 'w-4 bg-[#E5C168]'
                          : 'w-1.5 bg-[#F4EFE6]/35 hover:bg-[#F4EFE6]/65'
                      }`}
                    />
                  </button>
                );
              })}
            </nav>

            <button
              type="button"
              data-testid="mobile-dock-close-btn"
              onClick={onCollapse}
              aria-label="Fermer les options"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#F4EFE6]/75 transition-colors hover:bg-[#F4EFE6]/10 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
            >
              <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          {/* Short Luma Message */}
          <p
            data-testid="mobile-luma-message"
            className="mb-3 text-[13px] leading-snug text-[#F4EFE6]/95"
          >
            {dialogueText}
          </p>

          {activeAct === 'ornaments' && (
            <div className="space-y-2.5">
              {/* Collection Tabs: Velours & Or / Champagne */}
              <div className="grid grid-cols-2 gap-1 rounded-full bg-[#120F0C]/55 p-1">
                {ORNAMENT_COLLECTIONS.map((col) => {
                  const isSelected = selectedCollection === col.id;
                  const shortLabel = col.id === 'champagne-frost' ? 'Champagne' : col.label;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      data-testid={`mobile-collection-tab-${col.id}`}
                      onClick={() => onSelectCollection(col.id)}
                      aria-pressed={isSelected}
                      className={`min-h-[36px] whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                        isSelected
                          ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                          : 'text-[#F4EFE6]/78 hover:text-[#F4EFE6]'
                      }`}
                    >
                      {shortLabel}
                    </button>
                  );
                })}
              </div>

              {/* 4 Ornaments (selecting auto-collapses back to Compact Mode) */}
              <div className="grid grid-cols-4 gap-1.5">
                {activeOrnaments.map((item) => {
                  const isSelected = selectedOrnament === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`mobile-expanded-swatch-${item.id}`}
                      onClick={() => handleSelectOrnamentAndAutoCollapse(item.id)}
                      aria-pressed={isSelected}
                      aria-label={item.label}
                      className={`flex min-h-[44px] items-center justify-center rounded-xl border p-1.5 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                        isSelected
                          ? 'border-[#E5C168] bg-[#E5C168]/22 shadow-[0_0_12px_rgba(229,193,104,0.28)]'
                          : 'border-[#F4EFE6]/12 bg-[#120F0C]/40 hover:border-[#F4EFE6]/28'
                      }`}
                    >
                      <OrnamentSwatchGraphic item={item} />
                    </button>
                  );
                })}
              </div>

              {/* Secondary Actions: Ruban, Auto (auto-collapses), Effacer */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="mobile-ribbon-toggle-btn"
                  onClick={onToggleRibbon}
                  aria-pressed={ribbonEnabled}
                  className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168] ${
                    ribbonEnabled
                      ? 'border-[#E5C168]/70 bg-[#E5C168]/20 text-[#F4EFE6]'
                      : 'border-[#F4EFE6]/16 bg-[#120F0C]/40 text-[#F4EFE6]/82'
                  }`}
                >
                  <Ribbon className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Ruban</span>
                </button>

                <button
                  type="button"
                  data-testid="mobile-auto-decorate-btn"
                  onClick={handleAutoDecorateAndCollapse}
                  className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#E5C168]/45 bg-[#E5C168]/16 px-2.5 text-[11px] font-medium text-[#F4EFE6] transition-colors hover:bg-[#E5C168]/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Auto</span>
                </button>

                <button
                  type="button"
                  data-testid="mobile-clear-ornaments-btn"
                  onClick={onClear}
                  disabled={placedCount === 0}
                  aria-label="Effacer tous les ornements"
                  className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/40 px-2.5 text-[11px] font-medium text-[#F4EFE6]/85 transition-colors hover:bg-[#F4EFE6]/12 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Effacer</span>
                </button>
              </div>

              <button
                type="button"
                data-testid="mobile-expanded-next-btn"
                onClick={onNextAct}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
              >
                <span>Passer à la lumière</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {activeAct === 'light' && (
            <div className="space-y-2.5">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={onToggleGarland}
                  aria-pressed={garlandEnabled}
                  className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                    garlandEnabled
                      ? 'border-[#E5C168] bg-[#E5C168]/22 text-[#F4EFE6]'
                      : 'border-[#F4EFE6]/18 bg-[#120F0C]/45 text-[#F4EFE6]/85'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  <span>Guirlande</span>
                </button>

                <button
                  type="button"
                  onClick={() => onModeChange(mode === 'day' ? 'evening' : 'day')}
                  className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#F4EFE6]/18 bg-[#120F0C]/45 px-3 text-xs font-medium text-[#F4EFE6]"
                >
                  {mode === 'day' ? (
                    <Moon className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  ) : (
                    <Sun className="h-3.5 w-3.5 text-[#E5C168]" strokeWidth={1.5} aria-hidden="true" />
                  )}
                  <span>{mode === 'day' ? 'Passer en SOIR' : 'Passer en JOUR'}</span>
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1 rounded-full bg-[#120F0C]/55 p-1">
                {GARLAND_PALETTES.map((palette) => {
                  const isSelected = garlandColor === palette.id;
                  return (
                    <button
                      key={palette.id}
                      type="button"
                      data-testid={`mobile-garland-color-${palette.id}`}
                      onClick={() => onSelectGarlandColor(palette.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#F4EFE6] text-[#1E1A16] shadow-sm'
                          : 'text-[#F4EFE6]/80 hover:text-[#F4EFE6]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full border border-[#1E1A16]/25 ${GARLAND_DOT_CLASS[palette.id]}`}
                      />
                      <span>{GARLAND_SHORT_LABEL[palette.id]}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onNextAct}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E]"
              >
                <span>Regarder dehors</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {activeAct === 'snow' && (
            <div className="space-y-2.5">
              <div className="grid grid-cols-3 gap-1.5">
                {SNOW_MODES.map((item) => {
                  const isSelected = snowMode === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelectSnowMode(item.id)}
                      aria-pressed={isSelected}
                      className={`flex min-h-[40px] items-center justify-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-colors ${
                        isSelected
                          ? 'border-[#E5C168] bg-[#E5C168]/22 text-[#F4EFE6]'
                          : 'border-[#F4EFE6]/16 bg-[#120F0C]/45 text-[#F4EFE6]/82'
                      }`}
                    >
                      {item.id === 'blizzard' ? (
                        <Wind className="h-3.5 w-3.5 shrink-0 text-[#CFE4F7]" strokeWidth={1.5} aria-hidden="true" />
                      ) : (
                        <Snowflake
                          className={`h-3.5 w-3.5 shrink-0 ${isSelected ? 'text-[#CFE4F7]' : 'text-[#F4EFE6]/65'}`}
                          strokeWidth={1.5}
                          aria-hidden="true"
                        />
                      )}
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={onNextAct}
                className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E]"
              >
                <span>Prendre la photo</span>
                <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              </button>
            </div>
          )}

          {activeAct === 'postcard' && (
            <div className="space-y-2.5">
              <input
                type="text"
                aria-label="Message de la carte de vœux"
                maxLength={MAX_POSTCARD_WISH_LENGTH}
                value={wishText}
                onChange={(e) => onWishTextChange(e.target.value)}
                placeholder="Joyeux Noël 2026"
                className="min-h-[42px] w-full rounded-xl border border-[#F4EFE6]/22 bg-[#120F0C]/55 px-3 text-xs font-medium text-[#F4EFE6] placeholder-[#F4EFE6]/45 focus:border-[#E5C168] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E5C168]"
              />

              <button
                type="button"
                disabled={isExportingPostcard}
                onClick={onDownloadPostcard}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] disabled:opacity-65"
              >
                <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Télécharger ma carte PNG</span>
              </button>

              {postcardSaved && (
                <p
                  role="status"
                  className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#E5C168]"
                >
                  <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
                  <span>Carte enregistrée !</span>
                </p>
              )}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
