import { bytesToBase64 } from './lib/base64';
import {
  buildScanRequest,
  classifyHttpError,
  interpretScanResponse,
  type ScanFailure,
  type ScanSuggestion,
} from './lib/labelScan';

// Direct calls to the Gemini API from the browser (SPEC.md §8.1).
//
// The key travels only in the x-goog-api-key header to Google: never in the
// URL, never in a log line, never in an error message. Errors carry a failure
// kind and an HTTP status, nothing else.

const API_BASE = 'https://generativelanguage.googleapis.com/v1beta';
const TIMEOUT_MS = 45_000;

export class GeminiError extends Error {
  readonly failure: ScanFailure;
  readonly status?: number;

  constructor(failure: ScanFailure, status?: number) {
    super(status ? `Gemini request failed: ${failure} (HTTP ${status})` : `Gemini request failed: ${failure}`);
    this.name = 'GeminiError';
    this.failure = failure;
    this.status = status;
  }
}

async function request(path: string, apiKey: string, init: RequestInit = {}): Promise<unknown> {
  if (!navigator.onLine) throw new GeminiError('network');
  let response: Response;
  try {
    response = await fetch(`${API_BASE}/${path}`, {
      ...init,
      headers: { 'x-goog-api-key': apiKey, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // Offline, DNS, CORS or timeout. The original error is dropped on purpose.
    throw new GeminiError('network');
  }
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) throw new GeminiError(classifyHttpError(response.status, body), response.status);
  return body;
}

// `model` must be a name checked with normalizeModelName, as it goes into the
// URL path.

// "Test de key": one small call that uses no quota. It asks Google for the
// chosen model, which checks the key, the connection and the model name.
export async function testApiKey(apiKey: string, model: string): Promise<void> {
  await request(`models/${model}`, apiKey);
}

// The label photo is required; the item photo is optional and adds category,
// color group and a name suggestion. Both go in one request.
export async function scanLabel(
  apiKey: string,
  model: string,
  labelJpeg: ArrayBuffer,
  itemJpeg?: ArrayBuffer,
): Promise<ScanSuggestion> {
  const body = await request(`models/${model}:generateContent`, apiKey, {
    method: 'POST',
    body: JSON.stringify(buildScanRequest(bytesToBase64(labelJpeg), itemJpeg && bytesToBase64(itemJpeg))),
  });
  const result = interpretScanResponse(body, { withItemPhoto: itemJpeg !== undefined });
  if (!result.ok) throw new GeminiError(result.failure);
  return result.suggestion;
}
