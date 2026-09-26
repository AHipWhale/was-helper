import { Dexie, type EntityTable } from 'dexie';
import type { Setting, TextileItem, WashLoad, WashProgram } from './types';

export const db = new Dexie('wasbeheer-db') as Dexie & {
  items: EntityTable<TextileItem, 'id'>;
  programs: EntityTable<WashProgram, 'id'>;
  loads: EntityTable<WashLoad, 'id'>;
  settings: EntityTable<Setting, 'key'>;
};

// Only indexed fields are listed; all other fields are stored as-is.
// Booleans cannot be indexed in IndexedDB, so isDirty is filtered in memory.
db.version(1).stores({
  items: 'id, name, category, colorGroup, updatedAt',
  programs: 'id, name',
  loads: 'id, status, createdAt',
  settings: 'key',
});
