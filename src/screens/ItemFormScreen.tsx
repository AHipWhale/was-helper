import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { ChoiceChips, type Choice } from '../components/ChoiceChips';
import { ColorSwatch } from '../components/ColorSwatch';
import { PhotoInput } from '../components/PhotoInput';
import { ScreenHeader } from '../components/ScreenHeader';
import { db } from '../db';
import { useGoBack } from '../hooks/useGoBack';
import { useNow } from '../hooks/useNow';
import { requestPersistence } from '../storage';
import { categoryLabels, colorGroupLabels, fabricClassLabels, nl } from '../i18n/nl';
import { createItem, updateItem, type ItemFields } from '../items';
import { suggestedRefreshInterval } from '../lib/refresh';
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
  material: string;
  notes: string;
  refreshIntervalDays?: number;
  // Local date as YYYY-MM-DD, as used by <input type="date">; '' = unknown.
  lastWashedDate: string;
}

const EMPTY_FORM: FormState = {
  name: '',
  brand: '',
  washSeparately: false,
  bleachAllowed: false,
  ironMaxDots: null,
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
    material: item.material ?? '',
    notes: item.notes ?? '',
    refreshIntervalDays: item.refreshIntervalDays,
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

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) =>
    setForm((f) => ({ ...f, [key]: value }));
  const missing = missingFields(form);
  const now = useNow();

  function setCategory(category: Category) {
    setForm((f) => ({
      ...f,
      category,
      refreshIntervalDays: intervalTouched ? f.refreshIntervalDays : suggestedRefreshInterval(category),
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
      tumbleDryAllowed: item?.tumbleDryAllowed ?? null,
      material: optionalText(form.material),
      notes: optionalText(form.notes),
      refreshIntervalDays: form.refreshIntervalDays,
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

        <Field label={nl.form.name}>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            placeholder={nl.form.namePlaceholder}
            className={inputClass}
            enterKeyHint="done"
          />
        </Field>

        <Field label={nl.form.brand}>
          <input value={form.brand} onChange={(e) => set('brand', e.target.value)} className={inputClass} />
        </Field>

        <Field label={nl.form.category}>
          <ChoiceChips
            label={nl.form.category}
            options={CATEGORIES.map((c) => ({ value: c, label: categoryLabels[c] }))}
            value={form.category}
            onChange={setCategory}
          />
        </Field>

        <Field label={nl.form.colorGroup}>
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

        <Field label={nl.form.maxTemp} hint={nl.form.maxTempHint}>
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

        <Field label={nl.form.fabricClass} hint={nl.form.fabricClassHint}>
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
          />
          <Toggle
            label={nl.form.bleachAllowed}
            checked={form.bleachAllowed}
            onChange={(v) => set('bleachAllowed', v)}
          />
        </div>

        <Field label={nl.form.iron}>
          <ChoiceChips
            label={nl.form.iron}
            options={IRON_OPTIONS}
            value={form.ironMaxDots}
            onChange={(v) => set('ironMaxDots', v)}
          />
        </Field>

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

        <Field label={nl.form.material}>
          <input
            value={form.material}
            onChange={(e) => set('material', e.target.value)}
            placeholder={nl.form.materialPlaceholder}
            className={inputClass}
          />
        </Field>

        <Field label={nl.form.notes}>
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

const IRON_OPTIONS: Choice<TextileItem['ironMaxDots']>[] = [
  { value: null, label: nl.form.ironUnknown },
  { value: 0, label: nl.form.ironNo },
  { value: 1, label: '•' },
  { value: 2, label: '••' },
  { value: 3, label: '•••' },
];

const inputClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base';

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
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
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-3">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 size-6 shrink-0 accent-sky-700"
      />
      <span className="flex flex-col gap-1">
        <span className="font-medium">{label}</span>
        {hint && <span className="text-sm text-slate-500">{hint}</span>}
      </span>
    </label>
  );
}
