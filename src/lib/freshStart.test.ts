import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearClothesAndLoads, type ClearableTable } from './freshStart.ts';

// An in-memory stand-in for the four tables of wasbeheer-db. The transaction
// records which tables it covers and whether each clear happened inside it.
function fakeDb() {
  let inTransaction = false;
  const log: string[] = [];
  const table = (name: string, rows: unknown[]) => ({
    name,
    rows,
    clear: async () => {
      log.push(`${inTransaction ? 'in' : 'outside'} transaction: clear ${name}`);
      rows.length = 0;
    },
  });
  const db = {
    items: table('items', [{ id: 'chino' }, { id: 'handdoek' }]),
    loads: table('loads', [{ id: 'l1', status: 'planned' }, { id: 'l2', status: 'done' }]),
    programs: table('programs', [{ id: 'katoen', name: 'Katoen' }, { id: 'wol', name: 'Wol' }]),
    settings: table('settings', [
      { key: 'gemini:apiKey', value: 'AIza…' },
      { key: 'gemini:model', value: 'gemini-3.5-flash-lite' },
      { key: 'programs:checked', value: true },
    ]),
    async transaction(mode: 'rw', a: ClearableTable & { name: string }, b: ClearableTable & { name: string }, scope: () => Promise<void>) {
      log.push(`transaction ${mode}: ${a.name}, ${b.name}`);
      inTransaction = true;
      try {
        await scope();
      } finally {
        inTransaction = false;
      }
    },
  };
  return { db, log };
}

test('items and loads are gone afterwards', async () => {
  const { db } = fakeDb();
  await clearClothesAndLoads(db);
  assert.deepEqual(db.items.rows, []);
  assert.deepEqual(db.loads.rows, []);
});

test('programs and settings stay exactly as they were', async () => {
  const { db } = fakeDb();
  const programs = structuredClone(db.programs.rows);
  const settings = structuredClone(db.settings.rows);
  await clearClothesAndLoads(db);
  assert.deepEqual(db.programs.rows, programs);
  assert.deepEqual(db.settings.rows, settings);
});

test('both tables are cleared inside one read-write transaction over items and loads', async () => {
  const { db, log } = fakeDb();
  await clearClothesAndLoads(db);
  assert.deepEqual(log, [
    'transaction rw: items, loads',
    'in transaction: clear items',
    'in transaction: clear loads',
  ]);
});
