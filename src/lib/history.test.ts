import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WashLoad } from '../types.ts';
import { completedLoads } from './history.ts';

const load = (overrides: Partial<WashLoad>): WashLoad => ({
  id: 'l',
  itemIds: ['a', 'b'],
  colorGroup: 'white',
  handwash: false,
  status: 'done',
  createdAt: 1_000,
  completedAt: 2_000,
  tempC: 60,
  programId: 'katoen',
  ...overrides,
});

const items = [
  { id: 'a', name: 'Handdoek' },
  { id: 'b', name: 'Hoeslaken' },
];
const programs = [{ id: 'katoen', name: 'Katoen' }];

test('only completed loads, newest first', () => {
  const entries = completedLoads(
    [
      load({ id: 'old', completedAt: 1_000 }),
      load({ id: 'planned', status: 'planned', completedAt: undefined }),
      load({ id: 'new', completedAt: 3_000 }),
    ],
    items,
    programs,
  );
  assert.deepEqual(entries.map((e) => e.load.id), ['new', 'old']);
});

test('shows the program with the recorded temperature', () => {
  const [entry] = completedLoads([load({})], items, programs);
  assert.deepEqual(entry.program, { kind: 'program', name: 'Katoen' });
  assert.equal(entry.tempC, 60);
  assert.deepEqual(entry.items, items);
  assert.equal(entry.missingCount, 0);
});

test('a renamed program shows its current name', () => {
  const [entry] = completedLoads([load({})], items, [{ id: 'katoen', name: 'Katoen (hernoemd)' }]);
  assert.deepEqual(entry.program, { kind: 'program', name: 'Katoen (hernoemd)' });
});

test('a deleted program falls back to a readable label instead of an empty place', () => {
  const [entry] = completedLoads([load({})], items, []);
  assert.deepEqual(entry.program, { kind: 'deletedProgram' });
  assert.equal(entry.tempC, 60);
});

test('a load without a program was washed by hand', () => {
  const [entry] = completedLoads([load({ programId: undefined, tempC: 30, handwash: true })], items, programs);
  assert.deepEqual(entry.program, { kind: 'hand' });
  assert.equal(entry.tempC, 30);
});

test('deleted items do not break the entry; they are counted', () => {
  const [entry] = completedLoads([load({ itemIds: ['a', 'gone-1', 'b', 'gone-2'] })], items, programs);
  assert.deepEqual(entry.items.map((i) => i.id), ['a', 'b']);
  assert.equal(entry.missingCount, 2);
});

test('a load whose items are all deleted is still listed', () => {
  const [entry] = completedLoads([load({ itemIds: ['gone'] })], [], programs);
  assert.deepEqual(entry.items, []);
  assert.equal(entry.missingCount, 1);
});

test('a done load without completedAt falls back to createdAt', () => {
  const [entry] = completedLoads([load({ completedAt: undefined, createdAt: 5_000 })], items, programs);
  assert.equal(entry.completedAt, 5_000);
});
