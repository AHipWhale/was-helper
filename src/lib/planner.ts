// The wash planner, see SPEC.md §6. Pure, deterministic functions; no AI.
//
// Ground rule: the temperature on a label is a maximum, never a minimum.
// Washing lower is always safe, higher never. So the lowest maximum and the
// most fragile fabric class in a load win.

import {
  COLOR_GROUPS,
  FABRIC_CLASSES,
  MAX_TEMPS,
  type ColorGroup,
  type FabricClass,
  type TextileItem,
  type WashLoad,
  type WashProgram,
} from '../types.ts';

export type PlannerItem = Pick<
  TextileItem,
  'id' | 'name' | 'category' | 'colorGroup' | 'maxTempC' | 'fabricClass' | 'washSeparately'
>;

export type PlannerProgram = Pick<WashProgram, 'id' | 'name' | 'fabricClass' | 'tempOptions' | 'preferredColorGroups'>;

// A load as the planner proposes it, before it gets an id.
export interface LoadGroup {
  itemIds: string[];
  colorGroup: ColorGroup;
  handwash: boolean;
}

// Loads with fewer items than this get a neutral "maybe not worth it" notice.
// A rough measure on purpose: the app keeps no weights.
export const SMALL_LOAD_THRESHOLD = 4;

// cotton (4) > synthetic (3) > delicate (2) > wool (1) > handwash (0)
export function fabricRank(fabricClass: FabricClass): number {
  return FABRIC_CLASSES.length - 1 - FABRIC_CLASSES.indexOf(fabricClass);
}

// An item may go in the machine unless its label says otherwise: no machine
// wash (maxTempC null) or handwash. A handwash label excludes the machine, even
// on its gentlest program (DECISIONS.md).
export function isMachineWashable(item: Pick<TextileItem, 'maxTempC' | 'fabricClass'>): boolean {
  return item.maxTempC !== null && item.fabricClass !== 'handwash';
}

// §6.1: groups dirty items into loads.
// 1. washSeparately items each get a load of their own.
// 2. The rest is split by color group; color groups are never mixed.
// 3. Within a color group, items that may not go in the machine form a
//    separate handwash load.
// 4. Fragility gaps are not split automatically; see analyzeLoad warnings.
export function planLoads(items: readonly PlannerItem[]): LoadGroup[] {
  const byName = [...items].sort((a, b) => a.name.localeCompare(b.name, 'nl', { sensitivity: 'base' }));
  const loads: LoadGroup[] = [];
  for (const colorGroup of COLOR_GROUPS) {
    const inColor = byName.filter((i) => i.colorGroup === colorGroup);
    const together = inColor.filter((i) => !i.washSeparately);
    const machine = together.filter(isMachineWashable);
    const hand = together.filter((i) => !isMachineWashable(i));
    if (machine.length) loads.push({ itemIds: machine.map((i) => i.id), colorGroup, handwash: false });
    for (const item of inColor.filter((i) => i.washSeparately)) {
      loads.push({ itemIds: [item.id], colorGroup, handwash: !isMachineWashable(item) });
    }
    if (hand.length) loads.push({ itemIds: hand.map((i) => i.id), colorGroup, handwash: true });
  }
  return loads;
}

export interface ProgramChoice {
  program: PlannerProgram;
  tempC: number; // setting to choose on the machine
}

export type Advice =
  | { kind: 'machine'; choice: ProgramChoice; alternatives: ProgramChoice[] }
  // reason 'label': the items may not go in the machine.
  // reason 'noProgram': the machine has no program that is safe for this load.
  | { kind: 'handwash'; reason: 'label' | 'noProgram'; maxTempC: number | null };

export type LoadWarning =
  // §6.3: the most fragile item(s) drag the whole load down.
  | { kind: 'fabric'; itemIds: string[]; loadClass: FabricClass; restClass: FabricClass }
  | { kind: 'temperature'; itemIds: string[]; loadTempC: number; restTempC: number }
  // Few items; neutral, never blocking.
  | { kind: 'small'; itemCount: number };

export interface LoadAnalysis {
  tempC: number | null;
  fabricClass: FabricClass;
  advice: Advice;
  warnings: LoadWarning[];
}

// §6.2–§6.4 for one load. `items` are the load's current items; an empty list
// is not a load and must not be passed.
export function analyzeLoad(
  load: Pick<LoadGroup, 'colorGroup' | 'handwash'>,
  items: readonly PlannerItem[],
  programs: readonly PlannerProgram[],
): LoadAnalysis {
  if (items.length === 0) throw new Error('analyzeLoad needs at least one item');

  const temps = items.map((i) => i.maxTempC).filter((t): t is NonNullable<typeof t> => t !== null);
  const tempC = temps.length ? Math.min(...temps) : null;
  const fabricClass = items.reduce<FabricClass>(
    (worst, i) => (fabricRank(i.fabricClass) < fabricRank(worst) ? i.fabricClass : worst),
    items[0].fabricClass,
  );

  if (load.handwash || tempC === null) {
    return { tempC, fabricClass, advice: { kind: 'handwash', reason: 'label', maxTempC: tempC }, warnings: [] };
  }

  const choices = rankPrograms(programs, { fabricClass, tempC, colorGroup: load.colorGroup });
  const advice: Advice = choices.length
    ? { kind: 'machine', choice: choices[0], alternatives: choices.slice(1) }
    : { kind: 'handwash', reason: 'noProgram', maxTempC: tempC };

  return { tempC, fabricClass, advice, warnings: loadWarnings(items) };
}

// §6.4: programs that are safe for a load, best first.
// Candidates: rank(program) <= rank(load) and min(tempOptions) <= load temp.
// A gentler program is always safe, a rougher one never.
// Order: highest rank (the least overly gentle program, as delicate programs
// clean less well); then a program whose preferredColorGroups contains the
// load's color, before general programs, before programs meant for other
// colors; then the highest temperature setting; then the program with the
// most temperature options (the most general one); then by name.
export function rankPrograms(
  programs: readonly PlannerProgram[],
  load: { fabricClass: FabricClass; tempC: number; colorGroup: ColorGroup },
): ProgramChoice[] {
  const loadRank = fabricRank(load.fabricClass);
  const hintScore = (p: PlannerProgram) =>
    !p.preferredColorGroups?.length ? 1 : p.preferredColorGroups.includes(load.colorGroup) ? 2 : 0;
  return programs
    .filter((p) => p.tempOptions.length > 0)
    .filter((p) => fabricRank(p.fabricClass) <= loadRank && Math.min(...p.tempOptions) <= load.tempC)
    .map((program) => ({ program, tempC: Math.max(...program.tempOptions.filter((t) => t <= load.tempC)) }))
    .sort(
      (a, b) =>
        fabricRank(b.program.fabricClass) - fabricRank(a.program.fabricClass) ||
        hintScore(b.program) - hintScore(a.program) ||
        b.tempC - a.tempC ||
        b.program.tempOptions.length - a.program.tempOptions.length ||
        a.program.name.localeCompare(b.program.name, 'nl', { sensitivity: 'base' }),
    );
}

// §6.3 plus the owner's addition for small loads (DECISIONS.md).
function loadWarnings(items: readonly PlannerItem[]): LoadWarning[] {
  const warnings: LoadWarning[] = [];

  // Fabric: the most fragile class is more than one step gentler than the rest.
  const minRank = Math.min(...items.map((i) => fabricRank(i.fabricClass)));
  const fragile = items.filter((i) => fabricRank(i.fabricClass) === minRank);
  const sturdier = items.filter((i) => fabricRank(i.fabricClass) > minRank);
  if (dragsDown(fragile, sturdier)) {
    const restRank = Math.min(...sturdier.map((i) => fabricRank(i.fabricClass)));
    if (restRank - minRank > 1) {
      warnings.push({
        kind: 'fabric',
        itemIds: fragile.map((i) => i.id),
        loadClass: fragile[0].fabricClass,
        restClass: sturdier.find((i) => fabricRank(i.fabricClass) === restRank)!.fabricClass,
      });
    }
  }

  // Temperature: same logic, one step being one position in 30/40/60/95.
  const step = (t: number) => MAX_TEMPS.indexOf(t as (typeof MAX_TEMPS)[number]);
  const temps = items.map((i) => i.maxTempC as number);
  const loadTemp = Math.min(...temps);
  const coldest = items.filter((i) => i.maxTempC === loadTemp);
  const warmer = items.filter((i) => (i.maxTempC as number) > loadTemp);
  if (dragsDown(coldest, warmer)) {
    const restTemp = Math.min(...warmer.map((i) => i.maxTempC as number));
    if (step(restTemp) - step(loadTemp) > 1) {
      warnings.push({ kind: 'temperature', itemIds: coldest.map((i) => i.id), loadTempC: loadTemp, restTempC: restTemp });
    }
  }

  // Small load: not for a washSeparately item that has to be alone anyway,
  // and not with bedding, as one duvet cover already fills the drum.
  const forcedAlone = items.length === 1 && items[0].washSeparately;
  const hasBedding = items.some((i) => i.category === 'bedding');
  if (items.length < SMALL_LOAD_THRESHOLD && !forcedAlone && !hasBedding) {
    warnings.push({ kind: 'small', itemCount: items.length });
  }

  return warnings;
}

// "One item drags the load down" only makes sense when the dragging items are
// not the majority of the load.
function dragsDown(culprits: readonly PlannerItem[], rest: readonly PlannerItem[]): boolean {
  return rest.length > 0 && culprits.length <= rest.length;
}

// Owner's addition to §6.3: moves the given items out of a planned load into a
// new load of their own. Never done automatically; the user presses the button.
export function splitLoad(
  load: Pick<WashLoad, 'itemIds' | 'colorGroup' | 'handwash'>,
  itemIds: readonly string[],
): { remaining: string[]; split: LoadGroup } | null {
  const moving = load.itemIds.filter((id) => itemIds.includes(id));
  const remaining = load.itemIds.filter((id) => !itemIds.includes(id));
  if (moving.length === 0 || remaining.length === 0) return null;
  return { remaining, split: { itemIds: moving, colorGroup: load.colorGroup, handwash: load.handwash } };
}
