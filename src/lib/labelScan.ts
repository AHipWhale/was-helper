// Reading a care label photo with Gemini, see SPEC.md §8. Pure functions:
// building the request and interpreting the response. The network call lives
// in src/gemini.ts. The planner never uses AI; this is the only AI in the app.
//
// One request carries the label photo (required) and, when the item has one,
// the photo of the item itself (optional). The label gives the washing
// instructions; the item photo gives category, color group and a name.

import {
  CATEGORIES,
  COLOR_GROUPS,
  FABRIC_CLASSES,
  MAX_TEMPS,
  type Category,
  type ColorGroup,
  type FabricClass,
  type TextileItem,
} from '../types.ts';

const INTRO_WITH_ITEM_PHOTO = `Je krijgt twee afbeeldingen van een kledingstuk of van huishoudtextiel. Afbeelding 1 is het waslabel. Afbeelding 2 is een foto van het kledingstuk zelf. Vul het JSON-schema in.

Wat uit welke foto komt:
- Uit het waslabel (afbeelding 1) komen de wasinstructies: maxTempC, fabricClass, washSeparately, bleachAllowed, ironMaxDots, tumbleDryAllowed, brand, material en notes.
- Uit de kledingfoto (afbeelding 2) komen alleen category, colorGroup en name.
- Leid de wasinstructies nooit af uit de kledingfoto, en category, colorGroup en name nooit uit het label.`;

const INTRO_LABEL_ONLY = `Je krijgt één afbeelding: het waslabel van een kledingstuk of van huishoudtextiel. Er is geen foto van het kledingstuk zelf. Lees het label uit en vul het JSON-schema in. Zet category, colorGroup en name op null: die komen alleen uit een foto van het kledingstuk.`;

// The instructions from SPEC.md §8.3 are quoted literally. The field notes
// explain the schema from §8.2 to the model.
export const LABEL_INSTRUCTIONS = `Uit het waslabel.

Instructies:
- Lees zowel de ISO-symbolen als de tekst op het label.
- Het getal in het wasbaksymbool is de maximumtemperatuur.
- Eén punt in het strijkijzer is laag, twee gemiddeld, drie hoog.
- Een doorgestreept symbool is een verbod.
- Zet washSeparately alleen op true als het label om aparte behandeling van dit kledingstuk vraagt. De algemene zin "wash dark colors separately" gaat over sorteren op kleur en is géén reden voor true.
- Bij twijfel over een veld: null, en confidence op low.

Velden:
- maxTempC: het getal in de wastobbe, 30, 40, 60 of 95. null bij "niet machinewassen" (doorgestreepte tobbe of een hand in de tobbe).
- fabricClass: cotton (tobbe zonder streep), synthetic (één streep onder de tobbe), delicate (twee strepen), wool (wolsymbool of wolprogramma), handwash (hand in de tobbe).
- washSeparately: zie de instructie hierboven.
- bleachAllowed: true alleen als bleken toegestaan is (driehoek niet doorgestreept).
- ironMaxDots: het aantal punten in het strijkijzer (1, 2 of 3), 0 als het strijkijzer doorgestreept is, null als er geen strijksymbool is.
- tumbleDryAllowed: true als de droger toegestaan is, false als het droogtrommelsymbool doorgestreept is, null als het symbool ontbreekt.
- brand: het merk zoals het op het label staat, en null als er geen merknaam op het label te zien is. Raad geen merk op grond van de stijl van het label of van het kledingstuk; neem alleen over wat er letterlijk staat.
- material: de materiaalsamenstelling zoals op het label, bijvoorbeeld "98% katoen, 2% elastaan".
- notes: overige tekst op het label, letterlijk overgenomen.
- confidence: hoe zeker je bent van de uitlezing als geheel: high, medium of low.`;

export const ITEM_PHOTO_INSTRUCTIONS = `Uit de kledingfoto.

Velden:
- category: wat voor stuk het is. Precies één van: top (bovenstuk), bottom (broek of rok), dress (jurk), outerwear (jas), knitwear (trui of vest), underwear (ondergoed), socks (sokken), sportswear (sportkleding), towel (handdoek of theedoek), bedding (beddengoed), other (overig). Bij twijfel: other. Niet gokken.
- colorGroup: de wasgroep van de kleur. Precies één van: white (wit), light (lichte kleuren en pastels), dark (donkere kleuren zoals zwart, marineblauw en donkergrijs), red (rood en felle kleuren). Kleur op een foto wordt beïnvloed door het licht en de witbalans. Twijfel je tussen twee groepen, geef dan null en zet confidence op low: een lege kleurgroep is beter dan een gok, want de kleurgroep bepaalt bij welke was het kledingstuk terechtkomt.
- name: een kort, feitelijk voorstel van een paar woorden in het Nederlands, zoals "Chino lichtblauw" of "Handdoek wit". Geen merknaam en geen verzonnen details.`;

export function buildScanPrompt(withItemPhoto: boolean): string {
  return withItemPhoto
    ? [INTRO_WITH_ITEM_PHOTO, LABEL_INSTRUCTIONS, ITEM_PHOTO_INSTRUCTIONS].join('\n\n')
    : [INTRO_LABEL_ONLY, LABEL_INSTRUCTIONS].join('\n\n');
}

// SPEC.md §8.2, one to one with TextileItem, in Gemini's OpenAPI subset.
// Gemini cannot restrict an integer to a set of values, so maxTempC and
// ironMaxDots are checked again in interpretScanResponse.
export const LABEL_SCAN_SCHEMA = {
  type: 'OBJECT',
  properties: {
    maxTempC: { type: 'INTEGER', nullable: true, description: '30, 40, 60 of 95; null bij niet machinewassen' },
    fabricClass: { type: 'STRING', enum: [...FABRIC_CLASSES] },
    washSeparately: { type: 'BOOLEAN' },
    bleachAllowed: { type: 'BOOLEAN' },
    ironMaxDots: { type: 'INTEGER', nullable: true, description: '0 tot en met 3' },
    tumbleDryAllowed: { type: 'BOOLEAN', nullable: true },
    brand: { type: 'STRING', nullable: true, description: 'merk zoals op het label; null als er geen staat' },
    material: { type: 'STRING', nullable: true },
    notes: { type: 'STRING', nullable: true, description: 'overige labeltekst, letterlijk overgenomen' },
    // From the item photo; null when there is none.
    category: { type: 'STRING', nullable: true, enum: [...CATEGORIES] },
    colorGroup: { type: 'STRING', nullable: true, enum: [...COLOR_GROUPS] },
    name: { type: 'STRING', nullable: true, description: 'kort Nederlands naamvoorstel uit de kledingfoto' },
    confidence: { type: 'STRING', enum: ['high', 'medium', 'low'] },
  },
  required: [
    'maxTempC',
    'fabricClass',
    'washSeparately',
    'bleachAllowed',
    'ironMaxDots',
    'tumbleDryAllowed',
    'brand',
    'material',
    'notes',
    'category',
    'colorGroup',
    'name',
    'confidence',
  ],
  propertyOrdering: [
    'maxTempC',
    'fabricClass',
    'washSeparately',
    'bleachAllowed',
    'ironMaxDots',
    'tumbleDryAllowed',
    'brand',
    'material',
    'notes',
    'category',
    'colorGroup',
    'name',
    'confidence',
  ],
} as const;

// Label photo first, then the item photo when there is one, then the prompt.
// Both photos go in one request: one scan costs one request of the daily limit.
export function buildScanRequest(labelJpegBase64: string, itemJpegBase64?: string) {
  const image = (data: string) => ({ inlineData: { mimeType: 'image/jpeg', data } });
  return {
    contents: [
      {
        role: 'user',
        parts: [
          image(labelJpegBase64),
          ...(itemJpegBase64 ? [image(itemJpegBase64)] : []),
          { text: buildScanPrompt(itemJpegBase64 !== undefined) },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: LABEL_SCAN_SCHEMA,
      temperature: 0,
    },
  };
}

export type Confidence = 'high' | 'medium' | 'low';

export type ScannedFields = Partial<
  Pick<
    TextileItem,
    | 'maxTempC'
    | 'fabricClass'
    | 'washSeparately'
    | 'bleachAllowed'
    | 'ironMaxDots'
    | 'tumbleDryAllowed'
    | 'brand'
    | 'material'
    | 'notes'
    | 'category'
    | 'colorGroup'
    | 'name'
  >
>;

// A proposal for the item form (SPEC.md §8.4). Only fields the scan actually
// read are present; the user reviews everything before saving.
export interface ScanSuggestion {
  fields: ScannedFields;
  confidence: Confidence;
}

export type ScanFailure =
  | 'network' // no connection, timeout
  | 'invalidKey' // key wrong, revoked or not allowed for this API
  | 'quota' // HTTP 429
  | 'unreadable' // the photo could not be read as a label
  | 'modelNotFound' // the chosen model name is not (or no longer) known to Google
  | 'unavailable' // Google's side is down or overloaded
  | 'unexpected';

export type ScanResult = { ok: true; suggestion: ScanSuggestion } | { ok: false; failure: ScanFailure };

// Reads Gemini's generateContent response. With responseSchema the text is
// guaranteed JSON of the right shape; it is still checked, because a value
// outside the label vocabulary (e.g. 50 °C) must not reach the form.
// `withItemPhoto`: whether an item photo was sent. Without one, category,
// color group and name are ignored even if the model returns them, so
// nothing reaches the form that was not seen.
export function interpretScanResponse(response: unknown, { withItemPhoto = false } = {}): ScanResult {
  const r = response as {
    candidates?: { content?: { parts?: { text?: string }[] }; finishReason?: string }[];
    promptFeedback?: { blockReason?: string };
  };
  const text = r?.candidates?.[0]?.content?.parts?.find((p) => typeof p.text === 'string')?.text;
  if (r?.promptFeedback?.blockReason || text === undefined) return { ok: false, failure: 'unreadable' };

  let raw: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return { ok: false, failure: 'unexpected' };
    raw = parsed as Record<string, unknown>;
  } catch {
    return { ok: false, failure: 'unexpected' };
  }

  let confidence: Confidence = raw.confidence === 'high' || raw.confidence === 'medium' ? raw.confidence : 'low';
  const fields: ScannedFields = {};
  const outOfVocabulary = () => (confidence = 'low');

  if (FABRIC_CLASSES.includes(raw.fabricClass as FabricClass)) fields.fabricClass = raw.fabricClass as FabricClass;
  else if (raw.fabricClass !== null && raw.fabricClass !== undefined) outOfVocabulary();

  if ((MAX_TEMPS as readonly unknown[]).includes(raw.maxTempC)) {
    fields.maxTempC = raw.maxTempC as TextileItem['maxTempC'];
  } else if (raw.maxTempC === null) {
    // null means both "no machine wash" and "not sure" (§8.2 and §8.3). Only
    // with a handwash label read with some confidence is it taken as "no
    // machine wash"; otherwise the field is left for the user.
    if (fields.fabricClass === 'handwash' && confidence !== 'low') fields.maxTempC = null;
  } else if (raw.maxTempC !== undefined) {
    outOfVocabulary();
  }

  if (typeof raw.washSeparately === 'boolean') fields.washSeparately = raw.washSeparately;
  if (typeof raw.bleachAllowed === 'boolean') fields.bleachAllowed = raw.bleachAllowed;

  if (raw.ironMaxDots === 0 || raw.ironMaxDots === 1 || raw.ironMaxDots === 2 || raw.ironMaxDots === 3) {
    fields.ironMaxDots = raw.ironMaxDots;
  } else if (raw.ironMaxDots !== null && raw.ironMaxDots !== undefined) {
    outOfVocabulary();
  }

  if (typeof raw.tumbleDryAllowed === 'boolean') fields.tumbleDryAllowed = raw.tumbleDryAllowed;
  if (typeof raw.brand === 'string' && raw.brand.trim()) fields.brand = raw.brand.trim();
  if (typeof raw.material === 'string' && raw.material.trim()) fields.material = raw.material.trim();
  if (typeof raw.notes === 'string' && raw.notes.trim()) fields.notes = raw.notes.trim();

  if (withItemPhoto) {
    if (CATEGORIES.includes(raw.category as Category)) fields.category = raw.category as Category;
    else if (raw.category !== null && raw.category !== undefined) outOfVocabulary();
    // A wrong color group puts the item in the wrong wash, so null (doubt)
    // simply leaves the field for the user.
    if (COLOR_GROUPS.includes(raw.colorGroup as ColorGroup)) fields.colorGroup = raw.colorGroup as ColorGroup;
    else if (raw.colorGroup !== null && raw.colorGroup !== undefined) outOfVocabulary();
    if (typeof raw.name === 'string' && raw.name.trim()) fields.name = raw.name.trim();
  }

  // Nothing specific was read from the label: the photo is unreadable.
  // washSeparately and bleachAllowed are always booleans and do not count. A
  // brand alone does not count either: a brand label next to an unreadable
  // care label says nothing about how to wash the item. Category, color group
  // and name come from the item photo and do not count: only the label decides
  // whether the scan succeeded.
  const readSomething =
    fields.maxTempC !== undefined ||
    fields.ironMaxDots !== undefined ||
    fields.tumbleDryAllowed !== undefined ||
    fields.material !== undefined ||
    fields.notes !== undefined;
  if (!readSomething && confidence === 'low') return { ok: false, failure: 'unreadable' };

  return { ok: true, suggestion: { fields, confidence } };
}

// Maps an unsuccessful HTTP response from the Gemini API to a failure kind.
// The response body is only inspected for its error status and reason, never
// shown to the user.
export function classifyHttpError(status: number, body: unknown): ScanFailure {
  const error = (body as { error?: { status?: string; message?: string; details?: { reason?: string }[] } })?.error;
  const reasons = (error?.details ?? []).map((d) => d?.reason);
  if (status === 429) return 'quota';
  if (status === 401 || status === 403) return 'invalidKey';
  if (status === 400) {
    if (reasons.includes('API_KEY_INVALID') || /api key/i.test(error?.message ?? '')) return 'invalidKey';
    // A malformed or unsupported model name, e.g. typed by the user.
    if (/\bmodels?\b/i.test(error?.message ?? '')) return 'modelNotFound';
    return 'unreadable';
  }
  if (status === 404) return 'modelNotFound';
  if (status >= 500) return 'unavailable';
  return 'unexpected';
}
