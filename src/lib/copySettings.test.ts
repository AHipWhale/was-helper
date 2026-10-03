import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextileItem } from '../types.ts';
import { COPIED_FIELDS, copyCandidates, copySettings } from './copySettings.ts';

function item(overrides: Partial<TextileItem> = {}): TextileItem {
  return {
    id: 'src',
    name: 'Onderbroek print A',
    category: 'underwear',
    brand: 'Bjorn Borg',
    photo: new Uint8Array([1, 2, 3]).buffer,
    labelPhoto: new Uint8Array([4]).buffer,
    colorGroup: 'red',
    maxTempC: 40,
    fabricClass: 'synthetic',
    washSeparately: false,
    bleachAllowed: false,
    ironMaxDots: 0,
    tumbleDryAllowed: false,
    material: '95% katoen, 5% elastaan',
    notes: 'Binnenstebuiten wassen',
    isDirty: true,
    wearCount: 2,
    lastWashedAt: 1_000,
    refreshIntervalDays: undefined,
    wearsBeforeWash: 2,
    createdAt: 1,
    updatedAt: 2,
    ...overrides,
  };
}

test('copies exactly the washing instructions, brand, material and category', () => {
  assert.deepEqual(copySettings(item()), {
    category: 'underwear',
    brand: 'Bjorn Borg',
    maxTempC: 40,
    fabricClass: 'synthetic',
    washSeparately: false,
    bleachAllowed: false,
    ironMaxDots: 0,
    tumbleDryAllowed: false,
    material: '95% katoen, 5% elastaan',
  });
  assert.deepEqual(Object.keys(copySettings(item())).sort(), [...COPIED_FIELDS].sort());
});

test('never copies name, photos, color group, notes, state or per-item choices', () => {
  const copied = copySettings(item()) as Record<string, unknown>;
  for (const field of [
    'id',
    'name',
    'photo',
    'labelPhoto',
    'colorGroup',
    'notes',
    'isDirty',
    'wearCount',
    'lastWashedAt',
    'createdAt',
    'updatedAt',
    'refreshIntervalDays',
    'wearsBeforeWash',
    'groupId',
  ]) {
    assert.equal(field in copied, false, field);
  }
});

test('"no machine wash" (maxTempC null) and an unknown iron setting are copied as they are', () => {
  const copied = copySettings(item({ maxTempC: null, ironMaxDots: null, tumbleDryAllowed: null }));
  assert.equal(copied.maxTempC, null);
  assert.equal(copied.ironMaxDots, null);
  assert.equal(copied.tumbleDryAllowed, null);
});

test('candidates exclude the item being edited, are searchable and alphabetical', () => {
  const items = [
    item({ id: 'a', name: 'Onderbroek print B' }),
    item({ id: 'b', name: 'Onderbroek print A' }),
    item({ id: 'self', name: 'Onderbroek print C' }),
    item({ id: 'c', name: 'Witte sok', brand: 'Hema', category: 'socks' }),
  ];
  assert.deepEqual(copyCandidates(items, '', 'self').map((i) => i.id), ['b', 'a', 'c']);
  assert.deepEqual(copyCandidates(items, 'print', 'self').map((i) => i.id), ['b', 'a']);
  assert.deepEqual(copyCandidates(items, 'hema', undefined).map((i) => i.id), ['c']);
  assert.equal(copyCandidates(items, '', undefined).length, 4);
});
