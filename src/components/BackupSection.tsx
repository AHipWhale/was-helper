import { useState, type ChangeEvent } from 'react';
import { createBackup, importBackup, lastExportAt, recordExport, saveFile, type ImportMode } from '../backup';
import { clearAllClothesAndLoads } from '../loads';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { formatDate, nl } from '../i18n/nl';
import { parseBackup, type BackupError, type ParsedBackup } from '../lib/backup';
import { ConfirmDialog } from './ConfirmDialog';

type Message = { tone: 'ok' | 'error'; text: string; detail?: string };

function errorText(error: BackupError): string {
  switch (error.kind) {
    case 'empty':
      return nl.backup.errors.empty;
    case 'invalidJson':
      return nl.backup.errors.invalidJson;
    case 'wrongFormat':
      return nl.backup.errors.wrongFormat;
    case 'newerVersion':
      return nl.backup.errors.newerVersion(error.version);
    case 'invalidData':
      return nl.backup.errors.invalidData;
  }
}

export function BackupSection() {
  // undefined = loading, null = never exported
  const lastExport = useLiveQuery(() => lastExportAt().then((at) => at ?? null));
  const [exporting, setExporting] = useState(false);
  const [pending, setPending] = useState<ParsedBackup>();
  const [confirmMode, setConfirmMode] = useState<ImportMode>();
  const [confirmClear, setConfirmClear] = useState(false);
  const [message, setMessage] = useState<Message>();

  async function exportNow() {
    setExporting(true);
    setMessage(undefined);
    try {
      const now = new Date();
      const { text, fileName } = await createBackup(now);
      if (await saveFile(text, fileName)) {
        await recordExport(now.getTime());
        setMessage({ tone: 'ok', text: nl.backup.exported });
      }
    } catch (error) {
      console.error(error);
      setMessage({ tone: 'error', text: nl.backup.exportError });
    } finally {
      setExporting(false);
    }
  }

  // Reading and validating the file never touches the database.
  async function chooseFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (!file) return;
    setPending(undefined);
    setMessage(undefined);
    let text: string;
    try {
      text = await file.text();
    } catch {
      setMessage({ tone: 'error', text: `${nl.backup.errors.readFailed} ${nl.backup.nothingChanged}` });
      return;
    }
    const result = parseBackup(text);
    if (result.ok) {
      setPending(result.backup);
    } else {
      setMessage({
        tone: 'error',
        text: `${errorText(result.error)} ${nl.backup.nothingChanged}`,
        detail: result.error.kind === 'invalidData' ? result.error.detail : undefined,
      });
    }
  }

  async function runImport(mode: ImportMode) {
    if (!pending) return;
    setConfirmMode(undefined);
    try {
      await importBackup(pending, mode);
      setPending(undefined);
      setMessage({ tone: 'ok', text: nl.backup.imported(pending.items.length) });
    } catch (error) {
      console.error(error);
      setMessage({ tone: 'error', text: nl.backup.importFailed });
    }
  }

  // Items and loads only; programs and settings stay (DECISIONS.md).
  async function clearAll() {
    setConfirmClear(false);
    setPending(undefined);
    try {
      await clearAllClothesAndLoads();
      setMessage({ tone: 'ok', text: nl.backup.cleared });
    } catch (error) {
      console.error(error);
      setMessage({ tone: 'error', text: nl.backup.clearFailed });
    }
  }

  const buttonClass = 'flex min-h-12 items-center justify-center rounded-xl font-semibold';

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{nl.backup.title}</h2>
        <p className="text-sm text-slate-500">{nl.backup.body}</p>
      </div>

      {lastExport !== undefined && (
        <p className="text-sm text-slate-700">
          {lastExport === null ? nl.backup.neverExported : nl.backup.lastExport(formatDate(lastExport))}
        </p>
      )}

      <button
        type="button"
        onClick={() => void exportNow()}
        disabled={exporting}
        className={`${buttonClass} bg-sky-700 text-white active:bg-sky-800 disabled:bg-slate-300`}
      >
        {exporting ? nl.backup.exporting : nl.backup.export}
      </button>

      <label className={`${buttonClass} cursor-pointer border border-sky-700 bg-white text-sky-700 active:bg-sky-50`}>
        {nl.backup.import}
        <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => void chooseFile(e)} />
      </label>

      <div className="mt-4 flex flex-col gap-1">
        <button
          type="button"
          onClick={() => setConfirmClear(true)}
          className="min-h-12 rounded-xl border border-red-200 bg-white font-semibold text-red-700 active:bg-red-50"
        >
          {nl.backup.clearAll}
        </button>
        <p className="text-sm text-slate-500">{nl.backup.clearAllHint}</p>
      </div>

      {message && (
        <div
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-lg p-3 text-sm ${
            message.tone === 'error' ? 'border border-red-200 bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          <p>{message.text}</p>
          {message.detail && <p className="mt-1 text-xs opacity-75">{nl.backup.detail(message.detail)}</p>}
        </div>
      )}

      {pending && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-300 bg-white p-4">
          <p className="font-medium">
            {nl.backup.preview(
              formatDate(Date.parse(pending.exportedAt)),
              pending.items.length,
              pending.programs.length,
              pending.loads.length,
            )}
          </p>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setConfirmMode('merge')}
              className={`${buttonClass} bg-slate-100 text-slate-800 active:bg-slate-200`}
            >
              {nl.backup.merge}
            </button>
            <p className="text-sm text-slate-500">{nl.backup.mergeHint}</p>
          </div>
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setConfirmMode('replace')}
              className={`${buttonClass} border border-red-200 bg-white text-red-700 active:bg-red-50`}
            >
              {nl.backup.replace}
            </button>
            <p className="text-sm text-slate-500">{nl.backup.replaceHint}</p>
          </div>
          <button type="button" onClick={() => setPending(undefined)} className="min-h-11 font-medium text-slate-600">
            {nl.cancel}
          </button>
        </div>
      )}

      {confirmClear && (
        <ConfirmDialog
          title={nl.backup.clearAllConfirm}
          body={nl.backup.clearAllConfirmBody}
          confirmLabel={nl.backup.clearAllButton}
          onConfirm={() => void clearAll()}
          onCancel={() => setConfirmClear(false)}
        />
      )}

      {confirmMode && (
        <ConfirmDialog
          title={confirmMode === 'merge' ? nl.backup.mergeConfirm : nl.backup.replaceConfirm}
          body={confirmMode === 'merge' ? nl.backup.mergeConfirmBody : nl.backup.replaceConfirmBody}
          confirmLabel={confirmMode === 'merge' ? nl.backup.merge : nl.backup.replace}
          onConfirm={() => void runImport(confirmMode)}
          onCancel={() => setConfirmMode(undefined)}
        />
      )}
    </section>
  );
}
