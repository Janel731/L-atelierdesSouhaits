import { useCallback, useEffect, useRef } from 'react';
import { ArrowRight, Camera, Sparkles, Sun } from 'lucide-react';

interface WelcomeModalProps {
  onStartAtelier: () => void;
  onDismissed?: () => void;
}

export function WelcomeModal({ onStartAtelier, onDismissed }: WelcomeModalProps) {
  const dismissedRef = useRef<boolean>(false);

  const handleDismiss = useCallback(() => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    onStartAtelier();
    onDismissed?.();
  }, [onDismissed, onStartAtelier]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleDismiss();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleDismiss]);

  return (
    <div
      data-testid="welcome-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="welcome-modal-title"
      onClick={handleDismiss}
      className="animate-welcome-backdrop pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-[#120F0D]/40 backdrop-blur-md"
    >
      <div
        data-testid="welcome-modal-card"
        onClick={(e) => e.stopPropagation()}
        className="animate-welcome-card w-[92%] max-w-[480px] rounded-3xl border border-[#F4EFE6]/20 bg-[#1B1714]/78 p-7 text-center shadow-2xl backdrop-blur-xl sm:p-9"
      >
        <p className="font-sans-ui text-[11px] font-medium uppercase tracking-[0.22em] text-[#D8B67A]">
          BIENVENUE
        </p>

        <h2
          id="welcome-modal-title"
          className="font-display mt-2.5 text-3xl font-medium leading-[1.15] text-[#F4EFE6] sm:text-4xl"
        >
          Bienvenue à L&apos;Atelier{' '}
          <span className="font-script text-[1.18em] font-normal text-[#E8CFA0]">
            des Souhaits
          </span>
        </h2>

        <p className="font-sans-ui mt-4 text-sm leading-relaxed text-[#F4EFE6]/85 sm:text-[15px]">
          Ici, vous ne vous contentez pas d&apos;observer le sapin : vous le décorez, vous
          l&apos;illuminez et vous repartez avec votre carte de Noël.
        </p>

        <div className="mt-6 grid grid-cols-3 gap-2 border-t border-[#F4EFE6]/12 pt-5">
          <div className="flex flex-col items-center gap-1.5">
            <Sparkles className="h-4 w-4 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-[0.03em] text-[#F4EFE6]/90 sm:text-xs">
              01 Décorer
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <Sun className="h-4 w-4 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-[0.03em] text-[#F4EFE6]/90 sm:text-xs">
              02 Illuminer
            </span>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <Camera className="h-4 w-4 text-[#D8B67A]" strokeWidth={1.5} aria-hidden="true" />
            <span className="text-[11px] font-medium tracking-[0.03em] text-[#F4EFE6]/90 sm:text-xs">
              03 Capturer
            </span>
          </div>
        </div>

        <p className="mt-5 text-xs text-[#A3AEBF]">
          Laissez-vous guider par notre petit compagnon assis près du sapin.
        </p>

        <button
          type="button"
          data-testid="welcome-start-btn"
          onClick={handleDismiss}
          className="mt-6 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-7 py-3 text-sm font-medium text-[#1B1714] shadow-lg transition hover:bg-[#E6C78E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
        >
          <span>Commencer la création</span>
          <ArrowRight className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
