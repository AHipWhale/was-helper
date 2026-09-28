// Completed loads for the history screen. Pure: the caller passes in the
// current items and programs.
//
// A completed load records what was washed at the time (itemIds, programId,
// tempC). Items and programs can be deleted or renamed afterwards; the
// history must stay readable and must never break on that.

import type { TextileItem, WashLoad, WashProgram } from '../types.ts';

export type HistoryProgram =
  // The program still exists; its current name is shown.
  | { kind: 'program'; name: string }
  // The load was washed on a program that has since been deleted.
  | { kind: 'deletedProgram' }
  // No machine program was recorded: washed by hand.
  | { kind: 'hand' };

export interface HistoryEntry<I> {
  load: WashLoad;
  completedAt: number;
  // Items that still exist, in the order of the load.
  items: I[];
  // How many items of the load no longer exist.
  missingCount: number;
  program: HistoryProgram;
  tempC?: number;
}

// Completed loads, newest first. Planned loads are not history.
export function completedLoads<I extends Pick<TextileItem, 'id'>>(
  loads: readonly WashLoad[],
  items: readonly I[],
  programs: readonly Pick<WashProgram, 'id' | 'name'>[],
): HistoryEntry<I>[] {
  const itemById = new Map(items.map((i) => [i.id, i]));
  const programById = new Map(programs.map((p) => [p.id, p]));
  return loads
    .filter((l) => l.status === 'done')
    .map((load) => {
      const present = load.itemIds.flatMap((id) => itemById.get(id) ?? []);
      const program: HistoryProgram = !load.programId
        ? { kind: 'hand' }
        : programById.has(load.programId)
          ? { kind: 'program', name: programById.get(load.programId)!.name }
          : { kind: 'deletedProgram' };
      return {
        load,
        // A done load always gets completedAt; createdAt is only a fallback
        // for data from elsewhere (e.g. an edited backup file).
        completedAt: load.completedAt ?? load.createdAt,
        items: present,
        missingCount: load.itemIds.length - present.length,
        program,
        tempC: load.tempC,
      };
    })
    .sort((a, b) => b.completedAt - a.completedAt);
}
