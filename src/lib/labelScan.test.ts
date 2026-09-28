import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  LABEL_SCAN_PROMPT,
  LABEL_SCAN_SCHEMA,
  buildScanRequest,
  classifyHttpError,
  interpretScanResponse,
} from './labelScan.ts';

// A generateContent response whose text is the given model output.
const reply = (output: unknown) => ({
  candidates: [{ content: { parts: [{ text: typeof output === 'string' ? output : JSON.stringify(output) }] }, finishReason: 'STOP' }],
});

const label = (overrides: Record<string, unknown> = {}) => ({
  maxTempC: 40,
  fabricClass: 'cotton',
  washSeparately: false,
  bleachAllowed: false,
  ironMaxDots: 2,
  tumbleDryAllowed: false,
  material: '98% katoen, 2% elastaan',
  notes: 'Wash dark colors separately. Made in Portugal',
  confidence: 'high',
  ...overrides,
});

// --- Request -----------------------------------------------------------------

test('the prompt carries the SPEC §8.3 instructions literally', () => {
  for (const line of [
    'Lees zowel de ISO-symbolen als de tekst op het label.',
    'Het getal in het wasbaksymbool is de maximumtemperatuur.',
    'Eén punt in het strijkijzer is laag, twee gemiddeld, drie hoog.',
    'Een doorgestreept symbool is een verbod.',
    'Zet washSeparately alleen op true als het label om aparte behandeling van dit kledingstuk vraagt.',
    'De algemene zin "wash dark colors separately" gaat over sorteren op kleur en is géén reden voor true.',
    'Bij twijfel over een veld: null, en confidence op low.',
    'brand: het merk zoals het op het label staat, en null als er geen merknaam op het label te zien is. Raad geen merk op grond van de stijl van het label of van het kledingstuk; neem alleen over wat er letterlijk staat.',
  ]) {
    assert.ok(LABEL_SCAN_PROMPT.includes(line), line);
  }
});

test('the schema matches SPEC §8.2 one to one and requires every field', () => {
  const p = LABEL_SCAN_SCHEMA.properties;
  assert.deepEqual(Object.keys(p), [
    'maxTempC',
    'fabricClass',
    'washSeparately',
    'bleachAllowed',
    'ironMaxDots',
    'tumbleDryAllowed',
    'brand',
    'material',
    'notes',
    'confidence',
  ]);
  assert.deepEqual([p.brand.type, p.brand.nullable], ['STRING', true]);
  assert.deepEqual(LABEL_SCAN_SCHEMA.propertyOrdering, Object.keys(p));
  assert.deepEqual([p.maxTempC.type, p.maxTempC.nullable], ['INTEGER', true]);
  assert.deepEqual(p.fabricClass.enum, ['cotton', 'synthetic', 'delicate', 'wool', 'handwash']);
  assert.equal(p.washSeparately.type, 'BOOLEAN');
  assert.equal('nullable' in p.washSeparately, false);
  assert.deepEqual([p.tumbleDryAllowed.type, p.tumbleDryAllowed.nullable], ['BOOLEAN', true]);
  assert.deepEqual(p.confidence.enum, ['high', 'medium', 'low']);
  assert.deepEqual([...LABEL_SCAN_SCHEMA.required].sort(), Object.keys(p).sort());
});

test('the request sends the photo inline and asks for JSON by schema', () => {
  const body = buildScanRequest('QUJD');
  assert.deepEqual(body.contents[0].parts[0], { inlineData: { mimeType: 'image/jpeg', data: 'QUJD' } });
  assert.equal(body.generationConfig.responseMimeType, 'application/json');
  assert.equal(body.generationConfig.responseSchema, LABEL_SCAN_SCHEMA);
});

// --- Response ----------------------------------------------------------------

test('a clear label becomes a suggestion with every read field', () => {
  assert.deepEqual(interpretScanResponse(reply(label())), {
    ok: true,
    suggestion: {
      confidence: 'high',
      fields: {
        maxTempC: 40,
        fabricClass: 'cotton',
        washSeparately: false,
        bleachAllowed: false,
        ironMaxDots: 2,
        tumbleDryAllowed: false,
        material: '98% katoen, 2% elastaan',
        notes: 'Wash dark colors separately. Made in Portugal',
      },
    },
  });
});

test('null fields are not filled in', () => {
  const r = interpretScanResponse(reply(label({ ironMaxDots: null, tumbleDryAllowed: null, material: null, notes: '  ' })));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal('ironMaxDots' in r.suggestion.fields, false);
  assert.equal('tumbleDryAllowed' in r.suggestion.fields, false);
  assert.equal('material' in r.suggestion.fields, false);
  assert.equal('notes' in r.suggestion.fields, false);
});

test('a brand on the label is taken over, trimmed', () => {
  const r = interpretScanResponse(reply(label({ brand: '  Uniqlo ' })));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.suggestion.fields.brand, 'Uniqlo');
});

test('a null or empty brand does not fill the field', () => {
  for (const brand of [null, '', '   ']) {
    const r = interpretScanResponse(reply(label({ brand })));
    assert.ok(r.ok);
    if (r.ok) assert.equal('brand' in r.suggestion.fields, false, JSON.stringify(brand));
  }
});

test('a response with only a brand is still an unreadable photo', () => {
  const onlyBrand = label({
    brand: 'Uniqlo',
    maxTempC: null,
    ironMaxDots: null,
    tumbleDryAllowed: null,
    material: null,
    notes: null,
    confidence: 'low',
  });
  assert.deepEqual(interpretScanResponse(reply(onlyBrand)), { ok: false, failure: 'unreadable' });
});

test('a temperature that is not on a label is not filled in and lowers confidence', () => {
  const r = interpretScanResponse(reply(label({ maxTempC: 50 })));
  assert.ok(r.ok);
  if (!r.ok) return;
  assert.equal('maxTempC' in r.suggestion.fields, false);
  assert.equal(r.suggestion.confidence, 'low');
});

test('an iron value outside 0..3 is not filled in and lowers confidence', () => {
  const r = interpretScanResponse(reply(label({ ironMaxDots: 4 })));
  assert.ok(r.ok && !('ironMaxDots' in r.suggestion.fields) && r.suggestion.confidence === 'low');
});

test('null temperature with a handwash label means "not in the machine"', () => {
  const r = interpretScanResponse(reply(label({ maxTempC: null, fabricClass: 'handwash', confidence: 'medium' })));
  assert.ok(r.ok);
  if (r.ok) assert.equal(r.suggestion.fields.maxTempC, null);
});

test('null temperature otherwise means "not sure" and leaves the field to the user', () => {
  for (const overrides of [
    { maxTempC: null, fabricClass: 'cotton' },
    { maxTempC: null, fabricClass: 'handwash', confidence: 'low' },
  ]) {
    const r = interpretScanResponse(reply(label(overrides)));
    assert.ok(r.ok);
    if (r.ok) assert.equal('maxTempC' in r.suggestion.fields, false, JSON.stringify(overrides));
  }
});

test('washSeparately is passed on as the model read it; the form shows it for review', () => {
  const r = interpretScanResponse(reply(label({ washSeparately: true, notes: 'Wash separately before first use' })));
  assert.ok(r.ok && r.suggestion.fields.washSeparately === true);
});

test('a missing or unknown confidence counts as low', () => {
  const r = interpretScanResponse(reply(label({ confidence: 'very' })));
  assert.ok(r.ok && r.suggestion.confidence === 'low');
});

test('nothing read and low confidence means an unreadable photo', () => {
  const blurry = label({ maxTempC: null, ironMaxDots: null, tumbleDryAllowed: null, material: null, notes: null, confidence: 'low' });
  assert.deepEqual(interpretScanResponse(reply(blurry)), { ok: false, failure: 'unreadable' });
});

test('a blocked prompt or an empty answer means an unreadable photo', () => {
  assert.deepEqual(interpretScanResponse({ promptFeedback: { blockReason: 'OTHER' } }), { ok: false, failure: 'unreadable' });
  assert.deepEqual(interpretScanResponse({ candidates: [] }), { ok: false, failure: 'unreadable' });
  assert.deepEqual(interpretScanResponse({}), { ok: false, failure: 'unreadable' });
});

test('output that is not a JSON object is unexpected, never parsed as free text', () => {
  assert.deepEqual(interpretScanResponse(reply('Het label zegt 40 graden.')), { ok: false, failure: 'unexpected' });
  assert.deepEqual(interpretScanResponse(reply('[1,2]')), { ok: false, failure: 'unexpected' });
});

// --- HTTP errors ---------------------------------------------------------------

test('HTTP errors map to their own failure kinds', () => {
  const invalidKeyBody = {
    error: {
      code: 400,
      message: 'API key not valid. Please pass a valid API key.',
      status: 'INVALID_ARGUMENT',
      details: [{ '@type': 'type.googleapis.com/google.rpc.ErrorInfo', reason: 'API_KEY_INVALID' }],
    },
  };
  assert.equal(classifyHttpError(400, invalidKeyBody), 'invalidKey');
  assert.equal(classifyHttpError(403, { error: { status: 'PERMISSION_DENIED' } }), 'invalidKey');
  assert.equal(classifyHttpError(401, null), 'invalidKey');
  assert.equal(classifyHttpError(429, { error: { status: 'RESOURCE_EXHAUSTED' } }), 'quota');
  assert.equal(classifyHttpError(400, { error: { message: 'Unable to process input image.' } }), 'unreadable');
  assert.equal(classifyHttpError(404, { error: { status: 'NOT_FOUND' } }), 'modelNotFound');
  assert.equal(
    classifyHttpError(400, { error: { status: 'INVALID_ARGUMENT', message: 'unexpected model name format' } }),
    'modelNotFound',
  );
  assert.equal(
    classifyHttpError(400, { error: { message: 'models/gemini-9-flash is not supported for generateContent.' } }),
    'modelNotFound',
  );
  assert.equal(classifyHttpError(503, null), 'unavailable');
  assert.equal(classifyHttpError(418, 'teapot'), 'unexpected');
});
