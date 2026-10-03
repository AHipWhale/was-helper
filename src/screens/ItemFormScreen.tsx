import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { ChoiceChips, type Choice } from '../components/ChoiceChips';
import { ColorSwatch } from '../components/ColorSwatch';
import { CopyFromPanel } from '../components/CopyFromPanel';
import { LabelScanPanel } from '../components/LabelScanPanel';
import { blurOnEnter } from '../components/keyboard';
import { PhotoInput } from '../components/PhotoInput';
import { ScreenHeader } from '../components/ScreenHeader';
import { Thumbnail } from '../components/Thumbnail';
import { db } from '../db';
import { useGoBack } from '../hooks/useGoBack';
import { useNow } from '../hooks/useNow';
import { requestPersistence } from '../storage';
import { categoryLabels, colorGroupLabels, fabricClassLabels, modelName, nl } from '../i18n/nl';
import { createItem, updateItem, type ItemFields } from '../items';
import type { ScanSuggestion, ScannedFields } from '../lib/labelScan';
import { COPIED_FIELDS, copySettings } from '../lib/copySettings';
import { defaultWearsBeforeWash } from '../lib/laundryState';
import { allowedRefreshInterval, allowsRefreshInterval, intervalAfterCategoryChange } from '../lib/refresh';
import {
  CATEGORIES,
  COLOR_GROUPS,
  FABRIC_CLASSES,
  MAX_TEMPS,
  type Category,
  type ColorGroup,
  type FabricClass,
  type TextileItem,
} from '../types';

// Required choices start out undefined so nothing is saved by accident on a
// default value. maxTempC null is a real choice: "not in the machine".
interface FormState {
  photo?: ArrayBuffer;
  name: string;
  brand: string;
  category?: Category;
  colorGroup?: ColorGroup;
  maxTempC?: TextileItem['maxTempC'];
  fabricClass?: FabricClass;
  washSeparately: boolean;
  bleachAllowed: boolean;
  ironMaxDots: TextileItem['ironMaxDots'];
  // Not shown in the form (no dryer), but kept and filled by a scan.
  tumbleDryAllowed: boolean | null;
  material: string;
  notes: string;
  labelPhoto?: ArrayBuffer;
  refreshIntervalDays?: number;
  // undefined: category default; 0: never automatically; n: after n wears.
  wearsBeforeWash?: number;
  // Local date as YYYY-MM-DD, as used by <input type="date">; '' = unknown.
  lastWashedDate: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  brand: '',
  washSeparately: false,
  bleachAllowed: false,
  ironMaxDots: null,
  tumbleDryAllowed: null,
  material: '',
  notes: '',
  lastWashedDate: '',
};

function toDateInput(epoch: number | undefined): string {
  if (epoch === undefined) return '';
  const d = new Date(epoch);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Noon local time, so the date cannot shift to a neighbouring day.
function fromDateInput(value: string): number | undefined {
  const [y, m, d] = value.split('-').map(Number);
  if (!y || !m || !d) return undefined;
  return new Date(y, m - 1, d, 12).getTime();
}

function toFormState(item: TextileItem): FormState {
  return {
    photo: item.photo,
    name: item.name,
    brand: item.brand ?? '',
    category: item.category,
    colorGroup: item.colorGroup,
    maxTempC: item.maxTempC,
    fabricClass: item.fabricClass,
    washSeparately: item.washSeparately,
    bleachAllowed: item.bleachAllowed,
    ironMaxDots: item.ironMaxDots,
    tumbleDryAllowed: item.tumbleDryAllowed,
    material: item.material ?? '',
    notes: item.notes ?? '',
    labelPhoto: item.labelPhoto,
    refreshIntervalDays: item.refreshIntervalDays,
    wearsBeforeWash: item.wearsBeforeWash,
    lastWashedDate: toDateInput(item.lastWashedAt),
  };
}

function missingFields(form: FormState): string[] {
  const missing: string[] = [];
  if (!form.name.trim()) missing.push(nl.form.name);
  if (!form.category) missing.push(nl.form.category);
  if (!form.colorGroup) missing.push(nl.form.colorGroup);
  if (form.maxTempC === undefined) missing.push(nl.form.maxTemp);
  if (!form.fabricClass) missing.push(nl.form.fabricClass);
  return missing;
}

const optionalText = (value: string) => value.trim() || undefined;

// Form fields a scan can fill, and which of them are visible in the form.
type ScannableKey = keyof ScannedFields;
const VISIBLE_SCAN_FIELDS: readonly ScannableKey[] = [
  'name',
  'category',
  'colorGroup',
  'brand',
  'maxTempC',
  'fabricClass',
  'washSeparately',
  'bleachAllowed',
  'ironMaxDots',
  'material',
  'notes',
];

export function ItemFormScreen() {
  const { id } = useParams();
  const goBack = useGoBack();
  // undefined = loading, null = not found
  const [existing, setExisting] = useState<TextileItem | null>();

  useEffect(() => {
    if (!id) return;
    db.items.get(id).then((item) => setExisting(item ?? null));
  }, [id]);

  if (!id) return <ItemForm onDone={goBack} />;
  if (existing === undefined) return <ScreenHeader title={nl.form.editTitle} onBack={goBack} />;
  if (existing === null) {
    return (
      <>
        <ScreenHeader title={nl.form.editTitle} onBack={goBack} />
        <p className="p-6 text-center text-slate-500">{nl.closet.notFound}</p>
      </>
    );
  }
  return <ItemForm item={existing} onDone={goBack} />;
}

function ItemForm({ item, onDone }: { item?: TextileItem; onDone: () => void }) {
  const [form, setForm] = useState<FormState>(item ? toFormState(item) : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  // New items get a suggested interval from their category until the user
  // picks one themselves.
  const [intervalTouched, setIntervalTouched] = useState(item !== undefined);

  // SPEC.md §8.4: a scan is a proposal, and so is copying settings from
  // another item. Fields they filled are marked with where they came from,
  // until the user changes them.
  const [marks, setMarks] = useState<ReadonlyMap<string, FieldMark>>(new Map());
  // Copied from another item; `before` makes the copy undoable.
  const [copy, setCopy] = useState<{
    sourceName: string;
    before: { form: FormState; marks: ReadonlyMap<string, FieldMark> };
  }>();
  // `model` is shown with the proposal and never stored on the item.
  const [scan, setScan] = useState<{
    confidence: ScanSuggestion['confidence'];
    labelPhoto: ArrayBuffer;
    count: number;
    model: string;
  }>();

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((f) => ({ ...f, [key]: value }));
    setMarks((m) => {
      if (!m.has(key)) return m;
      const next = new Map(m);
      next.delete(key);
      return next;
    });
  };
  const markOf = (key: ScannableKey | 'category') => marks.get(key);

  // "Instellingen overnemen van…": overwrites the copied fields. The picker
  // says so beforehand, and the result can be undone.
  function applyCopy(source: TextileItem) {
    const fields = copySettings(source);
    setCopy({ sourceName: source.name, before: { form, marks } });
    setForm((f) => ({
      ...f,
      ...fields,
      brand: fields.brand ?? '',
      material: fields.material ?? '',
      // The category may change; the refresh rhythm follows the same app logic
      // as choosing the category by hand. The source's rhythm is not copied.
      refreshIntervalDays: intervalAfterCategoryChange(fields.category, f.refreshIntervalDays, intervalTouched),
    }));
    setMarks((m) => {
      const next = new Map(m);
      for (const key of COPIED_FIELDS) next.set(key, 'copy');
      return next;
    });
  }

  function undoCopy() {
    if (!copy) return;
    setForm(copy.before.form);
    setMarks(copy.before.marks);
    setCopy(undefined);
  }

  function applyScan(suggestion: ScanSuggestion, labelPhoto: ArrayBuffer, model: string) {
    const { name, ...fields } = suggestion.fields;
    // The suggested name only fills an empty name field: a name the user typed
    // is better than a suggestion, also on a second scan.
    const applyName = name !== undefined && !form.name.trim();
    setForm((f) => ({
      ...f,
      ...fields,
      name: applyName ? name : f.name,
      brand: fields.brand ?? f.brand,
      material: fields.material ?? f.material,
      notes: fields.notes ?? f.notes,
      // A suggested category brings its usual refresh rhythm, through the same
      // app logic as choosing the category by hand; never from the AI.
      refreshIntervalDays: fields.category
        ? intervalAfterCategoryChange(fields.category, f.refreshIntervalDays, intervalTouched)
        : f.refreshIntervalDays,
      // A new scan replaces the label photo to keep, and starts unchecked.
      labelPhoto: undefined,
    }));
    const filled = VISIBLE_SCAN_FIELDS.filter((key) => (key === 'name' ? applyName : key in fields));
    setMarks(new Map(filled.map((key) => [key, 'scan'])));
    setScan({ confidence: suggestion.confidence, labelPhoto, count: filled.length, model });
  }
  const missing = missingFields(form);
  const now = useNow();

  function setCategory(category: Category) {
    setForm((f) => ({
      ...f,
      category,
      refreshIntervalDays: intervalAfterCategoryChange(category, f.refreshIntervalDays, intervalTouched),
    }));
  }

  function setRefreshInterval(days: number | undefined) {
    setIntervalTouched(true);
    set('refreshIntervalDays', days);
  }

  // Keep the exact stored time when the date was not changed.
  const lastWashedAt =
    item && form.lastWashedDate === toDateInput(item.lastWashedAt)
      ? item.lastWashedAt
      : fromDateInput(form.lastWashedDate);

  async function save() {
    // SPEC.md §7.3: ask for persistent storage when saving, inside the tap.
    // Asking again on later saves is harmless and gives a denied request
    // another chance.
    void requestPersistence();
    const { category, colorGroup, maxTempC, fabricClass } = form;
    if (!category || !colorGroup || maxTempC === undefined || !fabricClass || missing.length) return;
    const fields: ItemFields = {
      photo: form.photo,
      name: form.name.trim(),
      brand: optionalText(form.brand),
      category,
      colorGroup,
      maxTempC,
      fabricClass,
      washSeparately: form.washSeparately,
      bleachAllowed: form.bleachAllowed,
      ironMaxDots: form.ironMaxDots,
      tumbleDryAllowed: form.tumbleDryAllowed,
      material: optionalText(form.material),
      notes: optionalText(form.notes),
      labelPhoto: form.labelPhoto,
      // Safety net: never store a rhythm on a category that may not have one.
      refreshIntervalDays: allowedRefreshInterval(category, form.refreshIntervalDays),
      wearsBeforeWash: form.wearsBeforeWash,
      lastWashedAt,
    };
    setSaving(true);
    setSaveError(false);
    try {
      if (item) await updateItem(item.id, fields);
      else await createItem(fields);
      onDone();
    } catch (e) {
      console.error(e);
      setSaveError(true);
      setSaving(false);
    }
  }

  return (
    <>
      <ScreenHeader title={item ? nl.form.editTitle : nl.form.newTitle} onBack={onDone} />

      <form
        className="mx-auto flex max-w-lg flex-col gap-6 px-4 pt-4 pb-40"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={nl.form.photo}>
          <PhotoInput photo={form.photo} onChange={(photo) => set('photo', photo)} />
        </Field>

        <LabelScanPanel scanned={scan !== undefined} itemPhoto={form.photo} onResult={applyScan} />

        <CopyFromPanel excludeId={item?.id} onPick={applyCopy} />

        {copy && (
          <div role="status" className="flex flex-col gap-3 rounded-xl bg-white p-4 text-sm">
            <p className="text-slate-700">{nl.copy.done(copy.sourceName)}</p>
            <button
              type="button"
              onClick={undoCopy}
              className="min-h-11 self-start rounded-lg bg-slate-100 px-4 font-semibold text-slate-800 active:bg-slate-200"
            >
              {nl.copy.undo}
            </button>
          </div>
        )}

        {scan && (
          <div role="status" className="flex flex-col gap-3 rounded-xl bg-white p-4 text-sm">
            <p className="text-slate-700">
              {nl.scan.filled(scan.count)}{' '}
              <span className="text-xs text-slate-400">{nl.scan.scannedWith(modelName(scan.model))}</span>
            </p>
            {scan.confidence === 'low' && (
              <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-amber-900">{nl.scan.lowConfidence}</p>
            )}
            <label className="flex cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                checked={form.labelPhoto !== undefined}
                onChange={(e) => set('labelPhoto', e.target.checked ? scan.labelPhoto : undefined)}
                className="size-6 shrink-0 accent-sky-700"
              />
              <span>{nl.scan.keepLabelPhoto}</span>
            </label>
          </div>
        )}

        {!scan && form.labelPhoto && (
          <Field label={nl.scan.labelPhoto}>
            <div className="flex items-center gap-4">
              <Thumbnail photo={form.labelPhoto} className="size-20" />
              <button type="button" onClick={() => set('labelPhoto', undefined)} className="text-sm text-red-700">
                {nl.scan.removeLabelPhoto}
              </button>
            </div>
          </Field>
        )}

        <Field label={nl.form.name} mark={markOf('name')}>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            onKeyDown={blurOnEnter}
            placeholder={nl.form.namePlaceholder}
            className={inputClass}
            enterKeyHint="done"
          />
        </Field>

        <Field label={nl.form.brand} mark={markOf('brand')}>
          <input
            value={form.brand}
            onChange={(e) => set('brand', e.target.value)}
            onKeyDown={blurOnEnter}
            className={inputClass}
          />
        </Field>

        <Field label={nl.form.category} mark={markOf('category')}>
          <ChoiceChips
            label={nl.form.category}
            options={CATEGORIES.map((c) => ({ value: c, label: categoryLabels[c] }))}
            value={form.category}
            onChange={setCategory}
          />
        </Field>

        <Field label={nl.form.colorGroup} mark={markOf('colorGroup')}>
          <ChoiceChips
            label={nl.form.colorGroup}
            options={COLOR_GROUPS.map((c) => ({
              value: c,
              label: (
                <>
                  <ColorSwatch colorGroup={c} />
                  {colorGroupLabels[c]}
                </>
              ),
            }))}
            value={form.colorGroup}
            onChange={(v) => set('colorGroup', v)}
          />
        </Field>

        <Field label={nl.form.maxTemp} hint={nl.form.maxTempHint} mark={markOf('maxTempC')}>
          <ChoiceChips
            label={nl.form.maxTemp}
            options={[
              ...MAX_TEMPS.map((t) => ({ value: t, label: `${t} °C` })),
              { value: null, label: nl.form.noMachine },
            ]}
            value={form.maxTempC}
            onChange={(v) => set('maxTempC', v)}
          />
        </Field>

        <Field label={nl.form.fabricClass} hint={nl.form.fabricClassHint} mark={markOf('fabricClass')}>
          <ChoiceChips
            label={nl.form.fabricClass}
            options={FABRIC_CLASSES.map((c) => ({ value: c, label: fabricClassLabels[c] }))}
            value={form.fabricClass}
            onChange={(v) => set('fabricClass', v)}
          />
        </Field>

        <div className="flex flex-col gap-4 rounded-xl bg-white p-4">
          <Toggle
            label={nl.form.washSeparately}
            hint={nl.form.washSeparatelyHint}
            checked={form.washSeparately}
            onChange={(v) => set('washSeparately', v)}
            mark={markOf('washSeparately')}
          />
          <Toggle
            label={nl.form.bleachAllowed}
            checked={form.bleachAllowed}
            onChange={(v) => set('bleachAllowed', v)}
            mark={markOf('bleachAllowed')}
          />
        </div>

        <Field label={nl.form.iron} mark={markOf('ironMaxDots')}>
          <ChoiceChips
            label={nl.form.iron}
            options={IRON_OPTIONS}
            value={form.ironMaxDots}
            onChange={(v) => set('ironMaxDots', v)}
          />
        </Field>

        {/* Only towels and bedding have a refresh rhythm (REFRESH_CATEGORIES). */}
        {form.category && allowsRefreshInterval(form.category) && (
          <Field label={nl.form.refreshInterval} hint={nl.form.refreshIntervalHint}>
            <ChoiceChips
              label={nl.form.refreshInterval}
              options={[
                { value: undefined, label: nl.form.refreshNone },
                ...REFRESH_PRESETS.map((d) => ({ value: d, label: nl.form.refreshDays(d) })),
              ]}
              value={form.refreshIntervalDays}
              onChange={setRefreshInterval}
            />
            {form.refreshIntervalDays !== undefined && (
              <label className="flex items-center gap-2">
                {nl.form.refreshEvery}
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={365}
                  onKeyDown={blurOnEnter}
                  value={form.refreshIntervalDays}
                  onChange={(e) => {
                    const days = Math.round(Number(e.target.value));
                    if (days >= 1 && days <= 365) setRefreshInterval(days);
                  }}
                  className={`${inputClass} w-20 text-center`}
                />
                {nl.form.refreshEveryUnit}
              </label>
            )}
          </Field>
        )}

        {form.refreshIntervalDays !== undefined && (
          <Field label={nl.form.lastRefreshed} hint={nl.form.lastRefreshedHint}>
            <input
              type="date"
              value={form.lastWashedDate}
              max={toDateInput(now)}
              onChange={(e) => set('lastWashedDate', e.target.value)}
              className={inputClass}
            />
          </Field>
        )}

        <Field label={nl.form.autoBasket} hint={autoBasketHint(form.category)}>
          <ChoiceChips
            label={nl.form.autoBasket}
            options={[
              { value: undefined, label: nl.form.autoBasketDefault },
              { value: 0, label: nl.form.autoBasketOff },
              ...[1, 2, 3].map((n) => ({ value: n, label: nl.form.autoBasketAfter(n) })),
            ]}
            value={form.wearsBeforeWash}
            onChange={(v) => set('wearsBeforeWash', v)}
          />
          {form.wearsBeforeWash !== undefined && form.wearsBeforeWash > 0 && (
            <label className="flex items-center gap-2">
              {nl.form.autoBasketAfterPrefix}
              <input
                type="number"
                inputMode="numeric"
                min={1}
                max={30}
                value={form.wearsBeforeWash}
                onKeyDown={blurOnEnter}
                onChange={(e) => {
                  const n = Math.round(Number(e.target.value));
                  if (n >= 1 && n <= 30) set('wearsBeforeWash', n);
                }}
                className={`${inputClass} w-20 text-center`}
              />
              {nl.form.autoBasketAfterSuffix}
            </label>
          )}
        </Field>

        <Field label={nl.form.material} mark={markOf('material')}>
          <input
            value={form.material}
            onChange={(e) => set('material', e.target.value)}
            onKeyDown={blurOnEnter}
            placeholder={nl.form.materialPlaceholder}
            className={inputClass}
          />
        </Field>

        <Field label={nl.form.notes} mark={markOf('notes')}>
          <textarea
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            rows={3}
            className={`${inputClass} py-2`}
          />
        </Field>

        <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur">
          <div className="mx-auto max-w-lg">
            {missing.length > 0 && (
              <p className="mb-2 text-sm text-slate-500">
                {nl.form.required} {missing.join(', ')}
              </p>
            )}
            {saveError && <p className="mb-2 text-sm text-red-700">{nl.form.saveError}</p>}
            <button
              type="submit"
              disabled={missing.length > 0 || saving}
              className="min-h-12 w-full rounded-xl bg-sky-700 font-semibold text-white active:bg-sky-800 disabled:bg-slate-300"
            >
              {saving ? nl.form.saving : nl.form.save}
            </button>
          </div>
        </div>
      </form>

    </>
  );
}

const REFRESH_PRESETS = [4, 7, 14];

// The category default shown under the field, so "Standaard" is not a guess.
function autoBasketHint(category: Category | undefined): string {
  if (!category) return nl.form.autoBasketHintNoCategory;
  const n = defaultWearsBeforeWash(category);
  return n === undefined
    ? nl.form.autoBasketHintNone(categoryLabels[category])
    : nl.form.autoBasketHintDefault(categoryLabels[category], n);
}

const IRON_OPTIONS: Choice<TextileItem['ironMaxDots']>[] = [
  { value: null, label: nl.form.ironUnknown },
  { value: 0, label: nl.form.ironNo },
  { value: 1, label: '•' },
  { value: 2, label: '••' },
  { value: 3, label: '•••' },
];

const inputClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base';

type FieldMark = 'scan' | 'copy';

// Where a proposed value came from: the label scan or another item.
function Mark({ kind }: { kind: FieldMark }) {
  return (
    <span className="rounded-full bg-sky-100 px-2 py-0.5 text-xs font-semibold text-sky-800">
      {kind === 'scan' ? nl.scan.fromScan : nl.copy.fromCopy}
    </span>
  );
}

function Field({
  label,
  hint,
  mark,
  children,
}: {
  label: string;
  hint?: string;
  mark?: FieldMark;
  children: ReactNode;
}) {
  return (
    <div className={`flex flex-col gap-2 ${mark ? '-ml-3 border-l-4 border-sky-400 pl-2' : ''}`}>
      <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
        {label}
        {mark && <Mark kind={mark} />}
      </span>
      {children}
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
  mark,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  mark?: FieldMark;
}) {
  return (
    <label className={`flex cursor-pointer items-start gap-3 ${mark ? '-ml-3 border-l-4 border-sky-400 pl-2' : ''}`}>
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-6 shrink-0 accent-sky-700"
      />
      <span className="flex flex-col gap-1">
        <span className="flex items-center gap-2 font-medium">
          {label}
          {mark && <Mark kind={mark} />}
        </span>
        {hint && <span className="text-sm text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}
