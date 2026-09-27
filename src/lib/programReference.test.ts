import assert from 'node:assert/strict';
import { test } from 'node:test';
import { LG_GC3M108N3_REFERENCE, referenceRowsFor } from './programReference.ts';
import { LG_GC3M108N3_PROGRAMS, PROGRAM_TEMPS } from './programs.ts';

test('every referenceKey on the start list points to at least one reference row', () => {
  const linked = LG_GC3M108N3_PROGRAMS.filter((p) => p.referenceKey);
  assert.ok(linked.length > 0);
  for (const program of linked) {
    assert.ok(referenceRowsFor(program.referenceKey!).length > 0, `${program.name} → ${program.referenceKey}`);
  }
});

test('every reference row is reachable from the start list', () => {
  const keys = new Set(LG_GC3M108N3_PROGRAMS.map((p) => p.referenceKey));
  for (const row of LG_GC3M108N3_REFERENCE) assert.ok(keys.has(row.referenceKey), row.manualLabel);
});

test('the start list links Katoen, Eco 40-60, Mix and Quick 30, and not Intensief', () => {
  const byName = Object.fromEntries(LG_GC3M108N3_PROGRAMS.map((p) => [p.name, p.referenceKey]));
  assert.equal(byName['Katoen'], 'lg-gc3m108n3/cotton');
  assert.equal(byName['Eco 40-60'], 'lg-gc3m108n3/eco-40-60');
  assert.equal(byName['Gemengde stof (Mix)'], 'lg-gc3m108n3/mix');
  assert.equal(byName['Quick 30'], 'lg-gc3m108n3/quick-30');
  assert.equal(byName['Intensief / Outdoor'], undefined);
});

test('the table has the eight rows from the manual, in order', () => {
  assert.deepEqual(
    LG_GC3M108N3_REFERENCE.map((r) => r.manualLabel),
    [
      'Katoen 20 ℃',
      'Katoen 60 ℃',
      'Mix',
      'Snelwas 30',
      'Katoen 40 ℃ + Intensief',
      'Eco 40-60 (vol)',
      'Eco 40-60 (helft)',
      'Eco 40-60 (kwart)',
    ],
  );
});

test('durationMinutes matches the u:mm notation from the manual', () => {
  for (const row of LG_GC3M108N3_REFERENCE) {
    const [h, m] = row.duration.split(':').map(Number);
    assert.equal(row.durationMinutes, h * 60 + m, row.manualLabel);
  }
});

test('values are copied literally, including 1360 rpm on two Eco rows', () => {
  const rpm = Object.fromEntries(LG_GC3M108N3_REFERENCE.map((r) => [r.manualLabel, r.maxSpinRpm]));
  assert.equal(rpm['Eco 40-60 (vol)'], 1350);
  assert.equal(rpm['Eco 40-60 (helft)'], 1360);
  assert.equal(rpm['Eco 40-60 (kwart)'], 1360);
  const katoen60 = LG_GC3M108N3_REFERENCE.find((r) => r.manualLabel === 'Katoen 60 ℃')!;
  assert.deepEqual(
    [katoen60.loadKg, katoen60.energyKWh, katoen60.waterLiters, katoen60.reachedTempC, katoen60.residualMoisturePercent],
    [8, 1.813, 84.2, 53, 49.5],
  );
});

test('reached temperatures never become settings: start list temperatures come only from the settable set', () => {
  const settable = new Set<number>(PROGRAM_TEMPS);
  for (const program of LG_GC3M108N3_PROGRAMS) {
    for (const t of program.tempOptions) assert.ok(settable.has(t), `${program.name}: ${t}`);
  }
  // The reached temperatures in this table (22, 53, 34, 29, 35, 45, 38, 25)
  // are none of them settable, which is what makes the test above meaningful.
  for (const row of LG_GC3M108N3_REFERENCE) assert.equal(settable.has(row.reachedTempC), false, row.manualLabel);
});

test('a stated temperature setting is one the linked program offers', () => {
  for (const row of LG_GC3M108N3_REFERENCE.filter((r) => r.settingTempC !== null)) {
    const program = LG_GC3M108N3_PROGRAMS.find((p) => p.referenceKey === row.referenceKey)!;
    assert.ok(program.tempOptions.includes(row.settingTempC!), row.manualLabel);
  }
});

test('no interpolation: Katoen has rows for 20, 60 and 40 with Intensief, and no plain 40', () => {
  const katoen = referenceRowsFor('lg-gc3m108n3/cotton');
  assert.deepEqual(
    katoen.map((r) => [r.settingTempC, r.option]),
    [
      [20, null],
      [60, null],
      [40, 'intensive'],
    ],
  );
});
