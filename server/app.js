import cors from 'cors';
import express from 'express';
import {
  getGeminiModel,
  requestGeminiReply,
  streamGeminiReply
} from './geminiHandler.js';

const MAX_REQUEST_BYTES = '15mb';
const RATE_LIMIT_WINDOW_MS = 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 20;

function createRateLimiter() {
  const hitsByIp = new Map();

  return function rateLimitMiddleware(req, res, next) {
    const ip =
      req.headers['x-forwarded-for']?.toString().split(',')[0].trim() ||
      req.socket?.remoteAddress ||
      'unknown';
    const now = Date.now();
    const recent = (hitsByIp.get(ip) || []).filter((ts) => now - ts < RATE_LIMIT_WINDOW_MS);

    if (recent.length >= RATE_LIMIT_MAX_REQUESTS) {
      const oldest = recent[0];
      const retryAfterSec = Math.max(1, Math.ceil((RATE_LIMIT_WINDOW_MS - (now - oldest)) / 1000));
      res.setHeader('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a moment and try again.',
        error: 'Too many requests. Please wait a moment and try again.',
        retryAfterSec
      });
    }

    recent.push(now);
    hitsByIp.set(ip, recent);

    if (hitsByIp.size > 500) {
      for (const [key, timestamps] of hitsByIp.entries()) {
        if (timestamps.every((ts) => now - ts >= RATE_LIMIT_WINDOW_MS)) {
          hitsByIp.delete(key);
        }
      }
    }

    return next();
  };
}

export function classifyGeminiError(err) {
  let msg = String(err?.message || 'Gemini request failed');
  try {
    const parsed = JSON.parse(msg);
    msg = parsed?.error?.message || msg;
    if (typeof msg === 'string' && msg.trim().startsWith('{')) {
      const inner = JSON.parse(msg);
      msg = inner?.error?.message || msg;
    }
  } catch {
    // Keep original message
  }

  const rawStatus = Number(err?.status || err?.code || 0);
  const codeProp = String(err?.code || '').toUpperCase();

  if (codeProp === 'MISSING_KEY' || (rawStatus === 503 && /not configured/i.test(msg))) {
    const message = 'GEMINI_API_KEY is missing on the server (.env).';
    return { status: 503, code: 'MISSING_KEY', message, error: message };
  }
  if (
    rawStatus === 400 ||
    rawStatus === 403 ||
    /API_KEY_INVALID|API key not valid|invalid api key|PERMISSION_DENIED/i.test(msg)
  ) {
    const message = `Invalid Gemini API key or permission denied: ${msg}`;
    return { status: rawStatus === 403 ? 403 : 400, code: 'INVALID_KEY', message, error: message };
  }
  if (
    rawStatus === 404 ||
    /NOT_FOUND|no longer available|is not found for API version/i.test(msg)
  ) {
    const message = `Configured Gemini model was not found: ${msg}`;
    return { status: 404, code: 'MODEL_NOT_FOUND', message, error: message };
  }
  if (rawStatus === 429 || /quota|rate|resource_exhausted/i.test(msg)) {
    const message = 'Daily free quota or rate limit reached. Please try again later.';
    return { status: 429, code: 'QUOTA_EXCEEDED', message, error: message };
  }
  if (
    codeProp === 'TIMEOUT' ||
    rawStatus === 504 ||
    rawStatus === 408 ||
    /timed out|timeout|DEADLINE_EXCEEDED/i.test(msg)
  ) {
    const message = 'Gemini API request timed out. Please try again.';
    return { status: 504, code: 'TIMEOUT', message, error: message };
  }
  if (
    /ENOTFOUND|ECONNREFUSED|ECONNRESET|ETIMEDOUT|fetch failed|network/i.test(msg)
  ) {
    const message = `Network error reaching Gemini API: ${msg}`;
    return { status: 502, code: 'NETWORK_ERROR', message, error: message };
  }

  const fallbackStatus = rawStatus >= 400 && rawStatus < 600 ? rawStatus : 502;
  return {
    status: fallbackStatus,
    code: 'UPSTREAM_ERROR',
    message: msg,
    error: msg
  };
}

let loggedStartupOnce = false;

/**
 * Creates the Express app handling /api/health, /api/assistant, and /api/assistant/status.
 * Mounted by server/index.js and Vite dev/preview middleware.
 */
export function createAssistantApp(envSource = process.env) {
  const app = express();
  const rateLimit = createRateLimiter();

  app.use(cors());
  app.use(express.json({ limit: MAX_REQUEST_BYTES }));

  // Handle payload-too-large JSON errors cleanly
  app.use((err, _req, res, next) => {
    if (err && (err.type === 'entity.too.large' || err.status === 413)) {
      const message = 'Request payload exceeds 15 MB limit.';
      return res.status(413).json({
        code: 'PAYLOAD_TOO_LARGE',
        message,
        error: message
      });
    }
    return next(err);
  });

  const getConfig = () => ({
    apiKey: (envSource?.GEMINI_API_KEY || process.env.GEMINI_API_KEY || '').trim(),
    model: getGeminiModel(envSource)
  });

  if (!loggedStartupOnce) {
    loggedStartupOnce = true;
    const cfg = getConfig();
    console.log(`Gemini key loaded: ${cfg.apiKey ? 'yes' : 'no'} (model: ${cfg.model})`);
  }

  app.get('/api/health', (_req, res) => {
    const { apiKey, model } = getConfig();
    res.json({
      ok: true,
      geminiKeyLoaded: Boolean(apiKey),
      model
    });
  });

  app.get('/api/assistant/status', (_req, res) => {
    const { apiKey, model } = getConfig();
    res.json({
      ok: true,
      configured: Boolean(apiKey),
      geminiKeyLoaded: Boolean(apiKey),
      model
    });
  });

  app.post('/api/assistant', rateLimit, async (req, res) => {
    const { apiKey, model } = getConfig();
    if (!apiKey) {
      const message = 'GEMINI_API_KEY is missing on the server (.env).';
      console.error('[FarmSaathi API Error]', { path: req.path, status: 503, code: 'MISSING_KEY', message });
      return res.status(503).json({
        code: 'MISSING_KEY',
        message,
        error: message
      });
    }

    const payload = req.body || {};
    const {
      message = '',
      history = [],
      attachments = [],
      language = 'en',
      contextCropId = null,
      farmerContext = null,
      weatherContext = null,
      activeCropStage = null,
      mode = 'assistant',
      stream = true
    } = payload;

    const cleanMessage = String(message || '').trim();
    const hasAttachments = Array.isArray(attachments) && attachments.length > 0;
    if (!cleanMessage && !hasAttachments) {
      const errMsg = 'Message or attachment is required.';
      return res.status(400).json({
        code: 'EMPTY_REQUEST',
        message: errMsg,
        error: errMsg
      });
    }

    if (!stream) {
      try {
        const result = await requestGeminiReply({
          apiKey,
          model,
          message: cleanMessage,
          history,
          language,
          contextCropId,
          farmerContext,
          weatherContext,
          activeCropStage,
          attachments,
          mode
        });
        return res.status(200).json(result);
      } catch (err) {
        const info = classifyGeminiError(err);
        console.error('[FarmSaathi API Error]', {
          path: req.path,
          status: info.status,
          code: info.code,
          message: info.message
        });
        return res.status(info.status).json({
          code: info.code,
          message: info.message,
          error: info.error
        });
      }
    }

    // Streaming SSE response
    const abortController = new AbortController();
    let clientClosed = false;

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    res.on('close', () => {
      if (!res.writableFinished) {
        clientClosed = true;
        abortController.abort();
      }
    });

    try {
      const result = await streamGeminiReply({
        apiKey,
        model,
        message: cleanMessage,
        history,
        language,
        contextCropId,
        farmerContext,
        weatherContext,
        activeCropStage,
        attachments,
        abortSignal: abortController.signal,
        onChunk: (chunkText) => {
          if (!clientClosed && !res.writableEnded) {
            res.write(`data: ${JSON.stringify({ chunk: chunkText })}\n\n`);
          }
        }
      });

      if (!clientClosed && !res.writableEnded) {
        if (!result.text) {
          console.error('[FarmSaathi API Error]', {
            path: req.path,
            status: 502,
            code: 'EMPTY_RESPONSE',
            message: 'Empty response from Gemini API'
          });
          res.write(
            `data: ${JSON.stringify({
              code: 'EMPTY_RESPONSE',
              message: 'Empty response from Gemini API',
              error: 'Empty response from Gemini API',
              status: 502
            })}\n\n`
          );
        } else {
          res.write(`data: ${JSON.stringify({ done: true, model: result.model })}\n\n`);
        }
        res.end();
      }
    } catch (err) {
      if (abortController.signal.aborted && !err?.isTimeout) {
        if (!res.writableEnded) res.end();
        return;
      }
      if (clientClosed) {
        if (!res.writableEnded) res.end();
        return;
      }
      const info = classifyGeminiError(err);
      console.error('[FarmSaathi API Error]', {
        path: req.path,
        status: info.status,
        code: info.code,
        message: info.message
      });
      if (!res.writableEnded) {
        res.write(
          `data: ${JSON.stringify({
            code: info.code,
            message: info.message,
            error: info.error,
            status: info.status
          })}\n\n`
        );
        res.end();
      }
    }
  });

  // Backwards-compatible alias
  app.post('/api/gemini', rateLimit, async (req, res) => {
    const { apiKey, model } = getConfig();
    if (!apiKey) {
      const message = 'GEMINI_API_KEY is missing on the server (.env).';
      return res.status(503).json({ code: 'MISSING_KEY', message, error: message });
    }
    try {
      const payload = req.body || {};
      const result = await requestGeminiReply({
        apiKey,
        model,
        message: payload.message,
        history: payload.history,
        language: payload.language,
        contextCropId: payload.contextCropId,
        farmerContext: payload.farmerContext,
        weatherContext: payload.weatherContext,
        activeCropStage: payload.activeCropStage,
        attachments: payload.attachments
      });
      return res.status(200).json(result);
    } catch (err) {
      const info = classifyGeminiError(err);
      console.error('[FarmSaathi API Error]', {
        path: req.path,
        status: info.status,
        code: info.code,
        message: info.message
      });
      return res.status(info.status).json({
        code: info.code,
        message: info.message,
        error: info.error
      });
    }
  });

  return app;
}
