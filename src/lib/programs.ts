import { FABRIC_CLASSES, type WashProgram } from '../types.ts';

// Temperatures a program can offer in the form, in °C.
export const PROGRAM_TEMPS = [20, 30, 40, 60, 95] as const;

export type ProgramFields = Omit<WashProgram, 'id'>;

// Start list for the LG GC3M108N3: the positions on the machine's program
// dial, as read off the machine by the owner, in dial order (SPEC.md §4.3).
// Earlier lists came from webshop specifications and did not match the dial;
// do not bring back those names (DECISIONS.md). The user checks the list
// against the machine and edits it.
//
// Deliberately not on the list:
// - "Spoelen + Centrifugeren" and drum cleaning: after-treatments, not wash
//   programs. The planner must never propose them.
// - Intensief: an option on top of Katoen, not a program of its own.
// - A handwash program: the machine has none, so handwash loads get no machine
//   program (SPEC.md §4.3).
export const LG_GC3M108N3_PROGRAMS: readonly ProgramFields[] = [
  { name: 'Katoen', fabricClass: 'cotton', tempOptions: [20, 30, 40, 60, 95], note: 'Handdoeken en beddengoed', referenceKey: 'lg-gc3m108n3/cotton' },
  { name: 'Eco 40-60', fabricClass: 'cotton', tempOptions: [40, 60], note: 'Vast programma, lange duur', referenceKey: 'lg-gc3m108n3/eco-40-60' },
  { name: 'Mix', fabricClass: 'synthetic', tempOptions: [20, 30, 40], referenceKey: 'lg-gc3m108n3/mix' },
  { name: 'Synthetisch', fabricClass: 'synthetic', tempOptions: [20, 30, 40] },
  { name: 'Extra verzorging', fabricClass: 'cotton', tempOptions: [40, 60], note: 'Babysymbool op de knop' },
  { name: 'Sportkleding', fabricClass: 'synthetic', tempOptions: [20, 30, 40] },
  { name: 'Delicaat', fabricClass: 'delicate', tempOptions: [20, 30] },
  { name: 'Wol', fabricClass: 'wool', tempOptions: [20, 30] },
  { name: 'Snelwas 30', fabricClass: 'synthetic', tempOptions: [20, 30], note: 'Kleine, licht vuile lading', referenceKey: 'lg-gc3m108n3/snelwas-30' },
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
