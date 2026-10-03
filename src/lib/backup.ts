// Export and import of all user data as one self-contained JSON file,
// see SPEC.md §7.4. Pure functions: turning data into a file and a file back
// into data. Writing to the database happens elsewhere (src/backup.ts).
//
// What is in the file: items, programs and loads. Not in the file: settings
// (the API key must never end up in a backup file) and the manual's reference
// data, which lives in the code.

import { base64ToBytes, bytesToBase64 } from './base64.ts';
import type { ProgramReferenceKey } from './programReference.ts';
import { LG_GC3M108N3_REFERENCE } from './programReference.ts';
import {
  CATEGORIES,
  COLOR_GROUPS,
  FABRIC_CLASSES,
  MAX_TEMPS,
  type TextileItem,
  type WashLoad,
  type WashProgram,
} from '../types.ts';

export const BACKUP_FORMAT = 'wasbeheer-export';

// Raise this whenever the exported data model changes, and teach parseBackup
// to read the older versions. A file with a higher version than the app knows
// is refused rather than half understood.
// 1: the data model up to and including phase 7.
// 2: items may have wearsBeforeWash. Optional, so version 1 files read as is.
// 3: items may have groupId. Optional, so version 1 and 2 files read as is.
export const BACKUP_SCHEMA_VERSION = 3;

export const BACKUP_REMINDER_DAYS = 30;

export interface BackupData {
  items: TextileItem[];
  programs: WashProgram[];
  loads: WashLoad[];
}

export interface ParsedBackup extends BackupData {
  exportedAt: string;
  schemaVersion: number;
}

export type BackupError =
  | { kind: 'empty' }
  | { kind: 'invalidJson' }
  | { kind: 'wrongFormat' }
  | { kind: 'newerVersion'; version: number }
  | { kind: 'invalidData'; detail: string };

export type ParseResult = { ok: true; backup: ParsedBackup } | { ok: false; error: BackupError };

// --- Export ---------------------------------------------------------------

export function serializeBackup(data: BackupData, now: Date): string {
  const file = {
    format: BACKUP_FORMAT,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    items: data.items.map((item) => ({
      ...item,
      photo: item.photo && toDataUri(item.photo),
      labelPhoto: item.labelPhoto && toDataUri(item.labelPhoto),
    })),
    programs: data.programs,
    loads: data.loads,
  };
  return JSON.stringify(file, null, 1);
}

// "wasbeheer-backup-2026-09-27.json", in local time.
export function backupFileName(now: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `wasbeheer-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`;
}

// --- Import ---------------------------------------------------------------

// Reads a backup file completely before anything is written. Every record is
// validated and rebuilt from known fields only, and photos are decoded here,
// so a bad file is rejected as a whole instead of being half imported.
export function parseBackup(text: string): ParseResult {
  if (text.trim() === '') return fail({ kind: 'empty' });

  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail({ kind: 'invalidJson' });
  }

  if (!isObject(raw) || raw.format !== BACKUP_FORMAT) return fail({ kind: 'wrongFormat' });

  const version = raw.schemaVersion;
  if (typeof version !== 'number' || !Number.isInteger(version) || version < 1) {
    return fail({ kind: 'invalidData', detail: 'schemaVersion' });
  }
  if (version > BACKUP_SCHEMA_VERSION) return fail({ kind: 'newerVersion', version });

  try {
    const exportedAt = raw.exportedAt;
    if (typeof exportedAt !== 'string' || Number.isNaN(Date.parse(exportedAt))) invalid('exportedAt');
    const items = readArray(raw.items, 'items').map((v, i) => withoutUndefined(readItem(v, i)));
    const programs = readArray(raw.programs, 'programs').map((v, i) => withoutUndefined(readProgram(v, i)));
    const loads = readArray(raw.loads, 'loads').map((v, i) => withoutUndefined(readLoad(v, i)));
    for (const [name, list] of [['items', items], ['programs', programs], ['loads', loads]] as const) {
      if (new Set(list.map((r) => r.id)).size !== list.length) invalid(`${name}: duplicate id`);
    }
    return { ok: true, backup: { schemaVersion: version, exportedAt: exportedAt as string, items, programs, loads } };
  } catch (error) {
    if (error instanceof InvalidBackup) return fail({ kind: 'invalidData', detail: error.message });
    throw error;
  }
}

class InvalidBackup extends Error {}

function invalid(detail: string): never {
  throw new InvalidBackup(detail);
}

function fail(error: BackupError): ParseResult {
  return { ok: false, error };
}

// Optional fields that are absent in the file stay absent in the record,
// instead of becoming keys with the value undefined.
function withoutUndefined<T extends object>(record: T): T {
  return Object.fromEntries(Object.entries(record).filter(([, v]) => v !== undefined)) as T;
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readArray(value: unknown, field: string): unknown[] {
  if (!Array.isArray(value)) invalid(field);
  return value;
}

// Small field readers. `where` names the record for the error detail.
function str(r: Record<string, unknown>, key: string, where: string): string {
  const v = r[key];
  if (typeof v !== 'string') invalid(`${where}.${key}`);
  return v;
}
function optStr(r: Record<string, unknown>, key: string, where: string): string | undefined {
  return r[key] === undefined || r[key] === null ? undefined : str(r, key, where);
}
function num(r: Record<string, unknown>, key: string, where: string): number {
  const v = r[key];
  if (typeof v !== 'number' || !Number.isFinite(v)) invalid(`${where}.${key}`);
  return v;
}
function optNum(r: Record<string, unknown>, key: string, where: string): number | undefined {
  return r[key] === undefined || r[key] === null ? undefined : num(r, key, where);
}
function bool(r: Record<string, unknown>, key: string, where: string): boolean {
  const v = r[key];
  if (typeof v !== 'boolean') invalid(`${where}.${key}`);
  return v;
}
function oneOf<T>(r: Record<string, unknown>, key: string, allowed: readonly T[], where: string): T {
  const v = r[key] as T;
  if (!allowed.includes(v)) invalid(`${where}.${key}`);
  return v;
}
function record(value: unknown, where: string): Record<string, unknown> {
  if (!isObject(value)) invalid(where);
  return value;
}

// A whole number of wears, 0 meaning "never automatically".
function optWearsBeforeWash(r: Record<string, unknown>, where: string): number | undefined {
  const n = optNum(r, 'wearsBeforeWash', where);
  if (n !== undefined && (!Number.isInteger(n) || n < 0)) invalid(`${where}.wearsBeforeWash`);
  return n;
}

function readItem(value: unknown, index: number): TextileItem {
  const where = `items[${index}]`;
  const r = record(value, where);
  return {
    id: str(r, 'id', where),
    name: str(r, 'name', where),
    category: oneOf(r, 'category', CATEGORIES, where),
    brand: optStr(r, 'brand', where),
    photo: optPhoto(r, 'photo', where),
    labelPhoto: optPhoto(r, 'labelPhoto', where),
    colorGroup: oneOf(r, 'colorGroup', COLOR_GROUPS, where),
    maxTempC: oneOf(r, 'maxTempC', [...MAX_TEMPS, null], where),
    fabricClass: oneOf(r, 'fabricClass', FABRIC_CLASSES, where),
    washSeparately: bool(r, 'washSeparately', where),
    bleachAllowed: bool(r, 'bleachAllowed', where),
    ironMaxDots: oneOf(r, 'ironMaxDots', [0, 1, 2, 3, null] as const, where),
    tumbleDryAllowed: oneOf(r, 'tumbleDryAllowed', [true, false, null] as const, where),
    material: optStr(r, 'material', where),
    notes: optStr(r, 'notes', where),
    isDirty: bool(r, 'isDirty', where),
    wearCount: num(r, 'wearCount', where),
    lastWashedAt: optNum(r, 'lastWashedAt', where),
    refreshIntervalDays: optNum(r, 'refreshIntervalDays', where),
    wearsBeforeWash: optWearsBeforeWash(r, where),
    groupId: optStr(r, 'groupId', where),
    createdAt: num(r, 'createdAt', where),
    updatedAt: num(r, 'updatedAt', where),
  };
}

const REFERENCE_KEYS = new Set<string>(LG_GC3M108N3_REFERENCE.map((row) => row.referenceKey));

function readProgram(value: unknown, index: number): WashProgram {
  const where = `programs[${index}]`;
  const r = record(value, where);
  const temps = readArray(r.tempOptions, `${where}.tempOptions`);
  if (!temps.every((t) => typeof t === 'number' && Number.isFinite(t))) invalid(`${where}.tempOptions`);
  const colors = r.preferredColorGroups === undefined ? undefined : readArray(r.preferredColorGroups, `${where}.preferredColorGroups`);
  if (colors && !colors.every((c) => (COLOR_GROUPS as readonly unknown[]).includes(c))) {
    invalid(`${where}.preferredColorGroups`);
  }
  const referenceKey = optStr(r, 'referenceKey', where);
  return {
    id: str(r, 'id', where),
    name: str(r, 'name', where),
    fabricClass: oneOf(r, 'fabricClass', FABRIC_CLASSES, where),
    tempOptions: temps as number[],
    maxSpinRpm: optNum(r, 'maxSpinRpm', where),
    durationMin: optNum(r, 'durationMin', where),
    preferredColorGroups: colors as WashProgram['preferredColorGroups'],
    note: optStr(r, 'note', where),
    // A key the reference data no longer knows points nowhere; it is dropped
    // rather than failing the whole backup.
    referenceKey: referenceKey && REFERENCE_KEYS.has(referenceKey) ? (referenceKey as ProgramReferenceKey) : undefined,
  };
}

function readLoad(value: unknown, index: number): WashLoad {
  const where = `loads[${index}]`;
  const r = record(value, where);
  const itemIds = readArray(r.itemIds, `${where}.itemIds`);
  if (!itemIds.every((id) => typeof id === 'string')) invalid(`${where}.itemIds`);
  return {
    id: str(r, 'id', where),
    itemIds: itemIds as string[],
    colorGroup: oneOf(r, 'colorGroup', COLOR_GROUPS, where),
    handwash: bool(r, 'handwash', where),
    status: oneOf(r, 'status', ['planned', 'done'] as const, where),
    createdAt: num(r, 'createdAt', where),
    completedAt: optNum(r, 'completedAt', where),
    tempC: optNum(r, 'tempC', where),
    programId: optStr(r, 'programId', where),
  };
}

// --- Photos as base64 data URIs -----------------------------------------------

const PHOTO_PREFIX = 'data:image/jpeg;base64,';

export function toDataUri(bytes: ArrayBuffer): string {
  return PHOTO_PREFIX + bytesToBase64(bytes);
}

export function fromDataUri(uri: string): ArrayBuffer | null {
  if (!uri.startsWith(PHOTO_PREFIX)) return null;
  return base64ToBytes(uri.slice(PHOTO_PREFIX.length));
}

function optPhoto(r: Record<string, unknown>, key: string, where: string): ArrayBuffer | undefined {
  const uri = optStr(r, key, where);
  if (uri === undefined) return undefined;
  return fromDataUri(uri) ?? invalid(`${where}.${key}`);
}

// --- After import ---------------------------------------------------------

// Restores the planned-load invariant (DECISIONS.md, fase 5) after an import,
// where merging can combine loads and items from different moments: a planned
// load only holds items that exist and are dirty, each item in at most one
// planned load, and a load that ends up empty is removed. Done loads are
// history and are left alone.
export function cleanPlannedLoads(
  loads: readonly WashLoad[],
  items: readonly Pick<TextileItem, 'id' | 'isDirty'>[],
): { update: WashLoad[]; remove: string[] } {
  const dirty = new Set(items.filter((i) => i.isDirty).map((i) => i.id));
  const taken = new Set<string>();
  const update: WashLoad[] = [];
  const remove: string[] = [];
  for (const load of [...loads].sort((a, b) => a.createdAt - b.createdAt)) {
    if (load.status !== 'planned') continue;
    const itemIds = load.itemIds.filter((id) => dirty.has(id) && !taken.has(id));
    itemIds.forEach((id) => taken.add(id));
    if (itemIds.length === 0) remove.push(load.id);
    else if (itemIds.length !== load.itemIds.length) update.push({ ...load, itemIds });
  }
  return { update, remove };
}

// --- Reminder -------------------------------------------------------------

// §7.3.5: remind when the last export is more than 30 days old. Without any
// export, the clock starts at the oldest item, so a fresh install is not
// nagged but a month of unexported data is.
export function isBackupOverdue(
  lastExportAt: number | undefined,
  oldestItemCreatedAt: number | undefined,
  now: number,
): boolean {
  const since = lastExportAt ?? oldestItemCreatedAt;
  if (since === undefined) return false;
  return now - since > BACKUP_REMINDER_DAYS * 86_400_000;
}
