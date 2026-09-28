// What is known about a program's duration and consumption, for display next
// to the program advice on the loads screen (SPEC.md §6.4).
//
// Only exact measurements from the manual (src/lib/programReference.ts) or
// the owner's own observation (WashProgram.durationMin) are returned. Nothing
// is derived, interpolated or approximated: a combination that is not
// measured is unknown, and unknown returns null.
//
// This is information for the user, never a sorting criterion: the planner
// does not look at duration or consumption (DECISIONS.md).

import type { WashProgram } from '../types.ts';
import { LG_GC3M108N3_REFERENCE, type ProgramReferenceRow } from './programReference.ts';

export interface Measurement {
  loadKg: number;
  durationMinutes: number;
  energyKWh: number;
  waterLiters: number;
}

export type ProgramFacts =
  // One measurement from the manual for exactly this program and setting.
  | { kind: 'measured'; measurement: Measurement }
  // Several measurements from the manual at different loads, for a program
  // without a separate temperature setting (Eco 40-60). Sorted by load.
  | { kind: 'byLoad'; measurements: Measurement[] }
  // The owner's own duration observation; not a measurement from the manual.
  | { kind: 'own'; durationMinutes: number };

export function programFacts(
  program: Pick<WashProgram, 'referenceKey' | 'durationMin'>,
  settingTempC: number,
  reference: readonly ProgramReferenceRow[] = LG_GC3M108N3_REFERENCE,
): ProgramFacts | null {
  return fromManual(program, settingTempC, reference) ?? ownObservation(program);
}

function fromManual(
  program: Pick<WashProgram, 'referenceKey'>,
  settingTempC: number,
  reference: readonly ProgramReferenceRow[],
): ProgramFacts | null {
  if (!program.referenceKey) return null;
  // Rows with an extra option measure something else: "Katoen 40 ℃ +
  // Intensief" is not the duration of Katoen at 40.
  const rows = reference.filter((r) => r.referenceKey === program.referenceKey && r.option === null);

  const exact = rows.filter((r) => r.settingTempC === settingTempC);
  if (exact.length === 1) return { kind: 'measured', measurement: measurement(exact[0]) };

  // A program measured only without a stated setting, at more than one load:
  // the measurements hold for the program as a whole, so they are shown as a
  // range by load. A single row without a setting (Mix, Snelwas 30) is one
  // measurement at an unknown setting and does not match any setting.
  const unset = rows.filter((r) => r.settingTempC === null);
  if (rows.length > 1 && unset.length === rows.length && new Set(unset.map((r) => r.loadKg)).size > 1) {
    return { kind: 'byLoad', measurements: unset.map(measurement).sort((a, b) => a.loadKg - b.loadKg) };
  }
  return null;
}

function ownObservation(program: Pick<WashProgram, 'durationMin'>): ProgramFacts | null {
  return program.durationMin && program.durationMin > 0 ? { kind: 'own', durationMinutes: program.durationMin } : null;
}

function measurement(row: ProgramReferenceRow): Measurement {
  return {
    loadKg: row.loadKg,
    durationMinutes: row.durationMinutes,
    energyKWh: row.energyKWh,
    waterLiters: row.waterLiters,
  };
}
