import { type Language, type SearchQueryIntent } from '../types/healthcare';

interface AiSearchResponse {
  intent?: SearchQueryIntent;
  source?: 'gemini';
  model?: string;
  error?: string;
  code?: string;
}

export async function requestAiSearch(
  query: string,
  language: Language,
  locationLabel: string,
  signal?: AbortSignal
): Promise<SearchQueryIntent> {
  const response = await fetch('/api/ai/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, language, locationLabel }),
    signal,
  });

  let payload: AiSearchResponse = {};
  try {
    payload = (await response.json()) as AiSearchResponse;
  } catch {
    throw new Error('AI search returned an unreadable response.');
  }

  if (!response.ok || !payload.intent) {
    throw new Error(
      payload.error || 'Unable to reach CareNear AI search right now.'
    );
  }

  return {
    ...payload.intent,
    aiSource: 'gemini',
  };
}
