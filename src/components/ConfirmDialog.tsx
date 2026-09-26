import { nl } from '../i18n/nl';

interface Props {
  title: string;
  body?: string;
  confirmLabel: string;
  onConfirm: () => void;
  onCancel: () => void;
}

// Bottom sheet for destructive actions, reachable with one thumb.
export function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel }: Props) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40"
      onClick={onCancel}
      role="presentation"
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        className="w-full max-w-lg rounded-t-2xl bg-white p-5 pb-[max(env(safe-area-inset-bottom),1.25rem)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-lg font-semibold">
          {title}
        </h2>
        {body && <p className="mt-1 text-slate-600">{body}</p>}
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-12 rounded-xl bg-red-600 font-semibold text-white active:bg-red-700"
          >
            {confirmLabel}
          </button>
          <button
            type="button"
            onClick={onCancel}
            className="min-h-12 rounded-xl bg-slate-100 font-semibold text-slate-800 active:bg-slate-200"
          >
            {nl.cancel}
          </button>
        </div>
      </div>
    </div>
  );
}
