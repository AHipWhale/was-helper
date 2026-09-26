import type { ReactNode } from 'react';
import { nl } from '../i18n/nl';

interface Props {
  title: string;
  onBack?: () => void;
  children?: ReactNode;
}

export function ScreenHeader({ title, onBack, children }: Props) {
  return (
    <header className="sticky top-0 z-10 bg-sky-700 pt-[env(safe-area-inset-top)] text-white">
      <div className="mx-auto flex min-h-14 max-w-lg items-center gap-2 px-4">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label={nl.back}
            className="-ml-2 flex size-11 items-center justify-center rounded-full active:bg-sky-800"
          >
            <svg viewBox="0 0 24 24" className="size-6" aria-hidden>
              <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M15 5l-7 7 7 7" />
            </svg>
          </button>
        )}
        <h1 className="flex-1 truncate text-xl font-semibold">{title}</h1>
        {children}
      </div>
    </header>
  );
}
