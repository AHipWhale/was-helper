import { db } from './db';
import { DEFAULT_MODEL, normalizeModelName } from './lib/geminiModels';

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

// The chosen Gemini model, next to the key and under the same prefix. Without
// a stored choice the default model is used.
const MODEL = 'gemini:model';

export async function getModel(): Promise<string> {
  const value = (await db.settings.get(MODEL))?.value;
  // Checked again on reading: the name goes into the request URL.
  return (typeof value === 'string' && normalizeModelName(value)) || DEFAULT_MODEL;
}

// Expects a name already checked with normalizeModelName.
export async function setModel(model: string): Promise<void> {
  await db.settings.put({ key: MODEL, value: model });
}
