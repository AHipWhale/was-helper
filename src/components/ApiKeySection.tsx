import { useState } from 'react';
import { getApiKey, getModel, removeApiKey, setApiKey, setModel } from '../apiKey';
import { GeminiError, testApiKey } from '../gemini';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { modelName, nl, scanFailureText } from '../i18n/nl';
import { KNOWN_MODELS, LIMITS_AS_OF, knownModel, normalizeModelName } from '../lib/geminiModels';

type Message = { tone: 'ok' | 'error'; text: string };

// The only place in the app that asks for the API key (SPEC.md §8.1).
export function ApiKeySection() {
  // undefined while loading. The key itself is never rendered.
  const hasKey = useLiveQuery(() => getApiKey().then((key) => key !== undefined));
  const model = useLiveQuery(() => getModel());
  const [draft, setDraft] = useState('');
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<Message>();

  async function save() {
    if (!draft.trim()) return;
    await setApiKey(draft);
    setDraft('');
    setMessage({ tone: 'ok', text: nl.ai.saved });
  }

  // Tests the key with the chosen model, so a wrong model name shows up too.
  async function test() {
    const [key, chosen] = await Promise.all([getApiKey(), getModel()]);
    if (!key) return;
    setTesting(true);
    setMessage(undefined);
    try {
      await testApiKey(key, chosen);
      setMessage({ tone: 'ok', text: nl.ai.testOk(modelName(chosen)) });
    } catch (error) {
      const failure = error instanceof GeminiError ? error.failure : 'unexpected';
      setMessage({ tone: 'error', text: scanFailureText(failure, chosen) });
    } finally {
      setTesting(false);
    }
  }

  async function remove() {
    await removeApiKey();
    setMessage({ tone: 'ok', text: nl.ai.removed });
  }

  return (
    <section className="flex flex-col gap-3">
      <div>
        <h2 className="text-lg font-semibold">{nl.ai.title}</h2>
        <p className="text-sm text-slate-500">{nl.ai.body}</p>
      </div>
      <ul className="list-disc pl-5 text-sm text-slate-600">
        {nl.ai.facts.map((fact) => (
          <li key={fact}>{fact}</li>
        ))}
        <li>{nl.ai.sharedOrigin(location.host)}</li>
      </ul>
      <p className="text-sm text-slate-600">{nl.ai.getKey}</p>

      {hasKey && <p className="font-medium">{nl.ai.keySet}</p>}

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
      >
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-slate-700">{nl.ai.keyLabel}</span>
          <input
            type="password"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={nl.ai.keyPlaceholder}
            autoComplete="off"
            autoCapitalize="off"
            autoCorrect="off"
            spellCheck={false}
            className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
          />
        </label>
        <button
          type="submit"
          disabled={!draft.trim()}
          className="min-h-12 rounded-xl bg-sky-700 font-semibold text-white active:bg-sky-800 disabled:bg-slate-300"
        >
          {nl.ai.save}
        </button>
      </form>

      {hasKey && (
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => void test()}
            disabled={testing}
            className="min-h-12 rounded-xl border border-sky-700 bg-white font-semibold text-sky-700 active:bg-sky-50 disabled:opacity-60"
          >
            {testing ? nl.ai.testing : nl.ai.test}
          </button>
          <button
            type="button"
            onClick={() => void remove()}
            className="min-h-12 rounded-xl border border-red-200 bg-white font-semibold text-red-700 active:bg-red-50"
          >
            {nl.ai.remove}
          </button>
        </div>
      )}

      {message && (
        <p
          role={message.tone === 'error' ? 'alert' : 'status'}
          className={`rounded-lg p-3 text-sm ${
            message.tone === 'error' ? 'border border-red-200 bg-red-50 text-red-800' : 'bg-emerald-50 text-emerald-800'
          }`}
        >
          {message.text}
        </p>
      )}

      {model && <ModelChoice model={model} onSaved={(text) => setMessage({ tone: 'ok', text })} />}
    </section>
  );
}

// Two known models plus a free field for any other model name, so the app
// keeps working when Google retires or releases a model.
function ModelChoice({ model, onSaved }: { model: string; onSaved: (text: string) => void }) {
  const isKnown = knownModel(model) !== undefined;
  const [customOpen, setCustomOpen] = useState(!isKnown);
  const [custom, setCustom] = useState(isKnown ? '' : model);
  const [invalid, setInvalid] = useState(false);

  async function choose(id: string) {
    setCustomOpen(false);
    setInvalid(false);
    await setModel(id);
  }

  async function saveCustom() {
    const name = normalizeModelName(custom);
    setInvalid(name === null);
    if (!name) return;
    setCustom(name);
    await setModel(name);
    onSaved(nl.ai.modelSaved(name));
  }

  const optionClass = (selected: boolean) =>
    `flex cursor-pointer items-start gap-3 rounded-xl border p-3 ${
      selected ? 'border-sky-700 bg-sky-50' : 'border-slate-300 bg-white'
    }`;

  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 text-sm font-semibold text-slate-700">{nl.ai.modelTitle}</legend>

      {KNOWN_MODELS.map((m) => {
        const text = nl.ai.models[m.id];
        const selected = !customOpen && model === m.id;
        return (
          <label key={m.id} className={optionClass(selected)}>
            <input
              type="radio"
              name="gemini-model"
              checked={selected}
              onChange={() => void choose(m.id)}
              className="mt-1 size-5 shrink-0 accent-sky-700"
            />
            <span className="flex flex-col gap-0.5 text-sm">
              <span className="font-semibold">{text?.name ?? m.id}</span>
              {text && <span className="text-slate-600">{text.description}</span>}
              <span className="text-slate-500">
                {nl.ai.limits(m.freeTier.requestsPerMinute, m.freeTier.requestsPerDay)}
              </span>
            </span>
          </label>
        );
      })}

      <label className={optionClass(customOpen)}>
        <input
          type="radio"
          name="gemini-model"
          checked={customOpen}
          onChange={() => setCustomOpen(true)}
          className="mt-1 size-5 shrink-0 accent-sky-700"
        />
        <span className="flex flex-1 flex-col gap-2 text-sm">
          <span className="font-semibold">{nl.ai.customModel}</span>
          <span className="text-slate-600">{nl.ai.customModelHint}</span>
          {customOpen && (
            <span className="flex flex-col gap-2">
              <input
                value={custom}
                onChange={(e) => {
                  setCustom(e.target.value);
                  setInvalid(false);
                }}
                placeholder={nl.ai.customModelPlaceholder}
                autoComplete="off"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-base"
              />
              {invalid && <span className="text-red-800">{nl.ai.customModelInvalid}</span>}
              <button
                type="button"
                onClick={() => void saveCustom()}
                disabled={!custom.trim()}
                className="min-h-11 rounded-lg bg-sky-700 px-4 font-semibold text-white active:bg-sky-800 disabled:bg-slate-300"
              >
                {nl.ai.customModelSave}
              </button>
            </span>
          )}
        </span>
      </label>

      <p className="text-sm text-slate-600">{nl.ai.modelWhyDefault}</p>
      <p className="text-xs text-slate-500">
        {nl.ai.limitsNote(LIMITS_AS_OF)}{' '}
        <a href="https://aistudio.google.com/" target="_blank" rel="noreferrer" className="text-sky-700 underline">
          {nl.ai.limitsLink}
        </a>
      </p>
    </fieldset>
  );
}
