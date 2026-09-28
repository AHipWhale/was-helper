import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Category, ColorGroup } from '../types.ts';
import {
  EMPTY_FILTER,
  clearFilters,
  filterItems,
  groupByCategory,
  hasActiveFilter,
  type ItemFilter,
} from './itemFilter.ts';

const item = (
  name: string,
  colorGroup: ColorGroup,
  category: Category,
  brand?: string,
  isDirty = false,
  createdAt = 0,
) => ({ name, colorGroup, category, brand, isDirty, createdAt });

// createdAt: added in the order chino, jeans, trui, handdoek.
const items = [
  item('Chino lichtblauw', 'light', 'bottom', 'Uniqlo', false, 1),
  item('Zwarte jeans', 'dark', 'bottom', "Levi's", true, 2),
  item('Crème trui', 'light', 'knitwear', undefined, false, 3),
  item('badhanddoek wit', 'white', 'towel', undefined, false, 4),
];

// The filter tests below check which items remain, in name order.
const BY_NAME: ItemFilter = { ...EMPTY_FILTER, sort: 'name' };

const names = (list: { name: string }[]) => list.map((i) => i.name);

test('sorting by name is alphabetical and case-insensitive', () => {
  assert.deepEqual(names(filterItems(items, BY_NAME)), [
    'badhanddoek wit',
    'Chino lichtblauw',
    'Crème trui',
    'Zwarte jeans',
  ]);
});

test('filters on color group', () => {
  assert.deepEqual(names(filterItems(items, { ...BY_NAME, colorGroup: 'light' })), [
    'Chino lichtblauw',
    'Crème trui',
  ]);
});

test('combines color group and category', () => {
  assert.deepEqual(
    names(filterItems(items, { ...BY_NAME, colorGroup: 'light', category: 'bottom' })),
    ['Chino lichtblauw'],
  );
});

test('search ignores case and diacritics', () => {
  assert.deepEqual(names(filterItems(items, { ...BY_NAME, query: 'CREME' })), ['Crème trui']);
});

test('search matches brand and requires every word', () => {
  assert.deepEqual(names(filterItems(items, { ...BY_NAME, query: 'uniqlo chino' })), [
    'Chino lichtblauw',
  ]);
  assert.deepEqual(names(filterItems(items, { ...BY_NAME, query: 'uniqlo jeans' })), []);
});

test('does not mutate the input', () => {
  const copy = [...items];
  filterItems(items, BY_NAME);
  assert.deepEqual(items, copy);
});

test('filters on dirty state', () => {
  assert.deepEqual(names(filterItems(items, { ...BY_NAME, dirty: true })), ['Zwarte jeans']);
  assert.equal(filterItems(items, { ...BY_NAME, dirty: false }).length, 3);
});

// --- Sorting -----------------------------------------------------------------

test('newest first is the default: most recently added on top', () => {
  assert.equal(EMPTY_FILTER.sort, 'newest');
  assert.deepEqual(names(filterItems(items, EMPTY_FILTER)), [
    'badhanddoek wit',
    'Crème trui',
    'Zwarte jeans',
    'Chino lichtblauw',
  ]);
});

test('newest first falls back to name for items added at the same moment', () => {
  const same = [item('Sok B', 'white', 'socks', undefined, false, 5), item('Sok A', 'white', 'socks', undefined, false, 5)];
  assert.deepEqual(names(filterItems(same, EMPTY_FILTER)), ['Sok A', 'Sok B']);
});

test('sorting applies after filtering', () => {
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, colorGroup: 'light' })), ['Crème trui', 'Chino lichtblauw']);
});

// --- Grouping ----------------------------------------------------------------

const categoriesOf = (groups: { category: string }[]) => groups.map((g) => g.category);

test('groups follow the fixed order of CATEGORIES, not the alphabet', () => {
  const groups = groupByCategory([
    item('Handdoek', 'white', 'towel'),
    item('Jas', 'dark', 'outerwear'),
    item('Shirt', 'white', 'top'),
    item('Broek', 'dark', 'bottom'),
  ]);
  // CATEGORIES: top, bottom, dress, outerwear, knitwear, …, towel, …
  assert.deepEqual(categoriesOf(groups), ['top', 'bottom', 'outerwear', 'towel']);
});

test('empty categories are left out', () => {
  const groups = groupByCategory(filterItems(items, EMPTY_FILTER));
  assert.deepEqual(categoriesOf(groups), ['bottom', 'knitwear', 'towel']);
  assert.ok(groups.every((g) => g.items.length > 0));
  assert.deepEqual(groupByCategory([]), []);
});

test('within a group the chosen sorting is kept', () => {
  const newest = groupByCategory(filterItems(items, EMPTY_FILTER));
  assert.deepEqual(names(newest.find((g) => g.category === 'bottom')!.items), ['Zwarte jeans', 'Chino lichtblauw']);
  const byName = groupByCategory(filterItems(items, BY_NAME));
  assert.deepEqual(names(byName.find((g) => g.category === 'bottom')!.items), ['Chino lichtblauw', 'Zwarte jeans']);
});

// --- View choices are not filters -----------------------------------------------

test('sorting and grouping do not count as an active filter', () => {
  assert.equal(hasActiveFilter({ ...EMPTY_FILTER, sort: 'name', groupByCategory: true }), false);
  assert.equal(hasActiveFilter({ ...EMPTY_FILTER, dirty: true }), true);
});

test('clearing the filters keeps sorting and grouping', () => {
  const cleared = clearFilters({ query: 'jeans', colorGroup: 'dark', category: 'bottom', dirty: true, sort: 'name', groupByCategory: true });
  assert.deepEqual(cleared, { ...EMPTY_FILTER, sort: 'name', groupByCategory: true });
});
