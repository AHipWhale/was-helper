import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  calendarDaysBetween,
  isRefreshDue,
  refreshStatus,
  sortByRefreshUrgency,
  suggestedRefreshInterval,
} from './refresh.ts';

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
