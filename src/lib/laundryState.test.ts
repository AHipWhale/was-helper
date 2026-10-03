import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultWearsBeforeWash, markWashed, markWorn, moveToBasket, moveToCloset, wearsBeforeWash } from './laundryState.ts';

const shirt = { category: 'top' as const, wearCount: 0, isDirty: false };
const sock = { category: 'socks' as const, wearCount: 0, isDirty: false };

test('wearing increments the wear count', () => {
  assert.deepEqual(markWorn({ ...shirt, wearCount: 2 }), { wearCount: 3 });
});

test('a sock goes into the basket after one wear', () => {
  assert.deepEqual(markWorn(sock), { wearCount: 1, isDirty: true });
});

test('underwear goes into the basket after one wear too', () => {
  assert.deepEqual(markWorn({ ...sock, category: 'underwear' }), { wearCount: 1, isDirty: true });
});

test('a T-shirt without a threshold stays in the closet', () => {
  assert.deepEqual(markWorn(shirt), { wearCount: 1 });
});

test('wearing an item already in the basket changes nothing but the count', () => {
  assert.deepEqual(markWorn({ ...sock, wearCount: 1, isDirty: true }), { wearCount: 2 });
});

test('an own threshold of 3 moves the item at the third wear', () => {
  let item = { ...shirt, wearsBeforeWash: 3 };
  const patches = [1, 2, 3].map(() => {
    const patch = markWorn(item);
    item = { ...item, ...patch };
    return patch;
  });
  assert.deepEqual(patches, [{ wearCount: 1 }, { wearCount: 2 }, { wearCount: 3, isDirty: true }]);
});

test('"not automatic" (0) switches the automation off, also for socks', () => {
  assert.deepEqual(markWorn({ ...sock, wearsBeforeWash: 0 }), { wearCount: 1 });
  assert.equal(wearsBeforeWash({ category: 'socks', wearsBeforeWash: 0 }), undefined);
});

test('the threshold: own value first, otherwise the category default', () => {
  assert.equal(wearsBeforeWash({ category: 'socks' }), 1);
  assert.equal(wearsBeforeWash({ category: 'underwear' }), 1);
  assert.equal(wearsBeforeWash({ category: 'top' }), undefined);
  assert.equal(wearsBeforeWash({ category: 'socks', wearsBeforeWash: 2 }), 2);
  assert.equal(wearsBeforeWash({ category: 'top', wearsBeforeWash: 4 }), 4);
  assert.equal(defaultWearsBeforeWash('socks'), 1);
  assert.equal(defaultWearsBeforeWash('bedding'), undefined);
});

test('after washing the automation is loaded again: the cycle works twice', () => {
  let item = { ...sock };
  for (const round of [1, 2]) {
    item = { ...item, ...markWorn(item) };
    assert.deepEqual([item.wearCount, item.isDirty], [1, true], `round ${round}: worn`);
    item = { ...item, ...markWashed(round) };
    assert.deepEqual([item.wearCount, item.isDirty], [0, false], `round ${round}: washed`);
  }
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
