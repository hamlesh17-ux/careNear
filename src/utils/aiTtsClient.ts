import type { Language } from '../types/healthcare';

export async function requestSpeechAudio(
  text: string,
  language: Language,
  signal?: AbortSignal
): Promise<Blob> {
  const res = await fetch('/api/ai/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ text, language }),
    signal,
  });

  if (!res.ok) {
    let message = 'Unable to play voice right now.';
    try {
      const data = (await res.json()) as { error?: string };
      if (data?.error) message = data.error;
    } catch {
      // ignore non-JSON error bodies
    }
    throw new Error(message);
  }

  return res.blob();
}
