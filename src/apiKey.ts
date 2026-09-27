import { db } from './db';

// The Gemini API key lives in IndexedDB, entered by the user in Instellingen
// (CLAUDE.md, hard rule 2). It is never logged, never shown in an error and
// never part of a backup (settings are not exported).
const API_KEY = 'gemini:apiKey';

export async function getApiKey(): Promise<string | undefined> {
  const value = (await db.settings.get(API_KEY))?.value;
  return typeof value === 'string' && value ? value : undefined;
}

export async function setApiKey(key: string): Promise<void> {
  await db.settings.put({ key: API_KEY, value: key.trim() });
}

export async function removeApiKey(): Promise<void> {
  await db.settings.delete(API_KEY);
}
