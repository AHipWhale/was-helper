import { CATEGORIES, type Category, type ColorGroup, type TextileItem } from '../types.ts';

export type ItemSort = 'newest' | 'name';

export interface ItemFilter {
  query: string;
  colorGroup: ColorGroup | null;
  category: Category | null;
  // true = only items in the basket, false = only clean items, null = all
  dirty: boolean | null;
  // View choices, not filters: they never count as an active filter and are
  // kept when the filters are cleared.
  sort: ItemSort;
  groupByCategory: boolean;
}

export const EMPTY_FILTER: ItemFilter = {
  query: '',
  colorGroup: null,
  category: null,
  dirty: null,
  sort: 'newest',
  groupByCategory: false,
};

type FilterableItem = Pick<TextileItem, 'name' | 'brand' | 'colorGroup' | 'category' | 'isDirty' | 'createdAt'>;

// Lowercases and strips diacritics, so "creme" finds "Crème".
export function normalize(text: string): string {
  return text.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
}

// Whether any real filter is set. Sorting and grouping do not count.
export function hasActiveFilter(filter: ItemFilter): boolean {
  return filter.query !== '' || filter.colorGroup !== null || filter.category !== null || filter.dirty !== null;
}

// Clears the filters and keeps the view choices.
export function clearFilters(filter: ItemFilter): ItemFilter {
  return { ...EMPTY_FILTER, sort: filter.sort, groupByCategory: filter.groupByCategory };
}

const byName = (a: FilterableItem, b: FilterableItem) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' });

// Filters on color group, category and dirty state, and searches name and
// brand; every search word must match somewhere. Returns a flat list, sorted:
// - 'newest': most recently added first (createdAt is not indexed; sorting in
//   memory is fine for a wardrobe);
// - 'name': alphabetically.
export function filterItems<T extends FilterableItem>(items: readonly T[], filter: ItemFilter): T[] {
  const words = normalize(filter.query).split(/\s+/).filter(Boolean);
  const compare =
    filter.sort === 'name'
      ? (a: T, b: T) => byName(a, b) || b.createdAt - a.createdAt
      : (a: T, b: T) => b.createdAt - a.createdAt || byName(a, b);
  return items
    .filter((item) => filter.colorGroup === null || item.colorGroup === filter.colorGroup)
    .filter((item) => filter.category === null || item.category === filter.category)
    .filter((item) => filter.dirty === null || item.isDirty === filter.dirty)
    .filter((item) => {
      if (words.length === 0) return true;
      const haystack = normalize(`${item.name} ${item.brand ?? ''}`);
      return words.every((word) => haystack.includes(word));
    })
    .sort(compare);
}

export interface CategoryGroup<T> {
  category: Category;
  items: T[];
}

// Presentation only: groups an already sorted list under its categories, in
// the fixed order of CATEGORIES (a deliberate order, not alphabetical). The
// order within each group is the order of the input. Empty groups are left out.
export function groupByCategory<T extends Pick<TextileItem, 'category'>>(items: readonly T[]): CategoryGroup<T>[] {
  return CATEGORIES.map((category) => ({ category, items: items.filter((i) => i.category === category) })).filter(
    (group) => group.items.length > 0,
  );
}
