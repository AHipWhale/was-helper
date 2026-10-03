import { db } from './db';
import { copyItem, pickForBasket, pickForCloset, pickForWear } from './lib/groups';
import { markWashed, markWorn, moveToBasket, moveToCloset, type LaundryPatch } from './lib/laundryState';
import { detachFromPlannedLoads } from './loads';
import type { TextileItem } from './types';

// Writes for groups of identical items. Every copy is its own item, so these
// are ordinary laundry patches on the copies chosen by the pure pick functions
// in src/lib/groups.ts.

export function groupMembers(groupId: string): Promise<TextileItem[]> {
  return db.items.filter((i) => i.groupId === groupId).toArray();
}

// "Kopie maken": adds `count` copies of an item in one transaction. When the
// item has no group yet, it gets one and the copies join it, so the group is
// born with the first copy. Returns the group id.
export async function createCopies(sourceId: string, count: number): Promise<string> {
  return db.transaction('rw', db.items, async () => {
    const source = await db.items.get(sourceId);
    if (!source) throw new Error(`Item ${sourceId} not found`);
    const groupId = source.groupId ?? crypto.randomUUID();
    if (!source.groupId) await db.items.update(sourceId, { groupId });
    const now = Date.now();
    // One millisecond apart, so "newest first" keeps a stable order.
    const copies = Array.from({ length: count }, (_, i) =>
      copyItem(source, { id: crypto.randomUUID(), groupId, now: now + i }),
    );
    await db.items.bulkAdd(copies);
    return groupId;
  });
}

// "Uit de groep halen": e.g. one sock with a hole that needs its own handling.
// A group left with one member simply shows as a plain item.
export async function takeOutOfGroup(id: string): Promise<void> {
  await db.items.update(id, { groupId: undefined, updatedAt: Date.now() });
}

async function applyPatches(patches: { id: string; patch: LaundryPatch }[]): Promise<void> {
  const now = Date.now();
  for (const { id, patch } of patches) await db.items.update(id, { ...patch, updatedAt: now });
  const cleaned = patches.filter((p) => p.patch.isDirty === false).map((p) => p.id);
  if (cleaned.length) await detachFromPlannedLoads(cleaned);
}

// "Gedragen" on a group: one copy, chosen by pickForWear. Returns the copy and
// its patch, so the screen can tell when it went into the basket by itself.
export async function wearOneOfGroup(groupId: string): Promise<{ item: TextileItem; patch: LaundryPatch } | undefined> {
  return db.transaction('rw', db.items, db.loads, async () => {
    const item = pickForWear(await groupMembers(groupId));
    if (!item) return undefined;
    const patch = markWorn(item);
    await applyPatches([{ id: item.id, patch }]);
    return { item, patch };
  });
}

export async function basketFromGroup(groupId: string, count: number): Promise<number> {
  return db.transaction('rw', db.items, db.loads, async () => {
    const picked = pickForBasket(await groupMembers(groupId), count);
    await applyPatches(picked.map((m) => ({ id: m.id, patch: moveToBasket() })));
    return picked.length;
  });
}

export async function closetFromGroup(groupId: string, count: number): Promise<number> {
  return db.transaction('rw', db.items, db.loads, async () => {
    const planned = await db.loads.where('status').equals('planned').toArray();
    const inLoad = new Set(planned.flatMap((l) => l.itemIds));
    const picked = pickForCloset(await groupMembers(groupId), count, inLoad);
    await applyPatches(picked.map((m) => ({ id: m.id, patch: moveToCloset() })));
    return picked.length;
  });
}

// "Gewassen" on a group card in the basket: the copies on that card, washed
// outside the planner.
export async function washItems(ids: readonly string[]): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    const now = Date.now();
    await applyPatches(ids.map((id) => ({ id, patch: markWashed(now) })));
  });
}
