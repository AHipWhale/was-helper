import { db } from './db';

// Photos used to be stored as Blobs. WebKit intermittently corrupts a Blob in
// IndexedDB when its record is rewritten, so photos are now stored as bytes.
// Converts any remaining Blob photos. Runs at startup, before anything renders
// or writes, and does nothing once every photo is converted.
export async function migratePhotoBlobsToBytes(): Promise<void> {
  const items = await db.items.toArray();
  for (const item of items) {
    const changes: Record<string, ArrayBuffer | undefined> = {};
    for (const field of ['photo', 'labelPhoto'] as const) {
      const value: unknown = item[field];
      if (!(value instanceof Blob)) continue;
      // A photo that can no longer be read is dropped: keeping the broken Blob
      // would make every later write of this item fail.
      changes[field] = await value.arrayBuffer().catch((error: unknown) => {
        console.warn(`Photo of "${item.name}" could not be read and was removed`, error);
        return undefined;
      });
    }
    if (Object.keys(changes).length > 0) await db.items.update(item.id, changes);
  }
}
