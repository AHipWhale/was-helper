import type { Table } from 'dexie';
import { db } from './db';
import { clearClothesAndLoads } from './lib/freshStart';
import { markWashed } from './lib/laundryState';
import { planLoads, splitLoad, type LoadGroup } from './lib/planner';
import type { WashLoad } from './types';

// Invariant: a planned load only holds items that are dirty and unchanged since
// planning. Temperature and program are computed from the items at render time,
// so an item that was edited, washed or deleted must leave its load; see
// detachFromPlannedLoads and its callers in items.ts.

function newLoad(group: LoadGroup, now: number): WashLoad {
  return { ...group, id: crypto.randomUUID(), status: 'planned', createdAt: now };
}

function plannedLoads(): Promise<WashLoad[]> {
  return db.loads.where('status').equals('planned').toArray();
}

// Plans the basket: dirty items that are not in a planned load yet. Existing
// planned loads, including the user's splits, are left as they are.
export async function planBasket(): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    const inLoad = new Set((await plannedLoads()).flatMap((l) => l.itemIds));
    const basket = (await db.items.toArray()).filter((i) => i.isDirty && !inLoad.has(i.id));
    const now = Date.now();
    await db.loads.bulkAdd(planLoads(basket).map((g) => newLoad(g, now)));
  });
}

// Dissolves all planned loads and plans every dirty item again, so items added
// to the basket later end up in the same load as their color. Splits are lost.
export async function replanAll(): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    await db.loads.bulkDelete((await plannedLoads()).map((l) => l.id));
    const dirty = (await db.items.toArray()).filter((i) => i.isDirty);
    const now = Date.now();
    await db.loads.bulkAdd(planLoads(dirty).map((g) => newLoad(g, now)));
  });
}

// Owner's addition to §6.3: moves items into a load of their own.
export async function splitOff(loadId: string, itemIds: string[]): Promise<void> {
  await db.transaction('rw', db.loads, async () => {
    const load = await db.loads.get(loadId);
    if (!load || load.status !== 'planned') return;
    const result = splitLoad(load, itemIds);
    if (!result) return;
    await db.loads.update(loadId, { itemIds: result.remaining });
    await db.loads.add(newLoad(result.split, Date.now()));
  });
}

// Sends one item from a planned load back to the basket. The load is
// recomputed on the next render; an emptied load is removed.
export async function returnToBasket(loadId: string, itemId: string): Promise<void> {
  await db.transaction('rw', db.loads, async () => {
    const load = await db.loads.get(loadId);
    if (!load || load.status !== 'planned') return;
    const remaining = load.itemIds.filter((id) => id !== itemId);
    if (remaining.length) await db.loads.update(loadId, { itemIds: remaining });
    else await db.loads.delete(loadId);
  });
}

// Marks a load as washed: its items become clean with a reset wear count and
// wash date, and the temperature and program actually used are recorded.
export async function completeLoad(loadId: string, used: { tempC?: number; programId?: string }): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    const load = await db.loads.get(loadId);
    if (!load || load.status !== 'planned') return;
    const now = Date.now();
    const patch = markWashed(now);
    for (const item of await db.items.bulkGet(load.itemIds)) {
      if (item) await db.items.update(item.id, { ...patch, updatedAt: now });
    }
    await db.loads.update(loadId, { status: 'done', completedAt: now, tempC: used.tempC, programId: used.programId });
  });
}

// Removes items from every planned load. Must run inside a transaction that
// includes db.loads.
export async function detachFromPlannedLoads(itemIds: readonly string[]): Promise<void> {
  for (const load of await plannedLoads()) {
    const remaining = load.itemIds.filter((id) => !itemIds.includes(id));
    if (remaining.length === load.itemIds.length) continue;
    if (remaining.length) await db.loads.update(load.id, { itemIds: remaining });
    else await db.loads.delete(load.id);
  }
}

// "Alle kleding en wasbeurten verwijderen" (Instellingen): empties items and
// loads in one transaction. Programs and settings stay (DECISIONS.md).
export function clearAllClothesAndLoads(): Promise<void> {
  return clearClothesAndLoads({
    items: db.items,
    loads: db.loads,
    // Adapter for Dexie's overloaded transaction(); the tables are passed on
    // unchanged, so the choice of tables stays in clearClothesAndLoads.
    transaction: (mode, items, loads, scope) => db.transaction(mode, items as Table, loads as Table, scope),
  });
}
