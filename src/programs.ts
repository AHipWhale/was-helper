import { db } from './db';
import { LG_GC3M108N3_PROGRAMS, normalizeTemps, type ProgramFields } from './lib/programs';

// Keys in the settings table.
const SEEDED_KEY = 'programs:seeded';
const CHECKED_KEY = 'programs:checked';

// Fills the program list with the start list on first use. Runs once: a user
// who deletes every program does not get the start list back uninvited.
export async function seedProgramsOnce(): Promise<void> {
  await db.transaction('rw', db.programs, db.settings, async () => {
    if (await db.settings.get(SEEDED_KEY)) return;
    await db.programs.bulkAdd(startListWithIds());
    await db.settings.put({ key: SEEDED_KEY, value: true });
  });
}

// Replaces the whole program list with the start list. The list then has to be
// checked against the machine again, so the check notice returns.
export async function resetProgramsToStartList(): Promise<void> {
  await db.transaction('rw', db.programs, db.settings, async () => {
    await db.programs.clear();
    await db.programs.bulkAdd(startListWithIds());
    await db.settings.delete(CHECKED_KEY);
  });
}

function startListWithIds() {
  return LG_GC3M108N3_PROGRAMS.map((p) => ({ ...p, id: crypto.randomUUID() }));
}

// Whether the user has confirmed the list against the machine (SPEC.md §4.3).
export async function isProgramListChecked(): Promise<boolean> {
  return (await db.settings.get(CHECKED_KEY))?.value === true;
}

export async function markProgramListChecked(): Promise<void> {
  await db.settings.put({ key: CHECKED_KEY, value: true });
}

export async function createProgram(fields: ProgramFields): Promise<string> {
  const id = crypto.randomUUID();
  await db.programs.add({ ...fields, tempOptions: normalizeTemps(fields.tempOptions), id });
  return id;
}

// Keys present in `fields` with value undefined clear that field. The
// referenceKey is not part of the form and is always kept, so the link to the
// manual's reference data survives a rename.
export async function updateProgram(id: string, fields: ProgramFields): Promise<void> {
  await db.transaction('rw', db.programs, async () => {
    const existing = await db.programs.get(id);
    await db.programs.put({
      ...fields,
      tempOptions: normalizeTemps(fields.tempOptions),
      referenceKey: existing?.referenceKey,
      id,
    });
  });
}

export function deleteProgram(id: string): Promise<void> {
  return db.programs.delete(id);
}
