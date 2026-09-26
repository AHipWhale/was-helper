import assert from 'node:assert/strict';
import { test } from 'node:test';
import { markWashed, markWorn, moveToBasket, moveToCloset } from './laundryState.ts';

test('wearing increments the wear count', () => {
  assert.deepEqual(markWorn({ wearCount: 2 }), { wearCount: 3 });
});

test('basket round trip only toggles isDirty and keeps the wear count', () => {
  assert.deepEqual(moveToBasket(), { isDirty: true });
  assert.deepEqual(moveToCloset(), { isDirty: false });
});

test('washing cleans, resets the wear count and records the time', () => {
  assert.deepEqual(markWashed(1_700_000_000_000), {
    isDirty: false,
    wearCount: 0,
    lastWashedAt: 1_700_000_000_000,
  });
});
