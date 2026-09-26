import type { Category, ColorGroup, TextileItem } from '../types.ts';

export interface ItemFilter {
  query: string;
  colorGroup: ColorGroup | null;
  category: Category | null;
  // true = only items in the basket, false = only clean items, null = all
  dirty: boolean | null;
}

export const EMPTY_FILTER: ItemFilter = { query: '', colorGroup: null, category: null, dirty: null };

// Lowercases and strips diacritics, so "creme" finds "Crème".
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

// Filters on color group, category and dirty state, and searches name and brand.
// Every search word must match somewhere. Result is sorted by name.
export function filterItems<
  T extends Pick<TextileItem, 'name' | 'brand' | 'colorGroup' | 'category' | 'isDirty'>,
>(
  items: readonly T[],
  filter: ItemFilter,
): T[] {
  const words = normalize(filter.query).split(/\s+/).filter(Boolean);
  return items
    .filter((item) => filter.colorGroup === null || item.colorGroup === filter.colorGroup)
    .filter((item) => filter.category === null || item.category === filter.category)
    .filter((item) => filter.dirty === null || item.isDirty === filter.dirty)
    .filter((item) => {
      if (words.length === 0) return true;
      const haystack = normalize(`${item.name} ${item.brand ?? ''}`);
      return words.every((word) => haystack.includes(word));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }));
}
