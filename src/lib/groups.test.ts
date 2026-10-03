import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextileItem } from '../types.ts';
import {
  copyBytes,
  copyItem,
  groupCopies,
  pickForBasket,
  pickForCloset,
  pickForWear,
  summarizeGroup,
  type ClosetEntry,
} from './groups.ts';

function item(id: string, overrides: Partial<TextileItem> = {}): TextileItem {
  return {
    id,
    name: id,
    category: 'socks',
    colorGroup: 'white',
    maxTempC: 60,
    fabricClass: 'cotton',
    washSeparately: false,
    bleachAllowed: false,
    ironMaxDots: null,
    tumbleDryAllowed: null,
    isDirty: false,
    wearCount: 0,
    createdAt: 0,
    updatedAt: 0,
    ...overrides,
  };
}

const show = (entries: ClosetEntry<TextileItem>[]) =>
  entries.map((e) => (e.kind === 'item' ? e.item.id : `[${e.members.map((m) => m.id).join(',')}]`));

// --- Grouping in the closet ---------------------------------------------------------

test('copies with the same groupId become one card; other items stay single', () => {
  const sorted = [
    item('shirt', { createdAt: 5 }),
    item('sok-3', { groupId: 'g', createdAt: 4 }),
    item('sok-2', { groupId: 'g', createdAt: 3 }),
    item('sok-1', { groupId: 'g', createdAt: 1 }),
    item('broek', { createdAt: 2 }),
  ];
  assert.deepEqual(show(groupCopies(sorted, 'newest')), ['shirt', '[sok-1,sok-2,sok-3]', 'broek']);
});

test('newest first: a group takes the place of its newest member', () => {
  // Sorted newest first: sok-new (9), shirt (5), sok-old (1).
  const sorted = [item('sok-new', { groupId: 'g', createdAt: 9 }), item('shirt', { createdAt: 5 }), item('sok-old', { groupId: 'g', createdAt: 1 })];
  assert.deepEqual(show(groupCopies(sorted, 'newest')), ['[sok-old,sok-new]', 'shirt']);
});

test('by name: a group takes the place of its oldest member', () => {
  // Sorted by name: a-sok (copy, new), b-shirt, c-sok (original, old).
  const sorted = [
    item('a-sok', { groupId: 'g', createdAt: 9 }),
    item('b-shirt', { createdAt: 5 }),
    item('c-sok', { groupId: 'g', createdAt: 1 }),
  ];
  assert.deepEqual(show(groupCopies(sorted, 'name')), ['b-shirt', '[c-sok,a-sok]']);
});

test('a group with one remaining member is shown as a plain item', () => {
  assert.deepEqual(show(groupCopies([item('sok', { groupId: 'g' }), item('shirt')], 'newest')), ['sok', 'shirt']);
});

test('works on a filtered list: only the visible members form the card', () => {
  const sorted = [item('a', { groupId: 'g', createdAt: 1 }), item('b', { groupId: 'g', createdAt: 2 })];
  assert.deepEqual(show(groupCopies(sorted.slice(0, 1), 'newest')), ['a']);
  assert.deepEqual(show(groupCopies(sorted, 'newest')), ['[a,b]']);
});

// --- The card --------------------------------------------------------------------

test('the card counts copies in the basket and worn clean copies, and uses the oldest', () => {
  const s = summarizeGroup([
    item('c', { createdAt: 3, isDirty: true, wearCount: 1 }),
    item('a', { createdAt: 1, photo: new Uint8Array([1]).buffer }),
    item('b', { createdAt: 2, wearCount: 2 }),
    item('d', { createdAt: 4, isDirty: true }),
  ]);
  assert.deepEqual([s.count, s.inBasket, s.worn, s.oldest.id], [4, 2, 1, 'a']);
  assert.deepEqual(s.shared, { category: 'socks', colorGroup: 'white', maxTempC: 60 });
});

test('members with different washing settings have no shared values on the card', () => {
  for (const different of [{ maxTempC: 40 as const }, { colorGroup: 'dark' as const }, { fabricClass: 'wool' as const }, { category: 'underwear' as const }, { washSeparately: true }]) {
    assert.equal(summarizeGroup([item('a'), item('b', different)]).shared, undefined, JSON.stringify(different));
  }
});

// --- Which copy an action works on ------------------------------------------------

test('"Gedragen" takes the clean copy with the lowest wear count, the oldest on a tie', () => {
  const members = [
    item('worn', { createdAt: 1, wearCount: 1 }),
    item('young', { createdAt: 5 }),
    item('old', { createdAt: 2 }),
    item('dirty', { createdAt: 0, isDirty: true }),
  ];
  assert.equal(pickForWear(members)?.id, 'old');
  assert.equal(pickForWear([item('x', { isDirty: true })]), undefined);
});

test('"Naar de wasmand" takes that many clean copies in the same order', () => {
  const members = [item('a', { createdAt: 3 }), item('b', { createdAt: 1, wearCount: 2 }), item('c', { createdAt: 2 }), item('d', { isDirty: true })];
  assert.deepEqual(pickForBasket(members, 2).map((m) => m.id), ['c', 'a']);
  assert.deepEqual(pickForBasket(members, 10).map((m) => m.id), ['c', 'a', 'b']);
  assert.deepEqual(pickForBasket(members, 0), []);
});

test('"Terug naar de kast" takes dirty copies that are not in a planned load, oldest first', () => {
  const members = [
    item('in-load', { createdAt: 1, isDirty: true }),
    item('b', { createdAt: 3, isDirty: true }),
    item('a', { createdAt: 2, isDirty: true }),
    item('clean', { createdAt: 0 }),
  ];
  assert.deepEqual(pickForCloset(members, 5, new Set(['in-load'])).map((m) => m.id), ['a', 'b']);
  assert.deepEqual(pickForCloset(members, 1, new Set()).map((m) => m.id), ['in-load']);
});

test('the picks are deterministic regardless of input order', () => {
  const members = [item('a', { createdAt: 1 }), item('b', { createdAt: 1 }), item('c', { createdAt: 2 })];
  assert.equal(pickForWear(members)?.id, 'a');
  assert.equal(pickForWear([...members].reverse())?.id, 'a');
});

// --- Making copies -------------------------------------------------------------------

test('a copy takes everything over except its state', () => {
  const source = item('src', {
    name: 'Witte sok',
    brand: 'Hema',
    photo: new Uint8Array([1, 2, 3]).buffer,
    labelPhoto: new Uint8Array([4, 5]).buffer,
    material: 'katoen',
    notes: 'n',
    wearsBeforeWash: 1,
    isDirty: true,
    wearCount: 3,
    lastWashedAt: 500,
    createdAt: 10,
    updatedAt: 20,
  });
  const copy = copyItem(source, { id: 'new', groupId: 'g', now: 999 });
  const { lastWashedAt: _washed, ...withoutWashDate } = source;
  assert.deepEqual(copy, {
    ...withoutWashDate,
    id: 'new',
    groupId: 'g',
    isDirty: false,
    wearCount: 0,
    createdAt: 999,
    updatedAt: 999,
  });
  assert.equal('lastWashedAt' in copy, false);
  assert.equal(copy.photo, source.photo);
});

test('a copy costs the bytes of its photos', () => {
  assert.equal(copyBytes({ photo: new Uint8Array(40_000).buffer, labelPhoto: new Uint8Array(100_000).buffer }), 140_000);
  assert.equal(copyBytes({}), 0);
});
