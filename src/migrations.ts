import { db } from './db';
import { itemsWithDisallowedRefresh } from './lib/refresh';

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

// Key in the settings table: names of items whose refresh rhythm the
// migration below cleared, shown once in the closet until dismissed.
export const REFRESH_CLEARED_NOTICE = 'notice:refreshCleared';

// A refresh rhythm is only allowed for towels and bedding (REFRESH_CATEGORIES).
// Rhythms set earlier on other categories would stay in the refresh overview
// without being editable anywhere, so they are cleared. Runs at startup,
// before anything renders, and does nothing once no such rhythm is left.
// Returns how many items it changed.
export async function clearDisallowedRefreshIntervals(): Promise<number> {
  return db.transaction('rw', db.items, db.settings, async () => {
    const affected = itemsWithDisallowedRefresh(await db.items.toArray());
    if (affected.length === 0) return 0;
    for (const item of affected) await db.items.update(item.id, { refreshIntervalDays: undefined });
    const earlier = (await db.settings.get(REFRESH_CLEARED_NOTICE))?.value;
    const names = [...(Array.isArray(earlier) ? earlier : []), ...affected.map((i) => i.name)];
    await db.settings.put({ key: REFRESH_CLEARED_NOTICE, value: names });
    return affected.length;
  });
}
