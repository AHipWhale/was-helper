import { useState } from 'react';
import { getApiKey, removeApiKey, setApiKey } from '../apiKey';
import { GeminiError, testApiKey } from '../gemini';
import { GEMINI_MODEL } from '../geminiModel';
import { useLiveQuery } from '../hooks/useLiveQuery';
import { nl, scanFailureText } from '../i18n/nl';

type Message = { tone: 'ok' | 'error'; text: string };

// The only place in the app that asks for the API key (SPEC.md §8.1).
export function ApiKeySection() {
  // undefined while loading. The key itself is never rendered.
  const hasKey = useLiveQuery(() => getApiKey().then((key) => key !== undefined));
  const [draft, setDraft] = useState('');
  const [testing, setTesting] = useState(false);
  const [message, setMessage] = useState<Message>();

  async function save() {
    if (!draft.trim()) return;
    await setApiKey(draft);
    setDraft('');
    setMessage({ tone: 'ok', text: nl.ai.saved });
  }

  async function test() {
    const key = await getApiKey();
    if (!key) return;
    setTesting(true);
    setMessage(undefined);
    try {
      await testApiKey(key);
      setMessage({ tone: 'ok', text: nl.ai.testOk(GEMINI_MODEL) });
    } catch (error) {
      setMessage({ tone: 'error', text: scanFailureText(error instanceof GeminiError ? error.failure : 'unexpected') });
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

      <p className="text-xs text-slate-500">{nl.ai.model(GEMINI_MODEL)}</p>
    </section>
  );
}
