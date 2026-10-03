// Several copies of the same item, e.g. eight identical white socks.
//
// Every physical copy is its own TextileItem; copies share a groupId. The
// planner, basket, loads and export keep working with single items. Only the
// closet and basket show a group as one card (DECISIONS.md). A group exists
// as long as at least two items share its groupId; a single remaining copy is
// shown as a plain item.

import type { TextileItem } from '../types.ts';
import type { ItemSort } from './itemFilter.ts';

type Groupable = Pick<TextileItem, 'id' | 'groupId' | 'createdAt'>;

export type ClosetEntry<T> = { kind: 'item'; item: T } | { kind: 'group'; groupId: string; members: T[] };

// Oldest first, so "the oldest member" is members[0]. Ties by id.
function byAge<T extends Groupable>(a: T, b: T): number {
  return a.createdAt - b.createdAt || a.id.localeCompare(b.id);
}

// Groups an already filtered and sorted list into cards. A group takes the
// place of its oldest member when sorting by name, and of its newest member
// when sorting newest first, so it does not jump through the list when a copy
// is made. Members of a group are listed oldest first.
export function groupCopies<T extends Groupable>(sorted: readonly T[], sort: ItemSort): ClosetEntry<T>[] {
  const groups = new Map<string, T[]>();
  for (const item of sorted) {
    if (item.groupId) groups.set(item.groupId, [...(groups.get(item.groupId) ?? []), item]);
  }
  const anchors = new Map<string, string>();
  for (const [groupId, members] of groups) {
    if (members.length < 2) continue;
    members.sort(byAge);
    anchors.set(groupId, (sort === 'name' ? members[0] : members[members.length - 1]).id);
  }
  const entries: ClosetEntry<T>[] = [];
  for (const item of sorted) {
    const anchor = item.groupId ? anchors.get(item.groupId) : undefined;
    if (anchor === undefined) entries.push({ kind: 'item', item });
    else if (anchor === item.id) entries.push({ kind: 'group', groupId: item.groupId!, members: groups.get(item.groupId!)! });
  }
  return entries;
}

type Summarizable = Pick<
  TextileItem,
  'id' | 'createdAt' | 'name' | 'photo' | 'category' | 'colorGroup' | 'maxTempC' | 'fabricClass' | 'washSeparately' | 'isDirty' | 'wearCount'
>;

export interface GroupSummary<T> {
  count: number;
  inBasket: number;
  // Clean copies that have been worn since their last wash.
  worn: number;
  // The oldest member: its name and photo stand for the group.
  oldest: T;
  // The shared values for the card, or undefined when the members differ in
  // any washing-relevant setting. The planner uses each item's own values, so
  // washing stays correct; the card just must not claim a shared value.
  shared?: Pick<TextileItem, 'category' | 'colorGroup' | 'maxTempC'>;
}

export function summarizeGroup<T extends Summarizable>(members: readonly T[]): GroupSummary<T> {
  const sorted = [...members].sort(byAge);
  const first = sorted[0];
  const same = (key: 'category' | 'colorGroup' | 'maxTempC' | 'fabricClass' | 'washSeparately') =>
    sorted.every((m) => m[key] === first[key]);
  const uniform = same('category') && same('colorGroup') && same('maxTempC') && same('fabricClass') && same('washSeparately');
  return {
    count: sorted.length,
    inBasket: sorted.filter((m) => m.isDirty).length,
    worn: sorted.filter((m) => !m.isDirty && m.wearCount > 0).length,
    oldest: first,
    shared: uniform ? { category: first.category, colorGroup: first.colorGroup, maxTempC: first.maxTempC } : undefined,
  };
}

// --- Which copy an action works on -------------------------------------------
// One tap works on one copy, because you wear one pair of socks. The choice
// must be deterministic.

type Pickable = Pick<TextileItem, 'id' | 'createdAt' | 'isDirty' | 'wearCount'>;

// Clean copies, least worn first, then oldest.
function cleanInWearOrder<T extends Pickable>(members: readonly T[]): T[] {
  return members.filter((m) => !m.isDirty).sort((a, b) => a.wearCount - b.wearCount || byAge(a, b));
}

// "Gedragen": the clean copy with the lowest wear count, the oldest on a tie.
export function pickForWear<T extends Pickable>(members: readonly T[]): T | undefined {
  return cleanInWearOrder(members)[0];
}

// "Naar de wasmand" with a count: that many clean copies, in the same order.
export function pickForBasket<T extends Pickable>(members: readonly T[], count: number): T[] {
  return cleanInWearOrder(members).slice(0, Math.max(0, count));
}

// "Terug naar de kast" with a count: dirty copies that are not in a planned
// load (those belong to the load until it is washed or they are taken out),
// oldest first.
export function pickForCloset<T extends Pickable>(
  members: readonly T[],
  count: number,
  inPlannedLoad: ReadonlySet<string>,
): T[] {
  return members
    .filter((m) => m.isDirty && !inPlannedLoad.has(m.id))
    .sort(byAge)
    .slice(0, Math.max(0, count));
}

// --- Making copies -------------------------------------------------------------

export const MAX_COPIES_AT_ONCE = 20;

// A copy takes everything over except its state: it is clean, unworn, never
// washed, with its own id and creation time. Photos are copied as bytes.
export function copyItem(source: TextileItem, copy: { id: string; groupId: string; now: number }): TextileItem {
  const { lastWashedAt: _lastWashedAt, ...rest } = source;
  return {
    ...rest,
    id: copy.id,
    groupId: copy.groupId,
    isDirty: false,
    wearCount: 0,
    createdAt: copy.now,
    updatedAt: copy.now,
  };
}

// Storage one copy costs: its photos, as bytes.
export function copyBytes(source: Pick<TextileItem, 'photo' | 'labelPhoto'>): number {
  return (source.photo?.byteLength ?? 0) + (source.labelPhoto?.byteLength ?? 0);
}
