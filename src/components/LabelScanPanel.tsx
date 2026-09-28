import { useState, type ChangeEvent } from 'react';
import { getApiKey, getModel } from '../apiKey';
import { GeminiError, scanLabel } from '../gemini';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { nl, scanFailureText } from '../i18n/nl';
import { LABEL_PHOTO, scaleImage } from '../lib/image';
import type { ScanSuggestion } from '../lib/labelScan';

interface Props {
  scanned: boolean;
  // The item's own photo (the stored thumbnail). Optional: when present it
  // goes along in the same request for category, color group and name.
  itemPhoto?: ArrayBuffer;
  // `model` is the model that read this label; shown with the proposal only.
  onResult: (suggestion: ScanSuggestion, labelPhoto: ArrayBuffer, model: string) => void;
}

// "Label scannen" in the item form (SPEC.md §8.4). Renders nothing without an
// API key: manual entry is the main path and no screen but Instellingen asks
// for a key.
export function LabelScanPanel({ scanned, itemPhoto, onResult }: Props) {
  const hasKey = useLiveQuery(() => getApiKey().then((key) => key !== undefined));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();

  if (!hasKey) return null;

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow the same photo again
    if (!file) return;
    setBusy(true);
    setError(undefined);
    const model = await getModel();
    try {
      // 1024 px for the AI and for an optional stored label photo (SPEC.md §7.1).
      let jpeg: ArrayBuffer;
      try {
        jpeg = await (await scaleImage(file, LABEL_PHOTO)).arrayBuffer();
      } catch {
        setError(nl.scan.photoError);
        return;
      }
      const key = await getApiKey();
      if (!key) return;
      onResult(await scanLabel(key, model, jpeg, itemPhoto), jpeg, model);
    } catch (e) {
      const failure = e instanceof GeminiError ? e.failure : 'unexpected';
      // Only the failure kind is logged; never the key or the request.
      console.warn('Label scan failed:', failure);
      setError(scanFailureText(failure, model));
    } finally {
      setBusy(false);
    }
  }

  const buttonClass =
    'flex min-h-11 flex-1 cursor-pointer items-center justify-center rounded-lg border border-sky-700 bg-white px-3 text-sm font-semibold text-sky-700 active:bg-sky-50';

  return (
    <div className="flex flex-col gap-2 rounded-xl border border-sky-200 bg-sky-50 p-4">
      <span className="text-sm font-semibold text-sky-900">{nl.scan.title}</span>
      {!scanned && <p className="text-sm text-sky-900">{nl.scan.hint}</p>}
      <p className="text-sm text-sky-900">{itemPhoto ? nl.scan.withItemPhoto : nl.scan.withoutItemPhoto}</p>
      {busy ? (
        <p role="status" className="min-h-11 content-center text-sm font-medium text-sky-900">
          {nl.scan.scanning}
        </p>
      ) : (
        <div className="flex gap-2">
          <label className={buttonClass}>
            {scanned ? nl.scan.again : nl.scan.takePhoto}
            <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={(e) => void handleFile(e)} />
          </label>
          <label className={buttonClass}>
            {nl.scan.choosePhoto}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => void handleFile(e)} />
          </label>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-800">
          {error}
        </p>
      )}
    </div>
  );
}
