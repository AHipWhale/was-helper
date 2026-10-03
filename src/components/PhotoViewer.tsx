import { useEffect, useRef } from 'react';
import { usePhotoUrl } from '../hooks/usePhotoUrl';
import { nl } from '../i18n/nl';

interface Props {
  photo: ArrayBuffer;
  name: string;
  onClose: () => void;
}

// Full-screen view of an item photo. The stored photo is 320 px on its
// longest side, so it looks soft when enlarged; it is meant to recognise the
// item, not to inspect it (DECISIONS.md). Closes on a tap on the background,
// the close button, or Escape.
export function PhotoViewer({ photo, name, onClose }: Props) {
  const url = usePhotoUrl(photo);
  const closeButton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeButton.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={name}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/90 px-4 pt-[max(env(safe-area-inset-top),1rem)] pb-[max(env(safe-area-inset-bottom),1rem)]"
      onClick={onClose}
    >
      <button
        ref={closeButton}
        type="button"
        onClick={onClose}
        aria-label={nl.photoViewer.close}
        className="absolute top-[max(env(safe-area-inset-top),0.75rem)] right-3 flex size-11 items-center justify-center rounded-full bg-white/15 text-white active:bg-white/25"
      >
        <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
          <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
      {url && (
        <img
          src={url}
          alt=""
          // A tap on the photo itself does not close; only the background does.
          onClick={(event) => event.stopPropagation()}
          // Scaled up to the screen width, capped by the height, keeping its ratio.
          className="max-h-[75dvh] w-full rounded-lg object-contain"
        />
      )}
      <p className="text-center text-lg font-medium text-white" onClick={(event) => event.stopPropagation()}>
        {name}
      </p>
    </div>
  );
}
