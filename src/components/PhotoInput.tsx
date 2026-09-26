import { useState, type ChangeEvent } from 'react';
import { nl } from '../i18n/nl';
import { THUMBNAIL, scaleImage } from '../lib/image';
import { Thumbnail } from './Thumbnail';

interface Props {
  photo: ArrayBuffer | undefined;
  onChange: (photo: ArrayBuffer | undefined) => void;
}

// Camera or library input. The chosen image is scaled to a thumbnail right away,
// so the original camera image never reaches the database (SPEC.md §7.1).
export function PhotoInput({ photo, onChange }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow choosing the same file again
    if (!file) return;
    setBusy(true);
    setError(false);
    try {
      const scaled = await scaleImage(file, THUMBNAIL);
      onChange(await scaled.arrayBuffer());
    } catch (e) {
      console.error(e);
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  const buttonClass =
    'flex min-h-11 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-sm font-medium text-slate-700 active:bg-slate-100';

  return (
    <div className="flex items-start gap-4">
      <div className="relative">
        <Thumbnail photo={photo} className="size-28" />
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-white/80 text-xs text-slate-600">
            {nl.form.photoProcessing}
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2">
        <label className={buttonClass}>
          {nl.form.takePhoto}
          <input type="file" accept="image/*" capture="environment" className="sr-only" onChange={handleFile} />
        </label>
        <label className={buttonClass}>
          {nl.form.choosePhoto}
          <input type="file" accept="image/*" className="sr-only" onChange={handleFile} />
        </label>
        {photo && !busy && (
          <button type="button" onClick={() => onChange(undefined)} className="text-left text-sm text-red-700">
            {nl.form.removePhoto}
          </button>
        )}
        {error && <p className="text-sm text-red-700">{nl.form.photoError}</p>}
      </div>
    </div>
  );
}
