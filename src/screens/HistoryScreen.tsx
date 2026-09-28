import { useState } from 'react';
import { Link } from 'react-router';
import { ColorSwatch } from '../components/ColorSwatch';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useGoBack } from '../hooks/useGoBack';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { colorGroupLabels, formatDateTime, nl } from '../i18n/nl';
import { completedLoads, type HistoryEntry, type HistoryProgram } from '../lib/history';
import type { TextileItem } from '../types';

// Subscreen of Ladingen: completed loads, newest first. A plain list on
// purpose, without totals (DECISIONS.md).
export function HistoryScreen() {
  const goBack = useGoBack();
  const loads = useLiveQuery(() => db.loads.where('status').equals('done').toArray());
  const items = useLiveQuery(() => db.items.toArray());
  const programs = useLiveQuery(() => db.programs.toArray());
  const entries = loads && items && programs ? completedLoads(loads, items, programs) : undefined;

  return (
    <>
      <ScreenHeader title={nl.history.title} onBack={goBack} />
      <main className="mx-auto flex max-w-lg flex-col gap-3 px-4 pt-3 pb-10">
        {entries && entries.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-20 text-center">
            <p className="text-lg font-medium">{nl.history.emptyTitle}</p>
            <p className="text-slate-500">{nl.history.emptyBody}</p>
          </div>
        )}
        {entries?.map((entry) => <HistoryCard key={entry.load.id} entry={entry} />)}
      </main>
    </>
  );
}

function programText(program: HistoryProgram, tempC?: number): string {
  switch (program.kind) {
    case 'program':
      return nl.history.program(program.name, tempC);
    case 'deletedProgram':
      return nl.history.deletedProgram(tempC);
    case 'hand':
      return nl.history.hand(tempC);
  }
}

function HistoryCard({ entry }: { entry: HistoryEntry<TextileItem> }) {
  const [open, setOpen] = useState(false);
  const { load, items, missingCount } = entry;
  const itemCount = items.length + missingCount;

  return (
    <section className="flex flex-col gap-1 rounded-xl bg-white p-4">
      <p className="text-sm text-slate-500">{formatDateTime(entry.completedAt)}</p>
      <p className="font-semibold">{programText(entry.program, entry.tempC)}</p>
      <p className="flex items-center gap-2 text-sm text-slate-600">
        <ColorSwatch colorGroup={load.colorGroup} />
        {colorGroupLabels[load.colorGroup]} · {nl.closet.count(itemCount)}
      </p>
      {missingCount > 0 && <p className="text-sm text-slate-500">{nl.history.missing(missingCount)}</p>}

      {items.length > 0 && (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="mt-1 min-h-11 self-start font-medium text-sky-700"
        >
          {open ? nl.history.hideItems : nl.history.showItems}
        </button>
      )}
      {open && (
        <ul className="divide-y divide-slate-100">
          {items.map((item) => (
            <li key={item.id}>
              <Link to={`/items/${item.id}`} className="flex items-center gap-3 py-2 active:bg-slate-50">
                <Thumbnail photo={item.photo} className="size-10 shrink-0" />
                <span className="min-w-0 flex-1 truncate">{item.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
