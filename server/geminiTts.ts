import crypto from 'crypto';
import { GoogleGenAI } from '@google/genai';
import { AIServiceError, type SupportedLanguage } from './geminiSearch.ts';

// Dedicated module-scope client for v1beta TTS (SDK 3.x defaults to v1).
const audioAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const VOICE_CONFIG_BY_LANG: Record<
  SupportedLanguage,
  { bcp47: string; voice: string; style: string }
> = {
  ta: {
    bcp47: 'ta-IN',
    voice: 'Kore',
    style:
      'Natural, warm native Tamil speaker. Calm, clear, reassuring healthcare guide with natural conversational Tamil pacing and pronunciation.',
  },
  hi: {
    bcp47: 'hi-IN',
    voice: 'Kore',
    style:
      'Natural, warm native Hindi speaker. Calm, clear, reassuring healthcare guide with gentle conversational pacing.',
  },
  en: {
    bcp47: 'en-IN',
    voice: 'Kore',
    style:
      'Warm, calm, natural Indian English speaker. Clear, friendly, reassuring healthcare guide.',
  },
};

// Bounded in-memory LRU cache keyed only by SHA-256 hash (no raw text retained).
const TTS_CACHE_MAX_ENTRIES = 24;
const TTS_CACHE_MAX_BYTES = 768 * 1024;
const TTS_CACHE_TTL_MS = 15 * 60_000;

interface CachedAudio {
  audioBuffer: Buffer;
  mimeType: string;
  expiresAt: number;
}

const ttsCache = new Map<string, CachedAudio>();

function makeCacheKey(language: SupportedLanguage, text: string): string {
  return crypto.createHash('sha256').update(`${language}:${text}`).digest('hex');
}

function getCachedAudio(key: string): CachedAudio | null {
  const entry = ttsCache.get(key);
  if (!entry) return null;
  if (Date.now() >= entry.expiresAt) {
    ttsCache.delete(key);
    return null;
  }
  // Refresh LRU recency
  ttsCache.delete(key);
  ttsCache.set(key, entry);
  return entry;
}

function setCachedAudio(key: string, audioBuffer: Buffer, mimeType: string): void {
  if (audioBuffer.byteLength > TTS_CACHE_MAX_BYTES) return;
  const now = Date.now();
  for (const [k, v] of ttsCache.entries()) {
    if (now >= v.expiresAt) ttsCache.delete(k);
  }
  while (ttsCache.size >= TTS_CACHE_MAX_ENTRIES) {
    const oldestKey = ttsCache.keys().next().value;
    if (!oldestKey) break;
    ttsCache.delete(oldestKey);
  }
  ttsCache.set(key, {
    audioBuffer,
    mimeType,
    expiresAt: now + TTS_CACHE_TTL_MS,
  });
}

export interface SynthesizedSpeech {
  audioBuffer: Buffer;
  mimeType: string;
  cacheHit: boolean;
}

export async function synthesizeSpeechWithAI(
  rawText: string,
  language: SupportedLanguage
): Promise<SynthesizedSpeech> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AIServiceError(
      'Voice service is not configured yet. Please check GEMINI_API_KEY in Settings > Secrets.',
      503,
      'MISSING_API_KEY'
    );
  }

  const text = rawText.replace(/\s+/g, ' ').trim();
  if (!text) {
    throw new AIServiceError('No text provided to read aloud.', 400, 'EMPTY_TEXT');
  }
  if (text.length > 600) {
    throw new AIServiceError(
      'Text is too long to read aloud at once.',
      400,
      'TEXT_TOO_LONG'
    );
  }

  const cacheKey = makeCacheKey(language, text);
  const cached = getCachedAudio(cacheKey);
  if (cached) {
    return {
      audioBuffer: cached.audioBuffer,
      mimeType: cached.mimeType,
      cacheHit: true,
    };
  }

  const config = VOICE_CONFIG_BY_LANG[language] ?? VOICE_CONFIG_BY_LANG.en;

  try {
    const interaction = await audioAi.interactions.create({
      model: 'gemini-3.8-flash-lite-tts',
      input: [
        {
          type: 'text',
          text,
          annotations: [
            {
              type: 'speech_metadata',
              style: config.style,
            },
          ],
        },
      ],
      response_format: { type: 'audio' },
      generation_config: {
        speech_config: [
          {
            language: config.bcp47,
            voice: config.voice,
          },
        ],
      },
      store: false,
    });

    const audio = interaction.output_audio;
    if (!audio?.data) {
      throw new AIServiceError(
        'Voice service returned no audio. Please try again.',
        502,
        'EMPTY_AUDIO'
      );
    }

    const audioBuffer = Buffer.from(audio.data, 'base64');
    const mimeType = audio.mime_type || 'audio/wav';
    setCachedAudio(cacheKey, audioBuffer, mimeType);

    return {
      audioBuffer,
      mimeType,
      cacheHit: false,
    };
  } catch (err: unknown) {
    if (err instanceof AIServiceError) {
      throw err;
    }
    const status = extractHttpStatus(err);
    const msg = err instanceof Error ? err.message : String(err);
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      throw new AIServiceError(
        'Voice quota reached. Please try again shortly.',
        429,
        'QUOTA_EXCEEDED'
      );
    }
    if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
      throw new AIServiceError(
        'Voice service could not authenticate. Please verify GEMINI_API_KEY in Settings > Secrets.',
        403,
        'INVALID_API_KEY'
      );
    }
    console.error('[TTS error]', msg);
    throw new AIServiceError(
      'Unable to generate voice playback right now. Please try again.',
      502,
      'UPSTREAM_ERROR'
    );
  }
}

function extractHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') return null;
  const obj = err as { status?: unknown; statusCode?: unknown; code?: unknown };
  const candidate = obj.status ?? obj.statusCode ?? obj.code;
  return typeof candidate === 'number' ? candidate : null;
}
