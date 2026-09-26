import { db } from './db';
import type { TextileItem } from './types';

// Fields the user edits in the item form. Everything else is managed by the app.
export type ItemFields = Omit<
  TextileItem,
  'id' | 'isDirty' | 'wearCount' | 'lastWashedAt' | 'createdAt' | 'updatedAt'
>;

export async function createItem(fields: ItemFields): Promise<string> {
  const now = Date.now();
  const id = crypto.randomUUID();
  await db.items.add({ ...fields, id, isDirty: false, wearCount: 0, createdAt: now, updatedAt: now });
  return id;
}

// Keys present in `fields` with value undefined clear that field; keys that are
// absent keep their stored value.
export async function updateItem(id: string, fields: ItemFields): Promise<void> {
  const existing = await db.items.get(id);
  if (!existing) throw new Error(`Item ${id} not found`);
  await db.items.put({ ...existing, ...fields, updatedAt: Date.now() });
}

export function deleteItem(id: string): Promise<void> {
  return db.items.delete(id);
}
