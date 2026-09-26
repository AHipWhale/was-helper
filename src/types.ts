// Data model, see SPEC.md §4.

export type ColorGroup = 'white' | 'light' | 'dark' | 'red';

// Ordered by fragility, see SPEC.md §6.2.
export type FabricClass = 'cotton' | 'synthetic' | 'delicate' | 'wool' | 'handwash';

export type Category =
  | 'top'
  | 'bottom'
  | 'dress'
  | 'outerwear'
  | 'knitwear'
  | 'underwear'
  | 'socks'
  | 'sportswear'
  | 'towel'
  | 'bedding'
  | 'other';

export interface TextileItem {
  id: string;
  name: string;
  category: Category;
  brand?: string;

  photo?: Blob;
  labelPhoto?: Blob;

  colorGroup: ColorGroup;
  maxTempC: 30 | 40 | 60 | 95 | null; // null = no machine wash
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

  createdAt: number;
  updatedAt: number;
}

export interface WashProgram {
  id: string;
  name: string;
  fabricClass: FabricClass;
  tempOptions: number[];
  maxSpinRpm?: number;
  durationMin?: number;
  preferredColorGroups?: ColorGroup[]; // preference hint, not a filter
  note?: string;
}

export interface WashLoad {
  id: string;
  itemIds: string[];
  colorGroup: ColorGroup;
  tempC: number;
  programId: string;
  status: 'planned' | 'done';
  createdAt: number;
  completedAt?: number;
}

// Key-value store for app settings such as the Gemini API key.
export interface Setting {
  key: string;
  value: unknown;
}
