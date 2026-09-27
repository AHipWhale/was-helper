import { useEffect, useState } from 'react';
import { formatBytes, nl } from '../i18n/nl';
import { readStorageStatus, requestPersistence, type StorageStatus } from '../storage';

export function StorageSection() {
  const [status, setStatus] = useState<StorageStatus>();
  const [denied, setDenied] = useState(false);

  useEffect(() => {
    void readStorageStatus().then(setStatus);
  }, []);

  function request() {
    // Called straight from the tap, so the request runs inside the user gesture.
    void requestPersistence().then(async (granted) => {
      setDenied(granted === false);
      setStatus(await readStorageStatus());
    });
  }

  if (!status) return null;

  return (
    <section className="flex flex-col gap-2">
      <h2 className="text-lg font-semibold">{nl.storage.title}</h2>
      <p className="font-medium">
        {status.persisted === undefined
          ? nl.storage.unknown
          : status.persisted
            ? nl.storage.persistent
            : nl.storage.notPersistent}
      </p>
      {status.persisted === false && (
        <>
          <p className="text-sm text-slate-500">{nl.storage.notPersistentBody}</p>
          <button
            type="button"
            onClick={request}
            className="min-h-12 rounded-xl border border-sky-700 bg-white font-semibold text-sky-700 active:bg-sky-50"
          >
            {nl.storage.request}
          </button>
          {denied && <p className="text-sm text-amber-800">{nl.storage.requestDenied}</p>}
        </>
      )}
      {status.usage !== undefined && status.quota !== undefined && (
        <>
          <p className="text-sm text-slate-700">{nl.storage.usage(formatBytes(status.usage), formatBytes(status.quota))}</p>
          <p className="text-sm text-slate-500">{nl.storage.originNote(location.host)}</p>
        </>
      )}
    </section>
  );
}
