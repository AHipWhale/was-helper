import { useEffect, useState, type ReactNode } from 'react';
import { useParams } from 'react-router';
import { ChoiceChips } from '../components/ChoiceChips';
import { ColorSwatch } from '../components/ColorSwatch';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { MultiChips } from '../components/MultiChips';
import { blurOnEnter } from '../components/keyboard';
import { ScreenHeader } from '../components/ScreenHeader';
import { db } from '../db';
import { useGoBack } from '../hooks/useGoBack';
import { colorGroupLabels, fabricClassLabels, nl } from '../i18n/nl';
import { PROGRAM_TEMPS, programProblems, type ProgramFields } from '../lib/programs';
import { createProgram, deleteProgram, updateProgram } from '../programs';
import { COLOR_GROUPS, FABRIC_CLASSES, type ColorGroup, type FabricClass, type WashProgram } from '../types';

interface FormState {
  name: string;
  fabricClass: FabricClass;
  tempOptions: number[];
  maxSpinRpm: string;
  durationMin: string;
  note: string;
  preferredColorGroups: ColorGroup[];
}

const EMPTY_FORM: FormState = {
  name: '',
  fabricClass: 'cotton',
  tempOptions: [],
  maxSpinRpm: '',
  durationMin: '',
  note: '',
  preferredColorGroups: [],
};

function toFormState(program: WashProgram): FormState {
  return {
    name: program.name,
    fabricClass: program.fabricClass,
    tempOptions: program.tempOptions,
    maxSpinRpm: program.maxSpinRpm?.toString() ?? '',
    durationMin: program.durationMin?.toString() ?? '',
    note: program.note ?? '',
    preferredColorGroups: program.preferredColorGroups ?? [],
  };
}

const optionalNumber = (value: string) => {
  const n = Math.round(Number(value));
  return value.trim() && n > 0 ? n : undefined;
};

export function ProgramFormScreen() {
  const { id } = useParams();
  const goBack = useGoBack();
  // undefined = loading, null = not found
  const [existing, setExisting] = useState<WashProgram | null>();

  useEffect(() => {
    if (!id) return;
    db.programs.get(id).then((program) => setExisting(program ?? null));
  }, [id]);

  if (!id) return <ProgramForm onDone={goBack} />;
  if (existing === undefined) return <ScreenHeader title={nl.program.editTitle} onBack={goBack} />;
  if (existing === null) {
    return (
      <>
        <ScreenHeader title={nl.program.editTitle} onBack={goBack} />
        <p className="p-6 text-center text-slate-500">{nl.program.notFound}</p>
      </>
    );
  }
  return <ProgramForm program={existing} onDone={goBack} />;
}

function ProgramForm({ program, onDone }: { program?: WashProgram; onDone: () => void }) {
  const [form, setForm] = useState<FormState>(program ? toFormState(program) : EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));
  const problems = programProblems(form);

  async function save() {
    if (problems.length) return;
    const fields: ProgramFields = {
      name: form.name.trim(),
      fabricClass: form.fabricClass,
      tempOptions: form.tempOptions,
      maxSpinRpm: optionalNumber(form.maxSpinRpm),
      durationMin: optionalNumber(form.durationMin),
      note: form.note.trim() || undefined,
      preferredColorGroups: form.preferredColorGroups.length ? form.preferredColorGroups : undefined,
    };
    setSaving(true);
    setSaveError(false);
    try {
      if (program) await updateProgram(program.id, fields);
      else await createProgram(fields);
      onDone();
    } catch (e) {
      console.error(e);
      setSaveError(true);
      setSaving(false);
    }
  }

  async function remove() {
    if (!program) return;
    await deleteProgram(program.id);
    onDone();
  }

  return (
    <>
      <ScreenHeader title={program ? nl.program.editTitle : nl.program.newTitle} onBack={onDone} />
      <form
        className="mx-auto flex max-w-lg flex-col gap-6 px-4 pt-4 pb-40"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <Field label={nl.program.name} hint={nl.program.nameHint}>
          <input
            value={form.name}
            onChange={(e) => set('name', e.target.value)}
            onKeyDown={blurOnEnter}
            placeholder={nl.program.namePlaceholder}
            className={inputClass}
            enterKeyHint="done"
          />
        </Field>

        <Field label={nl.program.fabricClass} hint={nl.program.fabricClassHint}>
          <ChoiceChips
            label={nl.program.fabricClass}
            options={FABRIC_CLASSES.map((c) => ({ value: c, label: fabricClassLabels[c] }))}
            value={form.fabricClass}
            onChange={(v) => set('fabricClass', v)}
          />
        </Field>

        <Field label={nl.program.temps} hint={nl.program.tempsHint}>
          <MultiChips
            label={nl.program.temps}
            options={PROGRAM_TEMPS.map((t) => ({ value: t as number, label: nl.program.temp(t) }))}
            values={form.tempOptions}
            onChange={(v) => set('tempOptions', v)}
          />
        </Field>

        <div className="grid grid-cols-2 gap-4">
          <Field label={nl.program.spin}>
            <NumberInput value={form.maxSpinRpm} onChange={(v) => set('maxSpinRpm', v)} unit={nl.program.spinUnit} />
          </Field>
          <Field label={nl.program.duration}>
            <NumberInput value={form.durationMin} onChange={(v) => set('durationMin', v)} unit={nl.program.durationUnit} />
          </Field>
        </div>

        <Field label={nl.program.note}>
          <input
            value={form.note}
            onChange={(e) => set('note', e.target.value)}
            onKeyDown={blurOnEnter}
            className={inputClass}
          />
        </Field>

        <Field label={nl.program.colorGroups} hint={nl.program.colorGroupsHint}>
          <MultiChips
            label={nl.program.colorGroups}
            options={COLOR_GROUPS.map((c) => ({
              value: c,
              label: (
                <>
                  <ColorSwatch colorGroup={c} />
                  {colorGroupLabels[c]}
                </>
              ),
            }))}
            values={form.preferredColorGroups}
            onChange={(v) => set('preferredColorGroups', v)}
          />
        </Field>

        {program && (
          <button
            type="button"
            onClick={() => setConfirmDelete(true)}
            className="min-h-12 rounded-xl border border-red-200 bg-white font-semibold text-red-700 active:bg-red-50"
          >
            {nl.program.delete}
          </button>
        )}

        <div className="fixed inset-x-0 bottom-0 border-t border-slate-200 bg-white/95 px-4 pt-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] backdrop-blur">
          <div className="mx-auto max-w-lg">
            {problems.length > 0 && (
              <p className="mb-2 text-sm text-slate-500">
                {nl.program.required} {problems.map((p) => nl.program.problems[p]).join(', ')}
              </p>
            )}
            {saveError && <p className="mb-2 text-sm text-red-700">{nl.program.saveError}</p>}
            <button
              type="submit"
              disabled={problems.length > 0 || saving}
              className="min-h-12 w-full rounded-xl bg-sky-700 font-semibold text-white active:bg-sky-800 disabled:bg-slate-300"
            >
              {nl.program.save}
            </button>
          </div>
        </div>
      </form>

      {confirmDelete && program && (
        <ConfirmDialog
          title={nl.program.deleteConfirm(program.name)}
          body={nl.program.deleteConfirmBody}
          confirmLabel={nl.program.delete}
          onConfirm={() => void remove()}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  );
}

const inputClass = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base';

function NumberInput({ value, onChange, unit }: { value: string; onChange: (v: string) => void; unit: string }) {
  return (
    <label className="flex items-center gap-2">
      <input
        type="number"
        inputMode="numeric"
        min={1}
        onKeyDown={blurOnEnter}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={`${inputClass} min-w-0`}
      />
      <span className="shrink-0 text-sm text-slate-600">{unit}</span>
    </label>
  );
}

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-sm font-semibold text-slate-700">{label}</span>
      {children}
      {hint && <p className="text-sm text-slate-500">{hint}</p>}
    </div>
  );
}
