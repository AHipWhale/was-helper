import { FABRIC_CLASSES, type WashProgram } from '../types.ts';

// Temperatures a program can offer in the form, in °C.
export const PROGRAM_TEMPS = [20, 30, 40, 60, 95] as const;

export type ProgramFields = Omit<WashProgram, 'id'>;

// Start list for the LG GC3M108N3, see SPEC.md §4.3. The user checks it
// against the machine and edits it. This machine has no handwash program on
// purpose: handwash loads must not get a machine program (SPEC.md §4.3).
export const LG_GC3M108N3_PROGRAMS: readonly ProgramFields[] = [
  { name: 'Katoen', fabricClass: 'cotton', tempOptions: [20, 30, 40, 60, 95], note: 'Het werkprogramma voor handdoeken en beddengoed', referenceKey: 'lg-gc3m108n3/cotton' },
  { name: 'Eco 40-60', fabricClass: 'cotton', tempOptions: [40, 60], note: 'Vast programma, lange duur, laagste verbruik', referenceKey: 'lg-gc3m108n3/eco-40-60' },
  { name: 'Gemengde stof (Mix)', fabricClass: 'synthetic', tempOptions: [20, 30, 40], referenceKey: 'lg-gc3m108n3/mix' },
  { name: 'Easy Care', fabricClass: 'synthetic', tempOptions: [20, 30, 40], note: 'Kreukarm' },
  // No reference link: the manual only knows Intensief as an option on top of
  // Katoen ("Katoen 40 ℃ + Intensief"). Open question in SPEC.md §11.
  { name: 'Intensief / Outdoor', fabricClass: 'synthetic', tempOptions: [20, 30, 40] },
  { name: 'Sport', fabricClass: 'synthetic', tempOptions: [20, 30, 40] },
  // The manual calls this "Snelwas 30"; which name is on the dial is open (SPEC.md §11).
  { name: 'Quick 30', fabricClass: 'synthetic', tempOptions: [20, 30], note: 'Kleine, licht vuile lading', referenceKey: 'lg-gc3m108n3/quick-30' },
  { name: 'Baby Care', fabricClass: 'cotton', tempOptions: [40, 60], note: 'Hygiënewas op hogere temperatuur' },
  { name: 'Fijne was / Zijde', fabricClass: 'delicate', tempOptions: [20, 30] },
  { name: 'Wol', fabricClass: 'wool', tempOptions: [20, 30] },
];

// From rough to gentle (cotton first), then by name.
export function sortPrograms<T extends Pick<WashProgram, 'name' | 'fabricClass'>>(programs: readonly T[]): T[] {
  return [...programs].sort(
    (a, b) =>
      FABRIC_CLASSES.indexOf(a.fabricClass) - FABRIC_CLASSES.indexOf(b.fabricClass) ||
      a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }),
  );
}

export type ProgramProblem = 'name' | 'tempOptions';

// What still has to be filled in before a program can be saved.
export function programProblems(fields: Pick<ProgramFields, 'name' | 'tempOptions'>): ProgramProblem[] {
  const problems: ProgramProblem[] = [];
  if (!fields.name.trim()) problems.push('name');
  if (fields.tempOptions.length === 0) problems.push('tempOptions');
  return problems;
}

// Ascending and without duplicates, so the list and the planner see a clean set.
export function normalizeTemps(temps: readonly number[]): number[] {
  return [...new Set(temps)].sort((a, b) => a - b);
}
