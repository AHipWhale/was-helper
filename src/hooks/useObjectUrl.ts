import { useEffect, useState } from 'react';

// Creates an object URL for a Blob and revokes it when the Blob changes or the
// component unmounts. An effect is needed because the URL is an external
// resource that must be released.
export function useObjectUrl(blob: Blob | undefined): string | undefined {
  const [entry, setEntry] = useState<{ blob: Blob; url: string }>();
  useEffect(() => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    // oxlint-disable-next-line react/set-state-in-effect
    setEntry({ blob, url });
    return () => URL.revokeObjectURL(url);
  }, [blob]);
  // Ignore a stale URL from a previous Blob.
  return entry && entry.blob === blob ? entry.url : undefined;
}
