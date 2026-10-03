// "Instellingen overnemen van…": fill the item form with the washing
// instructions of another item, e.g. for many underpants of one brand with
// different prints. A proposal, like the label scan: the user reviews it.

import type { TextileItem } from '../types.ts';
import { filterItems, EMPTY_FILTER } from './itemFilter.ts';

// What is copied: the washing instructions plus brand, material and category.
// Not copied, on purpose (DECISIONS.md):
// - name, photo, labelPhoto: they describe this particular item;
// - colorGroup: different prints can be in different color groups, and the
//   color group decides which wash an item goes into;
// - state (isDirty, wearCount, lastWashedAt, createdAt) and per-item choices
//   (refreshIntervalDays, wearsBeforeWash, groupId).
export const COPIED_FIELDS = [
  'category',
  'brand',
  'maxTempC',
  'fabricClass',
  'washSeparately',
  'bleachAllowed',
  'ironMaxDots',
  'tumbleDryAllowed',
  'material',
] as const satisfies readonly (keyof TextileItem)[];

export type CopiedFields = Pick<TextileItem, (typeof COPIED_FIELDS)[number]>;

export function copySettings(source: TextileItem): CopiedFields {
  return {
    category: source.category,
    brand: source.brand,
    maxTempC: source.maxTempC,
    fabricClass: source.fabricClass,
    washSeparately: source.washSeparately,
    bleachAllowed: source.bleachAllowed,
    ironMaxDots: source.ironMaxDots,
    tumbleDryAllowed: source.tumbleDryAllowed,
    material: source.material,
  };
}

// Items to copy from: every item except the one being edited, searched on
// name and brand like the closet, alphabetically.
export function copyCandidates<T extends TextileItem>(
  items: readonly T[],
  query: string,
  excludeId: string | undefined,
): T[] {
  return filterItems(
    items.filter((i) => i.id !== excludeId),
    { ...EMPTY_FILTER, query, sort: 'name' },
  );
}
