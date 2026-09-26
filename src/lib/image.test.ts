import assert from 'node:assert/strict';
import { test } from 'node:test';
import { THUMBNAIL, fitWithin } from './image.ts';

test('scales a landscape iPhone photo to 320 on the long side', () => {
  assert.deepEqual(fitWithin({ width: 4032, height: 3024 }, THUMBNAIL.maxSide), {
    width: 320,
    height: 240,
  });
});

test('scales a portrait photo by its height', () => {
  assert.deepEqual(fitWithin({ width: 3024, height: 4032 }, 1024), {
    width: 768,
    height: 1024,
  });
});

test('never scales up', () => {
  assert.deepEqual(fitWithin({ width: 200, height: 100 }, 320), { width: 200, height: 100 });
});

test('keeps an exact fit unchanged', () => {
  assert.deepEqual(fitWithin({ width: 320, height: 320 }, 320), { width: 320, height: 320 });
});

test('never produces a zero dimension for extreme ratios', () => {
  assert.deepEqual(fitWithin({ width: 10000, height: 2 }, 320), { width: 320, height: 1 });
});
