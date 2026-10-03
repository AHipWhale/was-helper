import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TextileItem, WashLoad, WashProgram } from '../types.ts';
import {
  BACKUP_SCHEMA_VERSION,
  backupFileName,
  cleanPlannedLoads,
  fromDataUri,
  isBackupOverdue,
  parseBackup,
  serializeBackup,
  toDataUri,
  type BackupData,
} from './backup.ts';

// Bytes that exercise every byte value, plus a size above the 0x8000 chunk.
function photoBytes(size: number, seed: number): ArrayBuffer {
  const bytes = new Uint8Array(size);
  for (let i = 0; i < size; i++) bytes[i] = (i * 31 + seed) % 256;
  return bytes.buffer;
}

function item(overrides: Partial<TextileItem> = {}): TextileItem {
  return {
    id: 'item-1',
    name: 'Chino',
    category: 'bottom',
    colorGroup: 'light',
    maxTempC: 40,
    fabricClass: 'cotton',
    washSeparately: false,
    bleachAllowed: false,
    ironMaxDots: 2,
    tumbleDryAllowed: null,
    isDirty: false,
    wearCount: 0,
    createdAt: 1_700_000_000_000,
    updatedAt: 1_700_000_000_000,
    ...overrides,
  };
}

const program: WashProgram = {
  id: 'prog-1',
  name: 'Katoen',
  fabricClass: 'cotton',
  tempOptions: [20, 30, 40, 60, 95],
  note: 'Handdoeken en beddengoed',
  referenceKey: 'lg-gc3m108n3/cotton',
};

const load: WashLoad = {
  id: 'load-1',
  itemIds: ['item-1'],
  colorGroup: 'light',
  handwash: false,
  status: 'done',
  createdAt: 1_700_000_000_000,
  completedAt: 1_700_000_100_000,
  tempC: 40,
  programId: 'prog-1',
};

const NOW = new Date(2026, 8, 27, 14, 30);

function roundTrip(data: BackupData) {
  const result = parseBackup(serializeBackup(data, NOW));
  assert.equal(result.ok, true, JSON.stringify(!result.ok && result.error));
  if (!result.ok) throw new Error('unreachable');
  return result.backup;
}

const bytesOf = (b: ArrayBuffer | undefined) => (b ? [...new Uint8Array(b)] : undefined);

// --- Round trip -------------------------------------------------------------

test('photos come back byte for byte identical after export and import', () => {
  const photo = photoBytes(40_000, 7);
  const labelPhoto = photoBytes(120_000, 99);
  const small = photoBytes(3, 250);
  const back = roundTrip({
    items: [item({ photo, labelPhoto }), item({ id: 'item-2', photo: small }), item({ id: 'item-3' })],
    programs: [],
    loads: [],
  });
  assert.deepEqual(bytesOf(back.items[0].photo), bytesOf(photo));
  assert.deepEqual(bytesOf(back.items[0].labelPhoto), bytesOf(labelPhoto));
  assert.deepEqual(bytesOf(back.items[1].photo), bytesOf(small));
  assert.equal(back.items[2].photo, undefined);
  assert.ok(back.items[0].photo instanceof ArrayBuffer);
});

test('items, programs and loads round-trip with all their fields', () => {
  const full = item({
    brand: 'Uniqlo',
    material: '98% katoen',
    notes: 'Binnenstebuiten wassen',
    isDirty: true,
    wearCount: 3,
    lastWashedAt: 1_700_000_500_000,
    refreshIntervalDays: 7,
    maxTempC: null,
    fabricClass: 'handwash',
    washSeparately: true,
    ironMaxDots: null,
    tumbleDryAllowed: false,
  });
  const programWithHint: WashProgram = { ...program, id: 'prog-2', preferredColorGroups: ['dark'], maxSpinRpm: 1400, durationMin: 90 };
  const back = roundTrip({ items: [full], programs: [program, programWithHint], loads: [load] });
  assert.deepEqual(back.items, [full]);
  assert.deepEqual(back.programs, [program, programWithHint]);
  assert.deepEqual(back.loads, [load]);
});

test('the file states format, schema version and export time', () => {
  const file = JSON.parse(serializeBackup({ items: [], programs: [], loads: [] }, NOW));
  assert.equal(file.format, 'wasbeheer-export');
  assert.equal(file.schemaVersion, BACKUP_SCHEMA_VERSION);
  assert.equal(file.exportedAt, NOW.toISOString());
});

test('photos are embedded as base64 JPEG data URIs', () => {
  const file = JSON.parse(serializeBackup({ items: [item({ photo: photoBytes(10, 1) })], programs: [], loads: [] }, NOW));
  assert.match(file.items[0].photo, /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/);
});

test('an empty database round-trips', () => {
  assert.deepEqual(roundTrip({ items: [], programs: [], loads: [] }).items, []);
});

test('file name contains the local date', () => {
  assert.equal(backupFileName(new Date(2026, 0, 5, 23, 59)), 'wasbeheer-backup-2026-01-05.json');
});

test('data URI helpers reject what is not a JPEG data URI', () => {
  assert.equal(fromDataUri('data:image/png;base64,AAAA'), null);
  assert.equal(fromDataUri('data:image/jpeg;base64,***'), null);
  assert.deepEqual(bytesOf(fromDataUri(toDataUri(photoBytes(5, 3)))!), bytesOf(photoBytes(5, 3)));
});

// --- Wrong files ------------------------------------------------------------

const errorKind = (text: string) => {
  const r = parseBackup(text);
  return r.ok ? 'ok' : r.error.kind;
};

test('an empty file is refused', () => {
  assert.equal(errorKind(''), 'empty');
  assert.equal(errorKind('  \n'), 'empty');
});

test('invalid JSON is refused', () => {
  assert.equal(errorKind('{"format": "wasbeheer-export",'), 'invalidJson');
  assert.equal(errorKind('hallo'), 'invalidJson');
});

test('an export from another app is refused', () => {
  assert.equal(errorKind('{"version": 1, "notes": []}'), 'wrongFormat');
  assert.equal(errorKind('[1, 2, 3]'), 'wrongFormat');
  assert.equal(errorKind('"wasbeheer-export"'), 'wrongFormat');
  assert.equal(errorKind('null'), 'wrongFormat');
});

test('a newer schema version is refused with its number', () => {
  const file = JSON.parse(serializeBackup({ items: [], programs: [], loads: [] }, NOW));
  file.schemaVersion = BACKUP_SCHEMA_VERSION + 1;
  assert.deepEqual(parseBackup(JSON.stringify(file)), {
    ok: false,
    error: { kind: 'newerVersion', version: BACKUP_SCHEMA_VERSION + 1 },
  });
});

test('a missing or nonsensical schema version is refused', () => {
  for (const version of [undefined, 0, 1.5, '1']) {
    const file = JSON.parse(serializeBackup({ items: [], programs: [], loads: [] }, NOW));
    file.schemaVersion = version;
    assert.equal(errorKind(JSON.stringify(file)), 'invalidData', String(version));
  }
});

test('one bad record rejects the whole file, so nothing is half imported', () => {
  const good = JSON.parse(serializeBackup({ items: [item(), item({ id: 'item-2' })], programs: [program], loads: [] }, NOW));
  const cases: [string, (f: any) => void][] = [
    ['unknown color', (f) => (f.items[1].colorGroup = 'purple')],
    ['temperature not on a label', (f) => (f.items[0].maxTempC = 50)],
    ['missing name', (f) => delete f.items[1].name],
    ['broken photo', (f) => (f.items[0].photo = 'data:image/jpeg;base64,@@@')],
    ['photo as another type', (f) => (f.items[0].photo = 'data:text/plain;base64,AAAA')],
    ['items not a list', (f) => (f.items = {})],
    ['program without temperatures', (f) => delete f.programs[0].tempOptions],
    ['duplicate item id', (f) => (f.items[1].id = 'item-1')],
    ['missing loads', (f) => delete f.loads],
    ['bad export time', (f) => (f.exportedAt = 'gisteren')],
  ];
  for (const [label, mutate] of cases) {
    const file = structuredClone(good);
    mutate(file);
    assert.equal(errorKind(JSON.stringify(file)), 'invalidData', label);
  }
});

test('unknown extra fields are dropped, not imported', () => {
  const file = JSON.parse(serializeBackup({ items: [item()], programs: [], loads: [] }, NOW));
  file.items[0].sneaky = 'x';
  const r = parseBackup(JSON.stringify(file));
  assert.ok(r.ok);
  if (r.ok) assert.equal('sneaky' in r.backup.items[0], false);
});

test('a reference key the app no longer knows is dropped, the program is kept', () => {
  const file = JSON.parse(serializeBackup({ items: [], programs: [program], loads: [] }, NOW));
  file.programs[0].referenceKey = 'lg-gc3m108n3/quick-30';
  const r = parseBackup(JSON.stringify(file));
  assert.ok(r.ok);
  if (r.ok) {
    assert.equal(r.backup.programs[0].referenceKey, undefined);
    assert.equal(r.backup.programs[0].name, 'Katoen');
  }
});

// --- Planned loads after import ------------------------------------------------

test('planned loads keep only existing, dirty items, each in one load', () => {
  const planned = (id: string, itemIds: string[], createdAt: number): WashLoad => ({
    id,
    itemIds,
    colorGroup: 'white',
    handwash: false,
    status: 'planned',
    createdAt,
  });
  const items = [
    { id: 'a', isDirty: true },
    { id: 'b', isDirty: false },
    { id: 'c', isDirty: true },
  ];
  const result = cleanPlannedLoads(
    [
      planned('first', ['a', 'b', 'gone'], 1),
      planned('second', ['a', 'c'], 2),
      planned('empty', ['b'], 3),
      { ...planned('done', ['b', 'gone'], 4), status: 'done' },
    ],
    items,
  );
  assert.deepEqual(result.update.map((l) => [l.id, l.itemIds]), [
    ['first', ['a']],
    ['second', ['c']],
  ]);
  assert.deepEqual(result.remove, ['empty']);
});

// --- Reminder -------------------------------------------------------------

const DAY = 86_400_000;

test('reminds when the last export is more than 30 days old', () => {
  const now = 100 * DAY;
  assert.equal(isBackupOverdue(now - 30 * DAY, undefined, now), false);
  assert.equal(isBackupOverdue(now - 31 * DAY, undefined, now), true);
});

test('without any export, counts from the oldest item; without items, never reminds', () => {
  const now = 100 * DAY;
  assert.equal(isBackupOverdue(undefined, now - 5 * DAY, now), false);
  assert.equal(isBackupOverdue(undefined, now - 40 * DAY, now), true);
  assert.equal(isBackupOverdue(undefined, undefined, now), false);
});

// --- Schema version 2 -------------------------------------------------------------

test('the current version carries wearsBeforeWash, including 0 for "not automatic"', () => {
  const back = roundTrip({
    items: [item({ wearsBeforeWash: 3 }), item({ id: 'item-2', category: 'socks', wearsBeforeWash: 0 }), item({ id: 'item-3' })],
    programs: [],
    loads: [],
  });
  assert.equal(back.schemaVersion, 3);
  assert.deepEqual(back.items.map((i) => i.wearsBeforeWash), [3, 0, undefined]);
  assert.equal('wearsBeforeWash' in back.items[2], false);
});

test('a version 1 file still imports; a missing wearsBeforeWash means the category default', () => {
  const v1 = JSON.parse(serializeBackup({ items: [item({ category: 'socks' })], programs: [program], loads: [load] }, NOW));
  v1.schemaVersion = 1;
  const r = parseBackup(JSON.stringify(v1));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal(r.backup.schemaVersion, 1);
  assert.equal(r.backup.items[0].wearsBeforeWash, undefined);
  assert.equal(r.backup.items[0].category, 'socks');
});

test('version 4 is refused as newer', () => {
  const file = JSON.parse(serializeBackup({ items: [], programs: [], loads: [] }, NOW));
  file.schemaVersion = 4;
  assert.deepEqual(parseBackup(JSON.stringify(file)), { ok: false, error: { kind: 'newerVersion', version: 4 } });
});

test('version 3 carries groupId; copies keep their group after a round trip', () => {
  const back = roundTrip({
    items: [item({ id: 's1', groupId: 'g' }), item({ id: 's2', groupId: 'g' }), item({ id: 'x' })],
    programs: [],
    loads: [],
  });
  assert.deepEqual(back.items.map((i) => i.groupId), ['g', 'g', undefined]);
  assert.equal('groupId' in back.items[2], false);
});

test('a version 2 file still imports, without groups', () => {
  const v2 = JSON.parse(serializeBackup({ items: [item({ wearsBeforeWash: 2 })], programs: [], loads: [] }, NOW));
  v2.schemaVersion = 2;
  const r = parseBackup(JSON.stringify(v2));
  assert.ok(r.ok);
  if (r.ok) assert.deepEqual([r.backup.schemaVersion, r.backup.items[0].wearsBeforeWash, r.backup.items[0].groupId], [2, 2, undefined]);
});

test('a groupId that is not a string is refused', () => {
  const file = JSON.parse(serializeBackup({ items: [item()], programs: [], loads: [] }, NOW));
  file.items[0].groupId = 42;
  assert.equal(errorKind(JSON.stringify(file)), 'invalidData');
});

test('a wearsBeforeWash that is not a whole number of zero or more is refused', () => {
  for (const bad of [-1, 1.5, '2']) {
    const file = JSON.parse(serializeBackup({ items: [item()], programs: [], loads: [] }, NOW));
    file.items[0].wearsBeforeWash = bad;
    assert.equal(errorKind(JSON.stringify(file)), 'invalidData', String(bad));
  }
});
