import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

// Subscribes once to a Dexie query and re-renders when the underlying data
// changes. Returns undefined while the first result is loading.
export function useLiveQuery<T>(query: () => T | Promise<T>): T | undefined {
  const [result, setResult] = useState<T>();
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: setResult,
      error: (error: unknown) => console.error(error),
    });
    return () => subscription.unsubscribe();
    // The query is fixed for the lifetime of the component.
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return result;
}
