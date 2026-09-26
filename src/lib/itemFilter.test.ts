import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Category, ColorGroup } from '../types.ts';
import { EMPTY_FILTER, filterItems } from './itemFilter.ts';

const item = (
  name: string,
  colorGroup: ColorGroup,
  category: Category,
  brand?: string,
  isDirty = false,
) => ({ name, colorGroup, category, brand, isDirty });

const items = [
  item('Chino lichtblauw', 'light', 'bottom', 'Uniqlo'),
  item('Zwarte jeans', 'dark', 'bottom', "Levi's", true),
  item('Crème trui', 'light', 'knitwear'),
  item('badhanddoek wit', 'white', 'towel'),
];

const names = (list: { name: string }[]) => list.map((i) => i.name);

test('empty filter returns everything sorted by name, case-insensitive', () => {
  assert.deepEqual(names(filterItems(items, EMPTY_FILTER)), [
    'badhanddoek wit',
    'Chino lichtblauw',
    'Crème trui',
    'Zwarte jeans',
  ]);
});

test('filters on color group', () => {
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, colorGroup: 'light' })), [
    'Chino lichtblauw',
    'Crème trui',
  ]);
});

test('combines color group and category', () => {
  assert.deepEqual(
    names(filterItems(items, { ...EMPTY_FILTER, colorGroup: 'light', category: 'bottom' })),
    ['Chino lichtblauw'],
  );
});

test('search ignores case and diacritics', () => {
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, query: 'CREME' })), ['Crème trui']);
});

test('search matches brand and requires every word', () => {
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, query: 'uniqlo chino' })), [
    'Chino lichtblauw',
  ]);
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, query: 'uniqlo jeans' })), []);
});

test('does not mutate the input', () => {
  const copy = [...items];
  filterItems(items, EMPTY_FILTER);
  assert.deepEqual(items, copy);
});

test('filters on dirty state', () => {
  assert.deepEqual(names(filterItems(items, { ...EMPTY_FILTER, dirty: true })), ['Zwarte jeans']);
  assert.equal(filterItems(items, { ...EMPTY_FILTER, dirty: false }).length, 3);
});
