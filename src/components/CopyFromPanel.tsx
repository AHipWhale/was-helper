import { useEffect, useState } from 'react';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { categoryLabels, nl } from '../i18n/nl';
import { copyCandidates } from '../lib/copySettings';
import type { TextileItem } from '../types';
import { ColorSwatch } from './ColorSwatch';
import { Thumbnail } from './Thumbnail';
import { blurOnEnter } from './keyboard';

interface Props {
  // The item being edited, which cannot be its own source.
  excludeId?: string;
  onPick: (source: TextileItem) => void;
}

// "Instellingen overnemen van…" in the item form, next to the label scan.
// Renders nothing when there is no other item to copy from.
export function CopyFromPanel({ excludeId, onPick }: Props) {
  const items = useLiveQuery(() => db.items.toArray());
  const [open, setOpen] = useState(false);
  const hasCandidates = (items ?? []).some((i) => i.id !== excludeId);
  if (!hasCandidates) return null;

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4">
      <span className="text-sm font-semibold text-slate-800">{nl.copy.title}</span>
      <p className="text-sm text-slate-600">{nl.copy.hint}</p>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="min-h-11 rounded-lg border border-sky-700 bg-white px-3 text-sm font-semibold text-sky-700 active:bg-sky-50"
      >
        {nl.copy.open}
      </button>
      {open && items && (
        <Picker
          items={items}
          excludeId={excludeId}
          onPick={(source) => {
            setOpen(false);
            onPick(source);
          }}
          onClose={() => setOpen(false)}
        />
      )}
    </div>
  );
}

function Picker({
  items,
  excludeId,
  onPick,
  onClose,
}: {
  items: TextileItem[];
  excludeId?: string;
  onPick: (source: TextileItem) => void;
  onClose: () => void;
}) {
  const [query, setQuery] = useState('');
  const candidates = copyCandidates(items, query, excludeId);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label={nl.copy.pickerTitle} className="fixed inset-0 z-50 flex flex-col bg-slate-50">
      <div className="bg-sky-700 pt-[env(safe-area-inset-top)] text-white">
        <div className="mx-auto flex min-h-14 max-w-lg items-center gap-2 px-4">
          <h2 className="flex-1 truncate text-xl font-semibold">{nl.copy.pickerTitle}</h2>
          <button type="button" onClick={onClose} className="min-h-11 rounded-lg px-3 font-medium active:bg-sky-800">
            {nl.cancel}
          </button>
        </div>
      </div>
      {/* min-h-0: a flex item cannot shrink below its content by default
          (min-height: auto), so without it this container grows with the list
          instead of scrolling. */}
      <div className="mx-auto flex min-h-0 w-full max-w-lg flex-1 flex-col gap-3 overflow-y-auto px-4 pt-3 pb-[max(env(safe-area-inset-bottom),1rem)]">
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{nl.copy.overwriteWarning}</p>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={blurOnEnter}
          placeholder={nl.closet.searchPlaceholder}
          className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
        />
        {candidates.length === 0 ? (
          <p className="pt-6 text-center text-slate-500">{nl.closet.noMatches}</p>
        ) : (
          // shrink-0: inside the scrolling column the list must keep its full
          // height. overflow-hidden (for the rounded corners) would otherwise let
          // it shrink to the space left and clip the items instead of scrolling.
          <ul className="shrink-0 divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
            {candidates.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onPick(item)}
                  className="flex w-full items-center gap-3 p-3 text-left active:bg-slate-50"
                >
                  <Thumbnail photo={item.photo} className="size-12 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{item.name}</span>
                    <span className="flex items-center gap-1.5 truncate text-sm text-slate-500">
                      <ColorSwatch colorGroup={item.colorGroup} />
                      {categoryLabels[item.category]} ·{' '}
                      {item.maxTempC === null ? nl.form.noMachine : `${item.maxTempC} °C`}
                      {item.brand && ` · ${item.brand}`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
