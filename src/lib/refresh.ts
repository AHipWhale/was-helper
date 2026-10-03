import type { Category, TextileItem } from '../types.ts';

// Refresh rhythm for towels and bedding, see SPEC.md §4.5.

// The only categories that may have a refresh rhythm. To allow another
// category, add it here (and a suggestion below if it should get one).
export const REFRESH_CATEGORIES = ['towel', 'bedding'] as const satisfies readonly Category[];

export function allowsRefreshInterval(category: Category): boolean {
  return (REFRESH_CATEGORIES as readonly Category[]).includes(category);
}

// Suggested interval when an item gets one of the REFRESH_CATEGORIES. A tea
// towel (4 days) has no category of its own; it is a towel, and the form
// offers 4 days as a quick pick.
const SUGGESTED_DAYS: Record<(typeof REFRESH_CATEGORIES)[number], number> = { towel: 7, bedding: 14 };

export function suggestedRefreshInterval(category: Category): number | undefined {
  return allowsRefreshInterval(category) ? SUGGESTED_DAYS[category as keyof typeof SUGGESTED_DAYS] : undefined;
}

// The interval an item of this category may keep: none outside the
// REFRESH_CATEGORIES. The safety net for every write, not only the form.
export function allowedRefreshInterval(category: Category, interval: number | undefined): number | undefined {
  return allowsRefreshInterval(category) ? interval : undefined;
}

// The interval in the form after the category changes. A category without a
// rhythm clears it rather than keeping it invisibly. A new item that the user
// has not given an interval yet gets the category's suggestion.
export function intervalAfterCategoryChange(
  category: Category,
  current: number | undefined,
  touchedByUser: boolean,
): number | undefined {
  if (!allowsRefreshInterval(category)) return undefined;
  return touchedByUser ? current : suggestedRefreshInterval(category);
}

// Items that have a refresh rhythm their category may not have. Found by the
// startup migration that clears them.
export function itemsWithDisallowedRefresh<T extends Pick<TextileItem, 'category' | 'refreshIntervalDays'>>(
  items: readonly T[],
): T[] {
  return items.filter((i) => i.refreshIntervalDays !== undefined && !allowsRefreshInterval(i.category));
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
