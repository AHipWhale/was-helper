import { db } from './db';
import type { LaundryPatch } from './lib/laundryState';
import { detachFromPlannedLoads } from './loads';
import type { TextileItem } from './types';

// Fields the user edits in the item form. Closet/basket state is changed
// through patchLaundry instead.
export type ItemFields = Omit<TextileItem, 'id' | 'isDirty' | 'wearCount' | 'createdAt' | 'updatedAt'>;

export async function createItem(fields: ItemFields): Promise<string> {
  const now = Date.now();
  const id = crypto.randomUUID();
  await db.items.add({ ...fields, id, isDirty: false, wearCount: 0, createdAt: now, updatedAt: now });
  return id;
}

// Keys present in `fields` with value undefined clear that field; keys that are
// absent keep their stored value. An edited item leaves its planned load and
// returns to the basket, because the load was planned on the old values.
export async function updateItem(id: string, fields: ItemFields): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    const existing = await db.items.get(id);
    if (!existing) throw new Error(`Item ${id} not found`);
    await db.items.put({ ...existing, ...fields, updatedAt: Date.now() });
    await detachFromPlannedLoads([id]);
  });
}

// An item that becomes clean leaves its planned load.
export async function patchLaundry(id: string, patch: LaundryPatch): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    await db.items.update(id, { ...patch, updatedAt: Date.now() });
    if (patch.isDirty === false) await detachFromPlannedLoads([id]);
  });
}

export async function deleteItem(id: string): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    await db.items.delete(id);
    await detachFromPlannedLoads([id]);
  });
}
