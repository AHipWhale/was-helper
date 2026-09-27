// The Gemini models the label scanner can use (SPEC.md §8.1). This is the one
// place where model names live in the code.
//
// The user picks one of the known models in Instellingen, or types any other
// model name there, so the app keeps working when Google retires a model or
// releases a new one. Owner: to change the known options or their limits,
// edit this list; their Dutch descriptions are in src/i18n/nl.ts.

export interface KnownModel {
  id: string;
  // Free-tier rate limits as published by Google when they were written down
  // (see LIMITS_AS_OF). They apply per project and per tier and change over
  // time; the UI presents them with that date, never as a fixed fact.
  freeTier: { requestsPerMinute: number; requestsPerDay: number };
}

export const LIMITS_AS_OF = 'september 2026';

export const KNOWN_MODELS: readonly KnownModel[] = [
  { id: 'gemini-3.5-flash-lite', freeTier: { requestsPerMinute: 15, requestsPerDay: 500 } },
  { id: 'gemini-3.8-flash', freeTier: { requestsPerMinute: 5, requestsPerDay: 20 } },
];

// Lighter model as default: every scan is a proposal the user checks, so a
// lighter model costs some corrections, not wrong data, while its daily limit
// decides between one evening and several evenings of entering a wardrobe.
export const DEFAULT_MODEL = 'gemini-3.5-flash-lite';

export function knownModel(id: string): KnownModel | undefined {
  return KNOWN_MODELS.find((m) => m.id === id);
}

// Cleans up a model name typed or pasted by the user. The name ends up in the
// request URL, so only what a Gemini model id consists of is accepted:
// lowercase letters, digits, dots and dashes. A pasted "models/" prefix is
// removed. Returns null when the name cannot be a model id.
export function normalizeModelName(input: string): string | null {
  const name = input.trim().replace(/^models\//, '').toLowerCase();
  return /^[a-z0-9][a-z0-9.-]{0,79}$/.test(name) ? name : null;
}
