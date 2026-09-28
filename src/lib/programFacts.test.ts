import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { ProgramReferenceRow } from './programReference.ts';
import { programFacts } from './programFacts.ts';
import { LG_GC3M108N3_PROGRAMS } from './programs.ts';
import { rankPrograms } from './planner.ts';

const program = (name: string, durationMin?: number) => {
  const p = LG_GC3M108N3_PROGRAMS.find((x) => x.name === name);
  if (!p) throw new Error(`no start-list program ${name}`);
  return { ...p, durationMin };
};

test('Katoen at 20 and 60 °C: the exact measurement from the manual', () => {
  assert.deepEqual(programFacts(program('Katoen'), 20), {
    kind: 'measured',
    measurement: { loadKg: 8, durationMinutes: 137, energyKWh: 0.253, waterLiters: 84.2 },
  });
  assert.deepEqual(programFacts(program('Katoen'), 60), {
    kind: 'measured',
    measurement: { loadKg: 8, durationMinutes: 228, energyKWh: 1.813, waterLiters: 84.2 },
  });
});

test('Katoen at 30, 40 and 95 °C is unknown: nothing, not an approximation', () => {
  for (const t of [30, 40, 95]) assert.equal(programFacts(program('Katoen'), t), null, `${t} °C`);
});

test('the Intensief row is never used as the plain program at 40 °C', () => {
  assert.equal(programFacts(program('Katoen'), 40), null);
  // Even when it is the only row for that setting.
  const onlyIntensive: ProgramReferenceRow[] = [
    {
      referenceKey: 'lg-gc3m108n3/cotton',
      manualLabel: 'Katoen 40 ℃ + Intensief',
      settingTempC: 40,
      option: 'intensive',
      loadKg: 8,
      duration: '3:58',
      durationMinutes: 238,
      energyKWh: 1.004,
      waterLiters: 110.1,
      reachedTempC: 35,
      maxSpinRpm: 1350,
      residualMoisturePercent: 49.5,
    },
  ];
  assert.equal(programFacts(program('Katoen'), 40, onlyIntensive), null);
});

test('Eco 40-60 gives its three measurements by load, whatever the setting', () => {
  const expected = {
    kind: 'byLoad',
    measurements: [
      { loadKg: 2, durationMinutes: 163, energyKWh: 0.275, waterLiters: 39 },
      { loadKg: 4, durationMinutes: 167, energyKWh: 0.678, waterLiters: 45 },
      { loadKg: 8, durationMinutes: 218, energyKWh: 1.18, waterLiters: 59 },
    ],
  };
  assert.deepEqual(programFacts(program('Eco 40-60'), 40), expected);
  assert.deepEqual(programFacts(program('Eco 40-60'), 60), expected);
});

test('Mix and Snelwas 30: one measurement without a stated setting matches no setting', () => {
  for (const t of [20, 30, 40]) {
    assert.equal(programFacts(program('Mix'), t), null, `Mix ${t}`);
    assert.equal(programFacts(program('Snelwas 30'), t), null, `Snelwas ${t}`);
  }
});

test('programs without a reference key show nothing', () => {
  for (const name of ['Synthetisch', 'Extra verzorging', 'Sportkleding', 'Delicaat', 'Wol']) {
    for (const t of [20, 30, 40, 60]) assert.equal(programFacts(program(name), t), null, `${name} ${t}`);
  }
  const ownProgram = { referenceKey: undefined, durationMin: undefined };
  assert.equal(programFacts(ownProgram, 30), null);
});

test('a reference key the data does not know shows nothing', () => {
  assert.equal(programFacts({ referenceKey: 'lg-gc3m108n3/quick-30' as never }, 30), null);
});

test("the owner's own duration is used when there is no measurement", () => {
  assert.deepEqual(programFacts(program('Wol', 45), 30), { kind: 'own', durationMinutes: 45 });
  assert.deepEqual(programFacts(program('Katoen', 150), 40), { kind: 'own', durationMinutes: 150 });
  assert.deepEqual(programFacts({ durationMin: 90 }, 30), { kind: 'own', durationMinutes: 90 });
});

test("a measurement from the manual wins over the owner's own duration", () => {
  const facts = programFacts(program('Katoen', 150), 60);
  assert.equal(facts?.kind, 'measured');
});

test('duration and consumption do not change the program ranking', () => {
  // rankPrograms has no access to the reference data; adding own durations
  // that would favour a shorter program must not change the order.
  const programs = LG_GC3M108N3_PROGRAMS.map((p, i) => ({ ...p, id: `p${i}` }));
  const load = { fabricClass: 'cotton' as const, tempC: 60, colorGroup: 'white' as const };
  const before = rankPrograms(programs, load).map((c) => c.program.name);
  const withDurations = programs.map((p) => ({ ...p, durationMin: p.name === 'Katoen' ? 600 : 10 }));
  assert.deepEqual(rankPrograms(withDurations, load).map((c) => c.program.name), before);
  assert.equal(before[0], 'Katoen');
});
