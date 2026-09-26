import { useEffect, useState } from 'react';

// Turns stored photo bytes into an object URL owned by the calling component.
// Every component creates its own Blob and URL and revokes only that URL, when
// the bytes change or the component unmounts, so no screen can revoke a URL
// that another screen still shows.
export function usePhotoUrl(bytes: ArrayBuffer | undefined): string | undefined {
  const [entry, setEntry] = useState<{ bytes: ArrayBuffer; url: string }>();
  useEffect(() => {
    if (!bytes) return;
    const url = URL.createObjectURL(new Blob([bytes], { type: 'image/jpeg' }));
    // oxlint-disable-next-line react/set-state-in-effect
    setEntry({ bytes, url });
    return () => URL.revokeObjectURL(url);
  }, [bytes]);
  // Ignore a URL that belongs to previous bytes.
  return entry && entry.bytes === bytes ? entry.url : undefined;
}
