import { type MutableRefObject, useId } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Moon,
  Ribbon,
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
  type OrnamentSpec,
  type OrnamentTypeId,
  getOrnamentsForCollection,
} from '../scene/ornamentCatalog';
import { MAX_POSTCARD_WISH_LENGTH } from '../utils/exportPostcard';

interface CatDialogueBubbleProps {
  tailRef: MutableRefObject<HTMLSpanElement | null>;
  activeAct: GuideAct;
  onSelectAct: (act: GuideAct) => void;
  onPrevAct: () => void;
  onNextAct: () => void;
  onCollapse: () => void;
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

export function OrnamentSwatchGraphic({ item }: { item: OrnamentSpec }) {
  const instanceId = useId().replace(/:/g, '');
  const gradId = `cat-swatch-${item.id}-${instanceId}`;
  return (
    <svg viewBox="0 0 28 28" className="h-6 w-6 shrink-0" aria-hidden="true">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor={item.accentHex} />
          <stop offset="65%" stopColor={item.swatchHex} />
          <stop offset="100%" stopColor="#1E1A16" stopOpacity="0.45" />
        </radialGradient>
      </defs>
      {item.kind === 'bauble' && (
        <>
          <rect x="11.5" y="3" width="5" height="3" rx="1" fill="#D8B67A" />
          <circle
            cx="14"
            cy="15.5"
            r="8.5"
            fill={`url(#${gradId})`}
            stroke="#F4EFE6"
            strokeOpacity="0.25"
            strokeWidth="0.75"
          />
        </>
      )}
      {item.kind === 'bow' && (
        <>
          <path
            d="M14 13 C9 7, 4 9, 5 14 C6 17, 10 15, 14 13 Z"
            fill={item.swatchHex}
            stroke={item.accentHex}
            strokeOpacity="0.45"
            strokeWidth="0.75"
          />
          <path
            d="M14 13 C19 7, 24 9, 23 14 C22 17, 18 15, 14 13 Z"
            fill={item.swatchHex}
            stroke={item.accentHex}
            strokeOpacity="0.45"
            strokeWidth="0.75"
          />
          <path d="M13 14 L9 24 L12.5 23 L14 15 Z" fill={item.swatchHex} />
          <path d="M15 14 L19 24 L15.5 23 L14 15 Z" fill={item.swatchHex} />
          <circle cx="14" cy="13" r="2.3" fill={item.accentHex} />
        </>
      )}
      {item.kind === 'pendant' && (
        <>
          <rect x="12" y="2.5" width="4" height="2.5" rx="0.8" fill="#D8B67A" />
          <polygon
            points="14,5.5 20,14 14,25 8,14"
            fill={`url(#${gradId})`}
            stroke="#FFF4D8"
            strokeOpacity="0.35"
            strokeWidth="0.75"
          />
        </>
      )}
      {item.kind === 'flake' && (
        <g stroke={item.swatchHex} strokeWidth="1.6" strokeLinecap="round">
          <line x1="14" y1="4" x2="14" y2="24" />
          <line x1="5.3" y1="9" x2="22.7" y2="19" />
          <line x1="22.7" y1="9" x2="5.3" y2="19" />
          <circle cx="14" cy="14" r="2.2" fill="#D8B67A" stroke="none" />
        </g>
      )}
    </svg>
  );
}

export const GARLAND_DOT_CLASS: Record<GarlandColorId, string> = {
  'warm-gold': 'bg-[#FFD17A]',
  champagne: 'bg-[#FFF1D4]',
  'fire-amber': 'bg-[#FF9248]',
};

export const GARLAND_SHORT_LABEL: Record<GarlandColorId, string> = {
  'warm-gold': 'Or Chaud',
  champagne: 'Champagne',
  'fire-amber': 'Ambre',
};

export function CatDialogueBubble({
  tailRef,
  activeAct,
  onSelectAct,
  onPrevAct,
  onNextAct,
  onCollapse,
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
}: CatDialogueBubbleProps) {
  const actIndex = GUIDE_ACTS.findIndex((a) => a.id === activeAct);
  const activeOrnaments = getOrnamentsForCollection(selectedCollection);
  const dialogueText = getCatDialogueLine(activeAct, placedCount);

  return (
    <section
      aria-label="Bulle de dialogue du chat"
      data-testid="cat-dialogue-bubble"
      className="fixed bottom-3 left-1/2 w-[calc(100vw-24px)] max-w-[360px] -translate-x-1/2 rounded-2xl border border-[#F4EFE6]/20 bg-[#1B1714]/80 p-3.5 text-[#F4EFE6] shadow-2xl backdrop-blur-xl sm:relative sm:bottom-auto sm:left-auto sm:w-[330px] sm:max-w-none sm:translate-x-0"
    >
      {/* Discreet Bubble Header: Back Arrow + 4 Navigation Dots + Collapse */}
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex min-w-[36px] items-center justify-start">
          {actIndex > 0 && (
            <button
              type="button"
              data-testid="bubble-prev-btn"
              onClick={onPrevAct}
              aria-label="Étape précédente"
              className="flex h-9 w-9 items-center justify-center rounded-full text-[#F4EFE6]/75 transition-colors hover:bg-[#F4EFE6]/10 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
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
                data-testid={`bubble-dot-${act.id}`}
                onClick={() => onSelectAct(act.id)}
                aria-label={`Acte ${idx + 1} : ${act.label}`}
                aria-current={isCurrent ? 'step' : undefined}
                className="flex h-9 w-7 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
              >
                <span
                  aria-hidden="true"
                  className={`block h-1.5 rounded-full transition-all duration-200 ${
                    isCurrent
                      ? 'w-4 bg-[#D8B67A]'
                      : 'w-1.5 bg-[#F4EFE6]/35 hover:bg-[#F4EFE6]/65'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          data-testid="bubble-close-btn"
          onClick={onCollapse}
          aria-label="Replier la bulle"
          className="flex h-9 w-9 items-center justify-center rounded-full text-[#F4EFE6]/75 transition-colors hover:bg-[#F4EFE6]/10 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>

      {/* Cat Dialogue Copy */}
      <p
        data-testid="cat-dialogue-text"
        className="mb-3 text-[13px] leading-snug text-[#F4EFE6]/95"
      >
        {dialogueText}
      </p>

      {/* ACTE 1 — DÉCORER */}
      {activeAct === 'ornaments' && (
        <div className="space-y-2.5" data-testid="cat-act-ornaments">
          <div className="grid grid-cols-2 gap-1 rounded-full bg-[#120F0C]/55 p-1">
            {ORNAMENT_COLLECTIONS.map((col) => {
              const isSelected = selectedCollection === col.id;
              const shortLabel = col.id === 'champagne-frost' ? 'Champagne' : col.label;
              return (
                <button
                  key={col.id}
                  type="button"
                  data-testid={`collection-tab-${col.id}`}
                  onClick={() => onSelectCollection(col.id)}
                  aria-pressed={isSelected}
                  className={`min-h-[36px] whitespace-nowrap rounded-full px-2.5 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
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

          <div className="grid grid-cols-4 gap-1.5">
            {activeOrnaments.map((item) => {
              const isSelected = selectedOrnament === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`ornament-swatch-${item.id}`}
                  onClick={() => onSelectOrnament(item.id)}
                  aria-pressed={isSelected}
                  aria-label={item.label}
                  title={item.label}
                  className={`flex min-h-[44px] items-center justify-center rounded-xl border p-1.5 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
                    isSelected
                      ? 'border-[#D8B67A] bg-[#D8B67A]/20 shadow-[0_0_12px_rgba(216,182,122,0.22)]'
                      : 'border-[#F4EFE6]/12 bg-[#120F0C]/40 hover:border-[#F4EFE6]/28'
                  }`}
                >
                  <OrnamentSwatchGraphic item={item} />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="ribbon-toggle-btn"
              onClick={onToggleRibbon}
              aria-pressed={ribbonEnabled}
              className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border px-2.5 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
                ribbonEnabled
                  ? 'border-[#D8B67A]/70 bg-[#D8B67A]/20 text-[#F4EFE6]'
                  : 'border-[#F4EFE6]/16 bg-[#120F0C]/40 text-[#F4EFE6]/82 hover:text-[#F4EFE6]'
              }`}
            >
              <Ribbon className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
              <span>Ruban</span>
            </button>

            <button
              type="button"
              data-testid="auto-decorate-btn"
              onClick={onAutoDecorate}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border border-[#D8B67A]/45 bg-[#D8B67A]/16 px-2.5 text-[11px] font-medium text-[#F4EFE6] transition-all duration-200 hover:bg-[#D8B67A]/28 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
              <span>Auto</span>
            </button>

            <button
              type="button"
              data-testid="undo-ornament-btn"
              onClick={onUndo}
              disabled={placedCount === 0}
              aria-label="Annuler le dernier ornement"
              title="Annuler"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/40 text-[#F4EFE6]/85 transition-colors hover:bg-[#F4EFE6]/12 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              <Undo2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </button>

            <button
              type="button"
              data-testid="clear-ornaments-btn"
              onClick={onClear}
              disabled={placedCount === 0}
              aria-label="Vider tous les ornements"
              title="Vider"
              className="flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-full border border-[#F4EFE6]/16 bg-[#120F0C]/40 text-[#F4EFE6]/85 transition-colors hover:bg-[#F4EFE6]/12 disabled:pointer-events-none disabled:opacity-35 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              <Trash2 className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
            </button>
          </div>

          <button
            type="button"
            data-testid="next-act-btn"
            onClick={onNextAct}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
          >
            <span>Passer à la lumière</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ACTE 2 — LUMIÈRE */}
      {activeAct === 'light' && (
        <div className="space-y-2.5" data-testid="cat-act-light">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              data-testid="garland-toggle-btn"
              onClick={onToggleGarland}
              aria-pressed={garlandEnabled}
              className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
                garlandEnabled
                  ? 'border-[#D8B67A] bg-[#D8B67A]/22 text-[#F4EFE6] shadow-[0_0_14px_rgba(216,182,122,0.2)]'
                  : 'border-[#F4EFE6]/18 bg-[#120F0C]/45 text-[#F4EFE6]/85 hover:text-[#F4EFE6]'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
              <span>Guirlande</span>
            </button>

            <button
              type="button"
              data-testid="shortcut-mode-btn"
              onClick={() => onModeChange(mode === 'day' ? 'evening' : 'day')}
              className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full border border-[#F4EFE6]/18 bg-[#120F0C]/45 px-3 text-xs font-medium text-[#F4EFE6] transition-colors hover:border-[#D8B67A]/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
            >
              {mode === 'day' ? (
                <Moon className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
              ) : (
                <Sun className="h-3.5 w-3.5 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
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
                  data-testid={`garland-color-${palette.id}`}
                  onClick={() => onSelectGarlandColor(palette.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[36px] items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-2 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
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
            data-testid="next-act-btn"
            onClick={onNextAct}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
          >
            <span>Regarder dehors</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ACTE 3 — NEIGE */}
      {activeAct === 'snow' && (
        <div className="space-y-2.5" data-testid="cat-act-snow">
          <div className="grid grid-cols-3 gap-1.5">
            {SNOW_MODES.map((item) => {
              const isSelected = snowMode === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`snow-mode-${item.id}`}
                  onClick={() => onSelectSnowMode(item.id)}
                  aria-pressed={isSelected}
                  className={`flex min-h-[40px] items-center justify-center gap-1 rounded-full border px-2 text-[11px] font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A] ${
                    isSelected
                      ? 'border-[#D8B67A] bg-[#D8B67A]/22 text-[#F4EFE6] shadow-[0_0_12px_rgba(216,182,122,0.18)]'
                      : 'border-[#F4EFE6]/16 bg-[#120F0C]/45 text-[#F4EFE6]/82 hover:text-[#F4EFE6]'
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
            data-testid="next-act-btn"
            onClick={onNextAct}
            className="flex min-h-[42px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
          >
            <span>Prendre la photo</span>
            <ArrowRight className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
          </button>
        </div>
      )}

      {/* ACTE 4 — CARTE DE VŒUX PNG */}
      {activeAct === 'postcard' && (
        <div className="space-y-2.5" data-testid="cat-act-postcard">
          <input
            type="text"
            data-testid="postcard-wish-input"
            aria-label="Message de la carte de vœux"
            maxLength={MAX_POSTCARD_WISH_LENGTH}
            value={wishText}
            onChange={(e) => onWishTextChange(e.target.value)}
            placeholder="Joyeux Noël 2026"
            className="min-h-[42px] w-full rounded-xl border border-[#F4EFE6]/22 bg-[#120F0C]/55 px-3 text-xs font-medium text-[#F4EFE6] placeholder-[#F4EFE6]/45 focus:border-[#D8B67A] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
          />

          <button
            type="button"
            data-testid="download-postcard-btn"
            disabled={isExportingPostcard}
            onClick={onDownloadPostcard}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-4 text-xs font-semibold tracking-[0.02em] text-[#1E1A16] shadow-md transition-colors hover:bg-[#E5C68E] disabled:opacity-65 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
          >
            <Sparkles className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Créer ma carte</span>
          </button>

          {postcardSaved && (
            <p
              role="status"
              data-testid="postcard-saved-badge"
              className="flex items-center justify-center gap-1.5 text-[11px] font-medium text-[#D8B67A]"
            >
              <Check className="h-3.5 w-3.5" strokeWidth={1.5} aria-hidden="true" />
              <span>Carte enregistrée !</span>
            </p>
          )}
        </div>
      )}

      {/* Small Downward Speech Tail Pointing Toward the Fluffy Cat */}
      <span
        ref={tailRef}
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-[10px] left-1/2 hidden -translate-x-1/2 sm:block"
      >
        <svg viewBox="0 0 18 10" className="h-[10px] w-[18px] drop-shadow-md" fill="none">
          <path d="M1 0 L9 9 L17 0 Z" fill="#1B1714" fillOpacity="0.82" />
          <path d="M1 0 L9 9 L17 0" stroke="#F4EFE6" strokeOpacity="0.22" strokeWidth="1" />
        </svg>
      </span>
    </section>
  );
}
