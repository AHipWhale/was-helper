// Data model, see SPEC.md §4.

import type { ProgramReferenceKey } from './lib/programReference.ts';

export const COLOR_GROUPS = ['white', 'light', 'dark', 'red'] as const;
export type ColorGroup = (typeof COLOR_GROUPS)[number];

// Ordered from rough to fragile, see SPEC.md §6.2.
export const FABRIC_CLASSES = ['cotton', 'synthetic', 'delicate', 'wool', 'handwash'] as const;
export type FabricClass = (typeof FABRIC_CLASSES)[number];

export const CATEGORIES = [
  'top',
  'bottom',
  'dress',
  'outerwear',
  'knitwear',
  'underwear',
  'socks',
  'sportswear',
  'towel',
  'bedding',
  'other',
] as const;
export type Category = (typeof CATEGORIES)[number];

export const MAX_TEMPS = [30, 40, 60, 95] as const;

export interface TextileItem {
  id: string;
  name: string;
  category: Category;
  brand?: string;

  // JPEG bytes, not a Blob: WebKit intermittently corrupts Blobs stored in
  // IndexedDB when their record is rewritten. See DECISIONS.md.
  photo?: ArrayBuffer;
  labelPhoto?: ArrayBuffer;

  colorGroup: ColorGroup;
  maxTempC: (typeof MAX_TEMPS)[number] | null; // null = no machine wash
  fabricClass: FabricClass;

  washSeparately: boolean;
  bleachAllowed: boolean;
  ironMaxDots: 0 | 1 | 2 | 3 | null; // 0 = do not iron
  tumbleDryAllowed: boolean | null; // stored, not used in the UI

  material?: string;
  notes?: string;

  isDirty: boolean;
  wearCount: number;
  lastWashedAt?: number;

  refreshIntervalDays?: number; // see SPEC.md §4.5

  // At this wear count the item goes into the basket by itself.
  // Absent: the category default (socks and underwear 1, others none).
  // 0: never automatically, also for socks and underwear.
  // See wearsBeforeWash() in src/lib/laundryState.ts.
  wearsBeforeWash?: number;

  // Copies of the same item share this value (src/lib/groups.ts). Every copy
  // is its own record; the closet shows them as one card.
  groupId?: string;

  createdAt: number;
  updatedAt: number;
}

export interface WashProgram {
  id: string;
  name: string;
  fabricClass: FabricClass;
  tempOptions: number[];
  maxSpinRpm?: number;
  // The owner's own observation, e.g. read from the machine display. Measured
  // values from the manual live in the reference data instead (SPEC.md §4.6).
  durationMin?: number;
  preferredColorGroups?: ColorGroup[]; // preference hint, not a filter
  note?: string;
  // Link to the manual's reference data (src/lib/programReference.ts). Set on
  // the start list, never derived from the name, so it survives a rename. Not
  // editable by the user.
  referenceKey?: ProgramReferenceKey;
}

export interface WashLoad {
  id: string;
  itemIds: string[];
  colorGroup: ColorGroup;
  // Items that may not go in the machine: washed by hand in the sink.
  handwash: boolean;
  status: 'planned' | 'done';
  createdAt: number;
  completedAt?: number;
  // While planned, temperature and program are computed live from the current
  // items and programs (src/lib/planner.ts). They are recorded when the load is
  // marked done. programId is absent for loads washed by hand.
  tempC?: number;
  programId?: string;
}

// Key-value store for app settings such as the Gemini API key.
export interface Setting {
  key: string;
  value: unknown;
}
