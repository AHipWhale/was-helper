import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULT_MODEL, KNOWN_MODELS, knownModel, normalizeModelName } from './geminiModels.ts';

test('the default model is one of the known models', () => {
  assert.ok(knownModel(DEFAULT_MODEL));
});

test('known models are Flash Lite (default) and Flash, with their free-tier limits', () => {
  assert.deepEqual(KNOWN_MODELS, [
    { id: 'gemini-3.5-flash-lite', freeTier: { requestsPerMinute: 15, requestsPerDay: 500 } },
    { id: 'gemini-3.8-flash', freeTier: { requestsPerMinute: 5, requestsPerDay: 20 } },
  ]);
});

test('every known model id is itself a valid model name', () => {
  for (const m of KNOWN_MODELS) assert.equal(normalizeModelName(m.id), m.id);
});

test('a typed model name is trimmed, lowercased and loses a pasted models/ prefix', () => {
  assert.equal(normalizeModelName('  Gemini-4.0-Flash-Preview-05-2027 '), 'gemini-4.0-flash-preview-05-2027');
  assert.equal(normalizeModelName('models/gemini-3.8-flash'), 'gemini-3.8-flash');
});

test('names that cannot be a model id are refused, since they end up in the URL', () => {
  for (const bad of ['', '   ', 'gemini 3.8 flash', 'gemini/../../keys', 'gemini-3.8-flash:generateContent', '-flash', 'gemini?key=x', 'a'.repeat(81)]) {
    assert.equal(normalizeModelName(bad), null, bad);
  }
});
