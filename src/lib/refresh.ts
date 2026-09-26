import type { Category, TextileItem } from '../types.ts';

// Refresh rhythm for towels and bedding, see SPEC.md §4.5.

// Suggested interval when an item is created. A tea towel (4 days) has no
// category of its own; the form offers 4 days as a quick pick instead.
export function suggestedRefreshInterval(category: Category): number | undefined {
  if (category === 'towel') return 7;
  if (category === 'bedding') return 14;
  return undefined;
}

// Whole calendar days between two moments in local time. Counting calendar days
// rather than 24-hour periods means a towel changed on Sunday evening is due
// again on the next Sunday morning. Using UTC dates of the local calendar
// dates keeps daylight saving transitions out of the result.
export function calendarDaysBetween(from: number, to: number): number {
  const a = new Date(from);
  const b = new Date(to);
  const dayA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const dayB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((dayB - dayA) / 86_400_000);
}

export type RefreshStatus =
  | { kind: 'unknown'; intervalDays: number }
  | { kind: 'ok' | 'due' | 'overdue'; intervalDays: number; daysAgo: number };

export function refreshStatus(
  item: Pick<TextileItem, 'refreshIntervalDays' | 'lastWashedAt'>,
  now: number,
): RefreshStatus | null {
  const intervalDays = item.refreshIntervalDays;
  if (!intervalDays) return null;
  if (item.lastWashedAt === undefined) return { kind: 'unknown', intervalDays };
  const daysAgo = Math.max(0, calendarDaysBetween(item.lastWashedAt, now));
  const kind = daysAgo >= intervalDays * 1.5 ? 'overdue' : daysAgo >= intervalDays ? 'due' : 'ok';
  return { kind, intervalDays, daysAgo };
}

export function isRefreshDue(status: RefreshStatus | null): boolean {
  return status?.kind === 'due' || status?.kind === 'overdue';
}

// Items with a refresh interval, most urgent first: overdue and due items by
// how far past their interval they are, then items without a known date,
// then items that are on time, closest to their due date first.
export function sortByRefreshUrgency<T extends Pick<TextileItem, 'name' | 'refreshIntervalDays' | 'lastWashedAt'>>(
  items: readonly T[],
  now: number,
): { item: T; status: RefreshStatus }[] {
  const rank = (s: RefreshStatus) => (isRefreshDue(s) ? 0 : s.kind === 'unknown' ? 1 : 2);
  const ratio = (s: RefreshStatus) => (s.kind === 'unknown' ? 0 : s.daysAgo / s.intervalDays);
  return items
    .flatMap((item) => {
      const status = refreshStatus(item, now);
      return status ? [{ item, status }] : [];
    })
    .sort(
      (a, b) =>
        rank(a.status) - rank(b.status) ||
        ratio(b.status) - ratio(a.status) ||
        a.item.name.localeCompare(b.item.name, 'nl', { sensitivity: 'base' }),
    );
}
