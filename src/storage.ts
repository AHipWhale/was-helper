// Storage durability, see SPEC.md §7.3 and §10.2.

export interface StorageStatus {
  // undefined when the browser does not support the Storage API.
  persisted?: boolean;
  // Bytes, for the whole origin (every GitHub Pages project of this user),
  // not for this app alone.
  usage?: number;
  quota?: number;
}

// Asks the browser to keep this origin's storage. persist() is called first
// and synchronously, so it still runs inside the user gesture that triggered
// it; the outcome is then read back with persisted(). Resolves to undefined
// when the browser has no Storage API.
export function requestPersistence(): Promise<boolean | undefined> {
  const storage = navigator.storage;
  if (!storage?.persist) return Promise.resolve(undefined);
  return storage.persist().then(() => storage.persisted());
}

export async function readStorageStatus(): Promise<StorageStatus> {
  const storage = navigator.storage;
  if (!storage) return {};
  const [persisted, estimate] = await Promise.all([
    storage.persisted ? storage.persisted() : undefined,
    storage.estimate ? storage.estimate() : undefined,
  ]);
  return { persisted, usage: estimate?.usage, quota: estimate?.quota };
}

// Running from the home screen (or as an installed app) rather than in a
// browser tab.
export function isInstalled(): boolean {
  const iosStandalone = (navigator as Navigator & { standalone?: boolean }).standalone === true;
  return iosStandalone || window.matchMedia('(display-mode: standalone)').matches;
}

export function isIos(): boolean {
  // iPadOS reports itself as a Mac, but has touch.
  return /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
}

// Per-device conveniences in localStorage, always under the "wasbeheer:"
// prefix because the origin is shared with other projects (SPEC.md §10.2).
// Storage can be unavailable (private browsing); the app then simply behaves
// as if nothing was stored.
const PREFIX = 'wasbeheer:';

export function readLocalFlag(key: string): boolean {
  try {
    return localStorage.getItem(PREFIX + key) === 'true';
  } catch {
    return false;
  }
}

export function writeLocalFlag(key: string, value: boolean): void {
  try {
    localStorage.setItem(PREFIX + key, String(value));
  } catch {
    // Not stored; the notice will show again next time.
  }
}
