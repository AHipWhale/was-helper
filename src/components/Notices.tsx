import { useState } from 'react';
import { Link } from 'react-router';
import { lastExportAt } from '../backup';
import { REFRESH_CLEARED_NOTICE } from '../migrations';
import { db } from '../db';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { useNow } from '../hooks/useNow';
import { joinNames, nl } from '../i18n/nl';
import { isBackupOverdue } from '../lib/backup';
import { isInstalled, isIos, readLocalFlag, writeLocalFlag } from '../storage';

const INSTALL_DISMISSED = 'installNoticeDismissed';

// SPEC.md §7.3 points 3 and 4: shown once in the browser, dismissible, and
// says that data entered here does not move to the installed app.
export function InstallNotice() {
  const [visible, setVisible] = useState(() => !isInstalled() && !readLocalFlag(INSTALL_DISMISSED));
  if (!visible) return null;

  function dismiss() {
    writeLocalFlag(INSTALL_DISMISSED, true);
    setVisible(false);
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
      <p className="text-base font-semibold">{nl.install.title}</p>
      <p>{isIos() ? nl.install.iosSteps : nl.install.otherSteps}</p>
      <p>{nl.install.why}</p>
      <p className="font-medium">{nl.install.noMigration}</p>
      <button
        type="button"
        onClick={dismiss}
        className="min-h-11 self-start rounded-lg bg-white px-4 font-semibold text-sky-800 active:bg-sky-100"
      >
        {nl.install.dismiss}
      </button>
    </div>
  );
}

// SPEC.md §7.3 point 5: the export is the backup, so remind when it is old.
export function BackupReminder() {
  const now = useNow();
  const state = useLiveQuery(async () => {
    const [last, items] = await Promise.all([lastExportAt(), db.items.toArray()]);
    const oldestCreated = items.length ? Math.min(...items.map((i) => i.createdAt)) : undefined;
    return { last, oldestCreated };
  });
  if (!state || !isBackupOverdue(state.last, state.oldestCreated, now)) return null;

  const days = state.last === undefined ? undefined : Math.floor((now - state.last) / 86_400_000);
  return (
    <div className="flex items-center gap-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">
      <p className="flex-1">{days === undefined ? nl.backup.reminderNever : nl.backup.reminderOld(days)}</p>
      <Link
        to="/settings"
        className="flex min-h-11 shrink-0 items-center rounded-lg bg-amber-600 px-3 font-semibold text-white active:bg-amber-700"
      >
        {nl.backup.reminderAction}
      </Link>
    </div>
  );
}

// Shown once after the migration that cleared refresh rhythms outside towels
// and bedding, so the owner sees what changed. Gone after dismissing.
export function RefreshClearedNotice() {
  const names = useLiveQuery(async () => {
    const value = (await db.settings.get(REFRESH_CLEARED_NOTICE))?.value;
    return Array.isArray(value) ? (value as string[]) : [];
  });
  if (!names || names.length === 0) return null;
  return (
    <div role="status" className="flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-4 text-sm text-sky-900">
      <p>{nl.refresh.clearedNotice(names.length, joinNames(names))}</p>
      <button
        type="button"
        onClick={() => void db.settings.delete(REFRESH_CLEARED_NOTICE)}
        className="min-h-11 self-start rounded-lg bg-white px-4 font-semibold text-sky-800 active:bg-sky-100"
      >
        {nl.refresh.clearedNoticeDismiss}
      </button>
    </div>
  );
}
