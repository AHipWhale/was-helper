import { Link } from 'react-router';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { useNow } from '../hooks/useNow';
import { nl } from '../i18n/nl';
import { patchLaundry } from '../items';
import { markWashed } from '../lib/laundryState';
import { isRefreshDue, sortByRefreshUrgency, type RefreshStatus } from '../lib/refresh';
import type { TextileItem } from '../types';

export function RefreshScreen() {
  const items = useLiveQuery(() => db.items.toArray());
  const now = useNow();
  const rows = items ? sortByRefreshUrgency(items, now) : [];

  return (
    <>
      <ScreenHeader title={nl.refresh.title} />
      <main className="mx-auto max-w-lg px-4 pt-3 pb-28">
        {items && rows.length === 0 && (
          <div className="flex flex-col items-center gap-2 pt-24 text-center">
            <p className="text-lg font-medium">{nl.refresh.emptyTitle}</p>
            <p className="text-slate-500">{nl.refresh.emptyBody}</p>
          </div>
        )}
        {rows.length > 0 && (
          <ul className="divide-y divide-slate-200 overflow-hidden rounded-xl bg-white">
            {rows.map(({ item, status }) => (
              <RefreshRow key={item.id} item={item} status={status} />
            ))}
          </ul>
        )}
      </main>
    </>
  );
}

const rowAccent: Record<RefreshStatus['kind'], string> = {
  overdue: 'border-l-4 border-red-500 bg-red-50',
  due: 'border-l-4 border-amber-500 bg-amber-50',
  unknown: 'border-l-4 border-slate-300',
  ok: 'border-l-4 border-transparent',
};

function RefreshRow({ item, status }: { item: TextileItem; status: RefreshStatus }) {
  return (
    <li className={`flex items-center ${rowAccent[status.kind]}`}>
      <Link to={`/items/${item.id}`} className="flex min-w-0 flex-1 items-center gap-3 p-3">
        <Thumbnail photo={item.photo} className="size-12 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{item.name}</p>
          <RefreshLabel status={status} compact />
        </div>
      </Link>
      {status.kind === 'unknown' ? (
        <Link
          to={`/items/${item.id}/edit`}
          className="mr-3 flex min-h-11 shrink-0 items-center rounded-lg bg-slate-100 px-3 text-sm font-semibold text-slate-800 active:bg-slate-200"
        >
          {nl.refresh.setDate}
        </Link>
      ) : (
        <button
          type="button"
          onClick={() => void patchLaundry(item.id, markWashed(Date.now()))}
          className={`mr-3 min-h-11 shrink-0 rounded-lg px-3 text-sm font-semibold active:opacity-80 ${
            isRefreshDue(status) ? 'bg-sky-700 text-white' : 'bg-slate-100 text-slate-800'
          }`}
        >
          {nl.laundry.refreshed}
        </button>
      )}
    </li>
  );
}

// "12 dagen geleden · elke 14 dagen" plus the status line. The compact form
// for the list leaves out the interval.
export function RefreshLabel({ status, compact = false }: { status: RefreshStatus; compact?: boolean }) {
  if (status.kind === 'unknown') {
    return <p className="text-sm text-slate-500">{nl.refresh.unknown}</p>;
  }
  const overdueDays = status.daysAgo - status.intervalDays;
  const statusText =
    status.kind === 'overdue'
      ? nl.refresh.overdue(overdueDays)
      : status.kind === 'due'
        ? nl.refresh.due
        : nl.refresh.dueIn(status.intervalDays - status.daysAgo);
  const statusClass =
    status.kind === 'overdue'
      ? 'font-semibold text-red-700'
      : status.kind === 'due'
        ? 'font-semibold text-amber-700'
        : 'text-slate-500';
  return (
    <div className={compact ? 'text-sm' : ''}>
      <p className="text-slate-600">
        {nl.refresh.ago(status.daysAgo)}
        {!compact && ` · ${nl.refresh.every(status.intervalDays)}`}
      </p>
      <p className={statusClass}>{statusText}</p>
    </div>
  );
}
