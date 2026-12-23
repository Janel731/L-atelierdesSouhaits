import { useEffect, useRef, useState } from 'react';
import { Check, Download, RotateCcw, X } from 'lucide-react';
import { downloadPostcardDataUrl } from '../utils/exportPostcard';

interface PostcardPreviewModalProps {
  postcardDataUrl: string;
  onClose: () => void;
  onDownloaded?: () => void;
}

export function PostcardPreviewModal({
  postcardDataUrl,
  onClose,
  onDownloaded,
}: PostcardPreviewModalProps) {
  const [downloaded, setDownloaded] = useState<boolean>(false);
  const downloadedTimerRef = useRef<number>(0);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.clearTimeout(downloadedTimerRef.current);
    };
  }, [onClose]);

  const handleDownload = () => {
    downloadPostcardDataUrl(postcardDataUrl);
    setDownloaded(true);
    onDownloaded?.();
    window.clearTimeout(downloadedTimerRef.current);
    downloadedTimerRef.current = window.setTimeout(() => {
      setDownloaded(false);
    }, 2000);
  };

  return (
    <div
      data-testid="postcard-preview-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label="Aperçu de votre carte de Noël"
      onClick={onClose}
      className="animate-postcard-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#120F0D]/65 p-4 backdrop-blur-md"
    >
      <button
        type="button"
        data-testid="postcard-preview-close-btn"
        onClick={onClose}
        aria-label="Fermer l'aperçu"
        className="fixed right-4 top-4 z-10 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-[#F4EFE6]/20 bg-[#1B1714]/70 text-[#F4EFE6]/85 backdrop-blur-md transition-colors hover:border-[#F4EFE6]/45 hover:text-[#F4EFE6] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
      >
        <X className="h-5 w-5" strokeWidth={1.5} aria-hidden="true" />
      </button>

      <div
        data-testid="postcard-preview-dialog"
        onClick={(e) => e.stopPropagation()}
        className="animate-postcard-content flex max-w-full flex-col items-center gap-5"
      >
        <img
          src={postcardDataUrl}
          alt="Aperçu de votre carte de Noël"
          data-testid="postcard-preview-image"
          className="max-h-[68vh] w-auto rounded-lg shadow-[0_25px_70px_rgba(0,0,0,0.65)] ring-1 ring-[#F4EFE6]/15"
        />

        <div className="flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            data-testid="postcard-preview-edit-btn"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-[#F4EFE6]/25 bg-[#1B1714]/65 px-5 py-2.5 text-sm font-medium text-[#F4EFE6] backdrop-blur-md transition-colors hover:border-[#F4EFE6]/50 hover:bg-[#1B1714]/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D8B67A]"
          >
            <RotateCcw className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
            <span>Modifier</span>
          </button>

          <button
            type="button"
            data-testid="postcard-preview-download-btn"
            onClick={handleDownload}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-[#D8B67A] px-6 py-2.5 text-sm font-medium text-[#1B1714] shadow-lg transition-colors hover:bg-[#E6C78E] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F4EFE6]"
          >
            {downloaded ? (
              <>
                <Check className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                <span>Carte téléchargée !</span>
              </>
            ) : (
              <>
                <Download className="h-4 w-4" strokeWidth={1.5} aria-hidden="true" />
                <span>Télécharger la carte PNG</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
