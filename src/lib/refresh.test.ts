import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  REFRESH_CATEGORIES,
  allowedRefreshInterval,
  allowsRefreshInterval,
  calendarDaysBetween,
  intervalAfterCategoryChange,
  isRefreshDue,
  itemsWithDisallowedRefresh,
  refreshStatus,
  sortByRefreshUrgency,
  suggestedRefreshInterval,
} from './refresh.ts';
import { CATEGORIES } from '../types.ts';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m - 1, d, h).getTime();

test('suggests 7 days for towels, 14 for bedding, nothing for clothing', () => {
  assert.equal(suggestedRefreshInterval('towel'), 7);
  assert.equal(suggestedRefreshInterval('bedding'), 14);
  assert.equal(suggestedRefreshInterval('top'), undefined);
});

test('counts calendar days, not 24-hour periods', () => {
  assert.equal(calendarDaysBetween(at(2026, 9, 20, 22), at(2026, 9, 27, 8)), 7);
  assert.equal(calendarDaysBetween(at(2026, 9, 20, 1), at(2026, 9, 20, 23)), 0);
});

test('is not thrown off by a daylight saving transition', () => {
  // Europe switches back to winter time on 2026-10-25.
  assert.equal(calendarDaysBetween(at(2026, 10, 20, 0), at(2026, 10, 30, 0)), 10);
});

test('no interval means the item does not take part', () => {
  assert.equal(refreshStatus({ lastWashedAt: at(2026, 9, 1) }, at(2026, 9, 26)), null);
});

test('missing date is unknown', () => {
  assert.deepEqual(refreshStatus({ refreshIntervalDays: 7 }, at(2026, 9, 26)), {
    kind: 'unknown',
    intervalDays: 7,
  });
});

test('status thresholds: below interval, at interval, at 1.5 × interval', () => {
  const now = at(2026, 9, 26);
  const status = (daysAgo: number) =>
    refreshStatus({ refreshIntervalDays: 14, lastWashedAt: at(2026, 9, 26 - daysAgo) }, now)?.kind;
  assert.equal(status(13), 'ok');
  assert.equal(status(14), 'due');
  assert.equal(status(20), 'due');
  assert.equal(status(21), 'overdue');
});

test('a date in the future counts as today', () => {
  const status = refreshStatus({ refreshIntervalDays: 7, lastWashedAt: at(2026, 9, 28) }, at(2026, 9, 26));
  assert.deepEqual(status, { kind: 'ok', intervalDays: 7, daysAgo: 0 });
});

test('sorts overdue first, then unknown, then on time; skips items without interval', () => {
  const now = at(2026, 9, 26);
  const items = [
    { name: 'Shirt', lastWashedAt: at(2026, 9, 1) },
    { name: 'Handdoek', refreshIntervalDays: 7, lastWashedAt: at(2026, 9, 24) }, // 2/7
    { name: 'Theedoek', refreshIntervalDays: 4, lastWashedAt: at(2026, 9, 16) }, // 10/4
    { name: 'Hoeslaken', refreshIntervalDays: 14 },
    { name: 'Dekbedovertrek', refreshIntervalDays: 14, lastWashedAt: at(2026, 9, 12) }, // 14/14
    { name: 'Badjas', refreshIntervalDays: 7, lastWashedAt: at(2026, 9, 21) }, // 5/7
  ];
  assert.deepEqual(
    sortByRefreshUrgency(items, now).map((r) => r.item.name),
    ['Theedoek', 'Dekbedovertrek', 'Hoeslaken', 'Badjas', 'Handdoek'],
  );
});

test('missing lastWashedAt gives unknown status without a day count, and is not due', () => {
  const status = refreshStatus({ refreshIntervalDays: 14, lastWashedAt: undefined }, at(2026, 9, 26));
  assert.equal(status?.kind, 'unknown');
  assert.equal(status && 'daysAgo' in status, false);
  assert.equal(isRefreshDue(status), false);
});

test('sorting works when no item has a lastWashedAt', () => {
  const items = [
    { name: 'Sloop', refreshIntervalDays: 14 },
    { name: 'Hoeslaken', refreshIntervalDays: 14 },
  ];
  const rows = sortByRefreshUrgency(items, at(2026, 9, 26));
  assert.deepEqual(rows.map((r) => [r.item.name, r.status.kind]), [
    ['Hoeslaken', 'unknown'],
    ['Sloop', 'unknown'],
  ]);
});

// --- Which categories may have a rhythm -----------------------------------------

test('only towels and bedding may have a refresh rhythm', () => {
  assert.deepEqual([...REFRESH_CATEGORIES], ['towel', 'bedding']);
  assert.deepEqual(CATEGORIES.filter(allowsRefreshInterval), ['towel', 'bedding']);
});

test('a suggestion exists exactly for the allowed categories', () => {
  for (const c of CATEGORIES) {
    assert.equal(suggestedRefreshInterval(c) !== undefined, allowsRefreshInterval(c), c);
  }
});

test('the safety net drops an interval outside the allowed categories', () => {
  assert.equal(allowedRefreshInterval('towel', 4), 4);
  assert.equal(allowedRefreshInterval('bedding', 14), 14);
  assert.equal(allowedRefreshInterval('top', 7), undefined);
  assert.equal(allowedRefreshInterval('socks', undefined), undefined);
});

test('switching to a category without a rhythm clears the interval', () => {
  assert.equal(intervalAfterCategoryChange('top', 7, true), undefined);
  assert.equal(intervalAfterCategoryChange('top', 7, false), undefined);
});

test('switching to an allowed category suggests for an untouched new item, keeps a chosen value otherwise', () => {
  assert.equal(intervalAfterCategoryChange('bedding', undefined, false), 14);
  assert.equal(intervalAfterCategoryChange('towel', 4, true), 4);
  assert.equal(intervalAfterCategoryChange('towel', undefined, true), undefined);
});

test('the migration finds rhythms on other categories and leaves towels, including tea towels, alone', () => {
  const items = [
    { name: 'Theedoek', category: 'towel' as const, refreshIntervalDays: 4 },
    { name: 'Hoeslaken', category: 'bedding' as const, refreshIntervalDays: 14 },
    { name: 'Pyjama', category: 'top' as const, refreshIntervalDays: 7 },
    { name: 'Badjas', category: 'other' as const, refreshIntervalDays: 10 },
    { name: 'Shirt', category: 'top' as const },
  ];
  assert.deepEqual(itemsWithDisallowedRefresh(items).map((i) => i.name), ['Pyjama', 'Badjas']);
  assert.deepEqual(itemsWithDisallowedRefresh(items.slice(0, 2)), []);
});
