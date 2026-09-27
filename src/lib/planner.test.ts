import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { WashProgram } from '../types.ts';
import {
  SMALL_LOAD_THRESHOLD,
  analyzeLoad,
  fabricRank,
  planLoads,
  rankPrograms,
  splitLoad,
  type LoadWarning,
  type PlannerItem,
} from './planner.ts';
import { LG_GC3M108N3_PROGRAMS } from './programs.ts';

const PROGRAMS: WashProgram[] = LG_GC3M108N3_PROGRAMS.map((p, i) => ({ ...p, id: `p${i}` }));

let seq = 0;
function item(overrides: Partial<PlannerItem> = {}): PlannerItem {
  seq++;
  return {
    id: `i${seq}`,
    name: `Item ${seq}`,
    category: 'top',
    colorGroup: 'light',
    maxTempC: 40,
    fabricClass: 'cotton',
    washSeparately: false,
    ...overrides,
  };
}

// A machine load of these items, analyzed against the LG start list.
function analyze(items: PlannerItem[], programs: WashProgram[] = PROGRAMS) {
  return analyzeLoad({ colorGroup: items[0].colorGroup, handwash: false }, items, programs);
}

function advice(items: PlannerItem[]) {
  const a = analyze(items).advice;
  return a.kind === 'machine' ? `${a.choice.program.name} op ${a.choice.tempC} °C` : `handwas (${a.reason})`;
}

const kinds = (warnings: LoadWarning[]) => warnings.map((w) => w.kind);

test('fabric rank follows the fragility order from SPEC §6.2', () => {
  assert.deepEqual(
    (['cotton', 'synthetic', 'delicate', 'wool', 'handwash'] as const).map(fabricRank),
    [4, 3, 2, 1, 0],
  );
});

// §6.1 grouping

test('color groups are never mixed', () => {
  const items = [
    item({ colorGroup: 'white' }),
    item({ colorGroup: 'dark' }),
    item({ colorGroup: 'white' }),
    item({ colorGroup: 'red' }),
  ];
  const loads = planLoads(items);
  assert.deepEqual(loads.map((l) => l.colorGroup), ['white', 'dark', 'red']);
  for (const load of loads) {
    for (const id of load.itemIds) assert.equal(items.find((i) => i.id === id)!.colorGroup, load.colorGroup);
  }
});

test('washSeparately items each get a load of their own', () => {
  const a = item({ washSeparately: true });
  const b = item({ washSeparately: true });
  const c = item();
  const d = item();
  const loads = planLoads([a, b, c, d]);
  assert.deepEqual(
    loads.map((l) => l.itemIds),
    [[c.id, d.id], [a.id], [b.id]],
  );
});

test('items without machine wash go to a handwash load per color group', () => {
  const machine = item();
  const noMachine = item({ maxTempC: null });
  const handwashLabel = item({ fabricClass: 'handwash', maxTempC: 30 });
  const darkNoMachine = item({ colorGroup: 'dark', maxTempC: null });
  const loads = planLoads([machine, noMachine, handwashLabel, darkNoMachine]);
  assert.deepEqual(loads, [
    { itemIds: [machine.id], colorGroup: 'light', handwash: false },
    { itemIds: [noMachine.id, handwashLabel.id], colorGroup: 'light', handwash: true },
    { itemIds: [darkNoMachine.id], colorGroup: 'dark', handwash: true },
  ]);
});

test('a washSeparately item that may not go in the machine is its own handwash load', () => {
  const loads = planLoads([item({ washSeparately: true, maxTempC: null })]);
  assert.deepEqual(loads.map((l) => l.handwash), [true]);
});

test('the phrase "wash dark colors separately" is not modelled as washSeparately: a light item joins the light load', () => {
  // SPEC §4.2: such an item has washSeparately false and simply joins its color.
  const chino = item({ name: 'Chino lichtblauw', colorGroup: 'light', washSeparately: false });
  const shirt = item({ colorGroup: 'light' });
  assert.deepEqual(planLoads([chino, shirt]).map((l) => l.itemIds.length), [2]);
});

test('no dirty items means no loads', () => {
  assert.deepEqual(planLoads([]), []);
});

// §6.2 temperature and class

test('the lowest maximum temperature wins, never a higher one', () => {
  const a = analyze([item({ maxTempC: 60 }), item({ maxTempC: 40 }), item({ maxTempC: 60 })]);
  assert.equal(a.tempC, 40);
});

test('the most fragile fabric class wins', () => {
  const a = analyze([item({ fabricClass: 'cotton' }), item({ fabricClass: 'synthetic' }), item({ fabricClass: 'cotton' })]);
  assert.equal(a.fabricClass, 'synthetic');
});

// §6.4 program choice, against the LG GC3M108N3 start list

test('cotton at 60 °C gets Katoen op 60 °C', () => {
  assert.equal(advice([item({ maxTempC: 60 }), item({ maxTempC: 60 })]), 'Katoen op 60 °C');
});

test('cotton at 95 °C gets Katoen op 95 °C', () => {
  assert.equal(advice([item({ maxTempC: 95, category: 'towel' })]), 'Katoen op 95 °C');
});

test('cotton at 30 °C gets Katoen op 30 °C; Eco 40-60 is not a candidate', () => {
  const a = analyze([item({ maxTempC: 30 })]).advice;
  assert.equal(a.kind, 'machine');
  if (a.kind !== 'machine') return;
  assert.equal(a.choice.program.name, 'Katoen');
  assert.equal(a.alternatives.some((c) => c.program.name === 'Eco 40-60'), false);
});

test('a synthetic item makes the load synthetic', () => {
  assert.equal(advice([item(), item({ fabricClass: 'synthetic' })]), 'Easy Care op 40 °C');
});

test('delicate at 40 °C gets Fijne was at its highest setting that is not above 40', () => {
  assert.equal(advice([item({ fabricClass: 'delicate', maxTempC: 40 })]), 'Fijne was / Zijde op 30 °C');
});

test('wool gets Wol', () => {
  assert.equal(advice([item({ fabricClass: 'wool', maxTempC: 30 })]), 'Wol op 30 °C');
});

test('a gentler program is allowed, a rougher one never', () => {
  const choices = rankPrograms(PROGRAMS, { fabricClass: 'delicate', tempC: 30, colorGroup: 'light' });
  assert.deepEqual(choices.map((c) => c.program.name), ['Fijne was / Zijde', 'Wol']);
});

test('recommended setting is the highest option at or below the load temperature', () => {
  const [katoen] = rankPrograms(PROGRAMS, { fabricClass: 'cotton', tempC: 40, colorGroup: 'white' });
  assert.equal(katoen.tempC, 40);
});

test('alternatives are listed after the choice', () => {
  const a = analyze([item({ maxTempC: 60 })]).advice;
  assert.equal(a.kind, 'machine');
  if (a.kind !== 'machine') return;
  assert.equal(a.alternatives[0].program.fabricClass, 'cotton');
  assert.ok(a.alternatives.some((c) => c.program.name === 'Wol'));
});

test('a program with a matching color hint wins over an equally suitable general one', () => {
  const programs: WashProgram[] = [
    ...PROGRAMS,
    { id: 'dark', name: 'Donkere was', fabricClass: 'cotton', tempOptions: [20, 30, 40], preferredColorGroups: ['dark'] },
  ];
  assert.equal(
    rankPrograms(programs, { fabricClass: 'cotton', tempC: 40, colorGroup: 'dark' })[0].program.name,
    'Donkere was',
  );
  // For another color it ranks below the general programs, but stays a candidate.
  const forWhite = rankPrograms(programs, { fabricClass: 'cotton', tempC: 40, colorGroup: 'white' });
  assert.equal(forWhite[0].program.name, 'Katoen');
  assert.ok(forWhite.some((c) => c.program.name === 'Donkere was'));
});

test('no suitable program means handwash advice', () => {
  const onlyCotton = PROGRAMS.filter((p) => p.fabricClass === 'cotton');
  const a = analyze([item({ fabricClass: 'wool', maxTempC: 30 })], onlyCotton).advice;
  assert.deepEqual(a, { kind: 'handwash', reason: 'noProgram', maxTempC: 30 });
});

test('a machine load at a temperature below every program minimum gets handwash advice', () => {
  const warmOnly = PROGRAMS.filter((p) => p.name === 'Eco 40-60');
  assert.equal(analyze([item({ maxTempC: 30 })], warmOnly).advice.kind, 'handwash');
});

test('handwash loads get handwash advice with the lowest known maximum, even though Wol exists', () => {
  const load = { colorGroup: 'light' as const, handwash: true };
  const a = analyzeLoad(load, [item({ maxTempC: null }), item({ fabricClass: 'handwash', maxTempC: 30 })], PROGRAMS);
  assert.deepEqual(a.advice, { kind: 'handwash', reason: 'label', maxTempC: 30 });
  assert.deepEqual(a.warnings, []);
});

test('the LG start list has no program for handwash-class loads', () => {
  assert.deepEqual(rankPrograms(PROGRAMS, { fabricClass: 'handwash', tempC: 30, colorGroup: 'light' }), []);
});

// §6.3 warnings

test('warns when the most fragile item is more than one step gentler than the rest', () => {
  const trui = item({ name: 'Wollen trui', fabricClass: 'wool', maxTempC: 30 });
  const a = analyze([item({ maxTempC: 30 }), item({ maxTempC: 30 }), trui]);
  assert.deepEqual(a.warnings.find((w) => w.kind === 'fabric'), {
    kind: 'fabric',
    itemIds: [trui.id],
    loadClass: 'wool',
    restClass: 'cotton',
  });
});

test('no fabric warning for a one-step difference', () => {
  const a = analyze([item(), item(), item(), item({ fabricClass: 'synthetic' })]);
  assert.deepEqual(kinds(a.warnings), []);
});

test('no fabric warning when the fragile items are the majority', () => {
  const a = analyze([item({ fabricClass: 'delicate', maxTempC: 30 }), item({ fabricClass: 'delicate', maxTempC: 30 }), item({ maxTempC: 30 }), item({ fabricClass: 'delicate', maxTempC: 30 })]);
  assert.equal(kinds(a.warnings).includes('fabric'), false);
});

test('warns when one item forces towels from 60 to 30 °C', () => {
  const shirt = item({ name: 'Shirt', maxTempC: 30 });
  const towels = [1, 2, 3].map(() => item({ category: 'towel', maxTempC: 60 }));
  const a = analyze([...towels, shirt]);
  assert.deepEqual(a.warnings, [{ kind: 'temperature', itemIds: [shirt.id], loadTempC: 30, restTempC: 60 }]);
});

test('no temperature warning for one step (60 to 40 °C)', () => {
  const a = analyze([item({ maxTempC: 60 }), item({ maxTempC: 60 }), item({ maxTempC: 60 }), item({ maxTempC: 40 })]);
  assert.deepEqual(a.warnings, []);
});

// Owner's addition: small loads

test(`warns neutrally about a load with fewer than ${SMALL_LOAD_THRESHOLD} items`, () => {
  const a = analyze([item(), item()]);
  assert.deepEqual(a.warnings, [{ kind: 'small', itemCount: 2 }]);
});

test(`no small-load warning at ${SMALL_LOAD_THRESHOLD} items`, () => {
  assert.deepEqual(analyze(Array.from({ length: SMALL_LOAD_THRESHOLD }, () => item())).warnings, []);
});

test('no small-load warning when the load contains bedding', () => {
  assert.deepEqual(analyze([item({ category: 'bedding', maxTempC: 60 })]).warnings, []);
});

test('no small-load warning for a washSeparately item, which must be alone', () => {
  assert.deepEqual(analyze([item({ washSeparately: true })]).warnings, []);
});

// Owner's addition: split and remove

test('splitting moves the given items into a new load of the same color', () => {
  const result = splitLoad({ itemIds: ['a', 'b', 'c'], colorGroup: 'dark', handwash: false }, ['b']);
  assert.deepEqual(result, {
    remaining: ['a', 'c'],
    split: { itemIds: ['b'], colorGroup: 'dark', handwash: false },
  });
});

test('splitting off everything or nothing is not a split', () => {
  const load = { itemIds: ['a', 'b'], colorGroup: 'white' as const, handwash: false };
  assert.equal(splitLoad(load, ['a', 'b']), null);
  assert.equal(splitLoad(load, ['x']), null);
});

test('after the dragging item leaves, the load is recomputed at the higher temperature', () => {
  const shirt = item({ maxTempC: 30 });
  const towels = [1, 2, 3, 4].map(() => item({ category: 'towel', maxTempC: 60 }));
  assert.equal(analyze([...towels, shirt]).tempC, 30);
  assert.equal(analyze(towels).tempC, 60);
  assert.equal(advice(towels), 'Katoen op 60 °C');
});

test('an empty load cannot be analyzed', () => {
  assert.throws(() => analyzeLoad({ colorGroup: 'white', handwash: false }, [], PROGRAMS));
});
