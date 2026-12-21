import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AIServiceError,
  parseHealthcareQueryWithAI,
  type SupportedLanguage,
} from './server/geminiSearch.ts';
import { runSymptomChatWithAI, type ChatTurn } from './server/geminiChat.ts';
import { synthesizeSpeechWithAI } from './server/geminiTts.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Separate in-memory per-IP rate limiters (requests / minute) per API route
const RATE_WINDOW_MS = 60_000;
const ROUTE_RATE_LIMITS = {
  search: 30,
  chat: 20,
  tts: 40,
} as const;
type RateLimitRoute = keyof typeof ROUTE_RATE_LIMITS;

const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(
  route: RateLimitRoute,
  clientIp: string
): { allowed: true } | { allowed: false; retryAfterSec: number } {
  const now = Date.now();
  const key = `${route}:${clientIp}`;
  const maxRequests = ROUTE_RATE_LIMITS[route];
  const bucket = rateBuckets.get(key);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(key, { count: 1, resetAt: now + RATE_WINDOW_MS });
    return { allowed: true };
  }
  if (bucket.count >= maxRequests) {
    return {
      allowed: false,
      retryAfterSec: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }
  bucket.count += 1;
  return { allowed: true };
}

// Periodically clear expired buckets to keep memory bounded
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of rateBuckets.entries()) {
    if (now >= bucket.resetAt) rateBuckets.delete(key);
  }
}, RATE_WINDOW_MS).unref();

const VALID_LANGUAGES = new Set<SupportedLanguage>(['en', 'ta', 'hi']);

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16kb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
    });
  });

  app.post('/api/ai/search', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkRateLimit('search', clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many search requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawQuery = typeof body?.query === 'string' ? body.query.trim() : '';
    const rawLang = typeof body?.language === 'string' ? body.language : 'en';
    const rawLocation =
      typeof body?.locationLabel === 'string' ? body.locationLabel.trim() : 'Chennai';

    if (!rawQuery) {
      res.status(400).json({
        error: 'Please enter a healthcare search request.',
        code: 'EMPTY_QUERY',
      });
      return;
    }
    if (rawQuery.length > 300) {
      res.status(400).json({
        error: 'Search query is too long. Please keep it under 300 characters.',
        code: 'QUERY_TOO_LONG',
      });
      return;
    }

    const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
      ? (rawLang as SupportedLanguage)
      : 'en';
    const locationLabel = rawLocation.slice(0, 100);

    try {
      const intent = await parseHealthcareQueryWithAI(rawQuery, language, locationLabel);
      res.json({
        intent,
        source: 'gemini',
        model: 'gemini-3.5-flash-lite',
      });
    } catch (err: unknown) {
      if (err instanceof AIServiceError) {
        res.status(err.status).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to process AI search right now.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkRateLimit('chat', clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawMessages = body?.messages;
    const rawLang = typeof body?.language === 'string' ? body.language : 'en';
    const rawLocation =
      typeof body?.locationLabel === 'string' ? body.locationLabel.trim() : 'Tamil Nadu';

    if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
      res.status(400).json({
        error: 'Please enter or speak your symptoms.',
        code: 'EMPTY_MESSAGES',
      });
      return;
    }

    const sanitizedTurns: ChatTurn[] = [];
    for (const item of rawMessages.slice(-8)) {
      if (!item || typeof item !== 'object') continue;
      const entry = item as Record<string, unknown>;
      const role = entry.role === 'assistant' ? 'assistant' : entry.role === 'user' ? 'user' : null;
      const text = typeof entry.text === 'string' ? entry.text.trim() : '';
      if (!role || !text) continue;
      if (text.length > 500) {
        res.status(400).json({
          error: 'Each message must be under 500 characters.',
          code: 'MESSAGE_TOO_LONG',
        });
        return;
      }
      sanitizedTurns.push({ role, text });
    }

    if (
      sanitizedTurns.length === 0 ||
      sanitizedTurns[sanitizedTurns.length - 1].role !== 'user'
    ) {
      res.status(400).json({
        error: 'Please send a message describing your symptoms.',
        code: 'INVALID_MESSAGES',
      });
      return;
    }

    const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
      ? (rawLang as SupportedLanguage)
      : 'en';
    const locationLabel = rawLocation.slice(0, 100);

    try {
      const result = await runSymptomChatWithAI(sanitizedTurns, language, locationLabel);
      res.json(result);
    } catch (err: unknown) {
      if (err instanceof AIServiceError) {
        res.status(err.status).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to reach CareNear Assistant right now.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  app.post('/api/ai/tts', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    const rate = checkRateLimit('tts', clientIp);
    if (!rate.allowed) {
      res.setHeader('Retry-After', String(rate.retryAfterSec));
      res.status(429).json({
        error: 'Too many voice requests. Please wait a moment and try again.',
        code: 'RATE_LIMITED',
      });
      return;
    }

    const body = req.body as Record<string, unknown> | undefined;
    const rawText = typeof body?.text === 'string' ? body.text.trim() : '';
    const rawLang = typeof body?.language === 'string' ? body.language : 'en';

    if (!rawText) {
      res.status(400).json({
        error: 'No text provided to read aloud.',
        code: 'EMPTY_TEXT',
      });
      return;
    }
    if (rawText.length > 600) {
      res.status(400).json({
        error: 'Text is too long to read aloud at once.',
        code: 'TEXT_TOO_LONG',
      });
      return;
    }

    const language: SupportedLanguage = VALID_LANGUAGES.has(rawLang as SupportedLanguage)
      ? (rawLang as SupportedLanguage)
      : 'en';

    try {
      const { audioBuffer, mimeType, cacheHit } = await synthesizeSpeechWithAI(rawText, language);
      res.setHeader('Content-Type', mimeType);
      res.setHeader('Cache-Control', 'no-store');
      res.setHeader('X-TTS-Cache', cacheHit ? 'HIT' : 'MISS');
      res.status(200).send(audioBuffer);
    } catch (err: unknown) {
      if (err instanceof AIServiceError) {
        res.status(err.status).json({
          error: err.message,
          code: err.code,
        });
        return;
      }
      res.status(502).json({
        error: 'Unable to generate voice playback right now.',
        code: 'UPSTREAM_ERROR',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexHtml = path.resolve(distDir, 'index.html');
    app.use(express.static(distDir));

    app.get(/^(?!\/api\/).*/, (_req: Request, res: Response) => {
      if (fs.existsSync(indexHtml) && indexHtml.startsWith(distDir + path.sep)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CareNear server running on http://0.0.0.0:${PORT} (${IS_PROD ? 'prod' : 'dev'})`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CareNear server:', err);
  process.exit(1);
});
