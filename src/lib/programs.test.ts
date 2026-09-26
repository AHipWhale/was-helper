import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LG_GC3M108N3_PROGRAMS,
  normalizeTemps,
  programProblems,
  sortPrograms,
} from './programs.ts';

test('start list has the ten programs from SPEC §4.3', () => {
  assert.deepEqual(
    LG_GC3M108N3_PROGRAMS.map((p) => p.name),
    [
      'Katoen',
      'Eco 40-60',
      'Gemengde stof (Mix)',
      'Easy Care',
      'Intensief / Outdoor',
      'Sport',
      'Quick 30',
      'Baby Care',
      'Fijne was / Zijde',
      'Wol',
    ],
  );
});

test('start list has no handwash program, so handwash loads get no machine program', () => {
  assert.equal(LG_GC3M108N3_PROGRAMS.some((p) => p.fabricClass === 'handwash'), false);
  assert.equal(LG_GC3M108N3_PROGRAMS.find((p) => p.name === 'Wol')?.fabricClass, 'wool');
});

test('start list has none of the programs this machine lacks', () => {
  const missing = /donker|dekbed|allergie|stoom|turbo|download|handwas|trommel/i;
  assert.deepEqual(LG_GC3M108N3_PROGRAMS.filter((p) => missing.test(p.name)), []);
});

test('start list temperatures are ascending and non-empty', () => {
  for (const p of LG_GC3M108N3_PROGRAMS) {
    assert.ok(p.tempOptions.length > 0, p.name);
    assert.deepEqual(p.tempOptions, normalizeTemps(p.tempOptions), p.name);
  }
});

test('sorts from rough to gentle, then by name', () => {
  const sorted = sortPrograms([
    { name: 'Wol', fabricClass: 'wool' },
    { name: 'Sport', fabricClass: 'synthetic' },
    { name: 'Katoen', fabricClass: 'cotton' },
    { name: 'Easy Care', fabricClass: 'synthetic' },
    { name: 'Baby Care', fabricClass: 'cotton' },
  ] as const);
  assert.deepEqual(sorted.map((p) => p.name), ['Baby Care', 'Katoen', 'Easy Care', 'Sport', 'Wol']);
});

test('a program needs a name and at least one temperature', () => {
  assert.deepEqual(programProblems({ name: ' ', tempOptions: [] }), ['name', 'tempOptions']);
  assert.deepEqual(programProblems({ name: 'Katoen', tempOptions: [40] }), []);
});

test('normalizes temperatures to ascending without duplicates', () => {
  assert.deepEqual(normalizeTemps([60, 20, 40, 20]), [20, 40, 60]);
});
