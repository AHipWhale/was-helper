import { db } from './db';
import { backupFileName, cleanPlannedLoads, serializeBackup, type ParsedBackup } from './lib/backup';
import { allowedRefreshInterval } from './lib/refresh';

// Key in the settings table.
const LAST_EXPORT_KEY = 'backup:lastExportAt';

export async function createBackup(now: Date): Promise<{ text: string; fileName: string }> {
  const [items, programs, loads] = await db.transaction('r', db.items, db.programs, db.loads, () =>
    Promise.all([db.items.toArray(), db.programs.toArray(), db.loads.toArray()]),
  );
  return { text: serializeBackup({ items, programs, loads }, now), fileName: backupFileName(now) };
}

export async function recordExport(at: number): Promise<void> {
  await db.settings.put({ key: LAST_EXPORT_KEY, value: at });
}

export async function lastExportAt(): Promise<number | undefined> {
  const value = (await db.settings.get(LAST_EXPORT_KEY))?.value;
  return typeof value === 'number' ? value : undefined;
}

export type ImportMode = 'merge' | 'replace';

// Writes an already parsed and validated backup in one transaction. If any
// write fails, Dexie aborts the transaction and the database stays exactly as
// it was: never half imported.
// - merge: records from the backup replace records with the same id; records
//   that only exist on this device are kept.
// - replace: items, programs and loads on this device are removed first.
// Settings (API key, flags) are not part of a backup and stay as they are.
export async function importBackup(backup: ParsedBackup, mode: ImportMode): Promise<void> {
  await db.transaction('rw', db.items, db.programs, db.loads, async () => {
    if (mode === 'replace') {
      await Promise.all([db.items.clear(), db.programs.clear(), db.loads.clear()]);
    }
    // Same safety net as the form: an older backup may carry a refresh rhythm
    // on a category that may no longer have one.
    await db.items.bulkPut(
      backup.items.map((item) => ({
        ...item,
        refreshIntervalDays: allowedRefreshInterval(item.category, item.refreshIntervalDays),
      })),
    );
    await db.programs.bulkPut(backup.programs);
    await db.loads.bulkPut(backup.loads);

    const { update, remove } = cleanPlannedLoads(await db.loads.toArray(), await db.items.toArray());
    await db.loads.bulkPut(update);
    await db.loads.bulkDelete(remove);
  });
}

// Offers the backup file to the user. On a phone the share sheet is the
// reliable way to save a file (e.g. to Bestanden) from an installed web app;
// on a computer a normal download is what people expect.
// Returns false when the user cancelled the share sheet.
export async function saveFile(text: string, fileName: string): Promise<boolean> {
  const file = new File([text], fileName, { type: 'application/json' });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return true;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return false;
      throw error;
    }
  }
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  // Give the browser time to start the download before releasing the file.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return true;
}
