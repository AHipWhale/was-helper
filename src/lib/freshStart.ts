// "Alle kleding en wasbeurten verwijderen": start over with an empty closet
// while keeping the app's configuration (DECISIONS.md).
//
// Only items and loads are cleared. Programs (the washing machine's list) and
// settings (API key, chosen model, flags) are configuration and stay.
//
// The database is passed in, so the choice of tables can be tested without a
// browser. src/loads.ts calls this with the real Dexie database.

export interface ClearableTable {
  clear(): PromiseLike<unknown>;
}

export interface FreshStartDb {
  items: ClearableTable;
  loads: ClearableTable;
  transaction(mode: 'rw', items: ClearableTable, loads: ClearableTable, scope: () => Promise<void>): PromiseLike<unknown>;
}

// Clears items and loads in one transaction, so the database never ends up
// with items but no loads, or loads pointing at items that are gone.
export async function clearClothesAndLoads(db: FreshStartDb): Promise<void> {
  await db.transaction('rw', db.items, db.loads, async () => {
    await db.items.clear();
    await db.loads.clear();
  });
}
