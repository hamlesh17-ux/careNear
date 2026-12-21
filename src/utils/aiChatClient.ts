import {
  type Language,
  type ProviderType,
  type SpecialtyId,
} from '../types/healthcare';

export interface SymptomChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface SymptomChatResponse {
  reply: string;
  urgency: 'routine' | 'soon' | 'emergency';
  shouldSuggestPlaces: boolean;
  category: ProviderType | 'all';
  specialty: SpecialtyId | null;
  specialtyLabel: string | null;
  emergency: boolean;
  openNow: boolean;
  searchQuery: string;
  followUpPrompts: string[];
  aiSource: 'gemini';
}

export async function requestSymptomChat(
  messages: SymptomChatTurn[],
  language: Language,
  locationLabel: string,
  signal?: AbortSignal
): Promise<SymptomChatResponse> {
  const response = await fetch('/api/ai/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: messages.slice(-8),
      language,
      locationLabel,
    }),
    signal,
  });

  let payload: Record<string, unknown> | null = null;
  try {
    payload = (await response.json()) as Record<string, unknown>;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const errorMsg =
      typeof payload?.error === 'string' && payload.error.trim()
        ? payload.error
        : 'Unable to reach CareNear Assistant right now. Please try again.';
    throw new Error(errorMsg);
  }

  if (!payload || typeof payload.reply !== 'string') {
    throw new Error('Assistant returned an unexpected response. Please try again.');
  }

  return {
    reply: payload.reply,
    urgency:
      payload.urgency === 'emergency' || payload.urgency === 'soon'
        ? payload.urgency
        : 'routine',
    shouldSuggestPlaces: Boolean(payload.shouldSuggestPlaces),
    category: (payload.category as ProviderType | 'all') || 'hospital',
    specialty: (payload.specialty as SpecialtyId | null) ?? null,
    specialtyLabel:
      typeof payload.specialtyLabel === 'string' ? payload.specialtyLabel : null,
    emergency: Boolean(payload.emergency),
    openNow: Boolean(payload.openNow),
    searchQuery: typeof payload.searchQuery === 'string' ? payload.searchQuery : '',
    followUpPrompts: Array.isArray(payload.followUpPrompts)
      ? payload.followUpPrompts.filter((s): s is string => typeof s === 'string').slice(0, 2)
      : [],
    aiSource: 'gemini',
  };
}
