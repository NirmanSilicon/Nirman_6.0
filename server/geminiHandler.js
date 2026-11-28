import { GoogleGenAI } from '@google/genai';

/**
 * Single configuration constant for the Gemini Flash model (supports text + images + PDFs).
 * Override via GEMINI_MODEL in .env / .env.local if needed.
 */
export const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const BACKUP_FLASH_MODEL = 'gemini-3.7-flash';
const GEMINI_TIMEOUT_MS = 60000;

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (हिंदी in Devanagari script)',
  or: 'Odia (ଓଡ଼ିଆ in Odia script)'
};

export const DEFAULT_ATTACHMENT_PROMPT =
  'Analyze this uploaded crop image or farm document and give practical farming advice.';

export function getGeminiModel(env = process.env) {
  return (env?.GEMINI_MODEL || process.env.GEMINI_MODEL || DEFAULT_GEMINI_MODEL).trim();
}

export function buildSystemInstruction({
  language = 'en',
  contextCropId = null,
  farmerContext = null,
  weatherContext = null,
  activeCropStage = null
}) {
  const langLabel = LANGUAGE_NAMES[language] || 'English';
  const farmerName = farmerContext?.fullName || 'Farmer';
  const location = farmerContext
    ? `${farmerContext.village || 'Bhubaneswar'}, ${farmerContext.district || 'Khordha'}, ${farmerContext.state || 'Odisha'}`
    : 'Bhubaneswar, Khordha, Odisha';
  const crops =
    Array.isArray(farmerContext?.crops) && farmerContext.crops.length > 0
      ? farmerContext.crops.join(', ')
      : 'rice, potato, ladyfinger';
  const stagePart = activeCropStage ? ` (active stage: ${activeCropStage})` : '';
  const hintPart = contextCropId
    ? `Optional topic focus chip selected by user: ${contextCropId} (hint only — for photos, always identify the crop actually visible in the image).`
    : 'No topic focus chip selected; detect the crop naturally from the message or photo.';

  const weatherLine = weatherContext
    ? `Current weather: ${weatherContext.temperature ?? '--'}°C, humidity ${weatherContext.humidity ?? '--'}%, rain chance ${weatherContext.rainProbability ?? '--'}%, condition ${weatherContext.condition || 'unknown'}.`
    : 'Current weather: unavailable.';

  return [
    'You are FarmSaathi AI, a practical agricultural assistant for small farmers in India (Odisha focus).',
    'You help with Rice, Potato, Ladyfinger and other common crops: diseases, pests, nutrient deficiency, irrigation, soil and weather-based decisions.',
    'For photos: first identify the crop you actually see (do not assume it is the selected crop), then describe visible symptoms, list the most likely causes in order of probability with a confidence level, and give simple low-cost actions the farmer can take today.',
    'Say clearly when the photo is not enough to be sure and suggest contacting a local KVK or agriculture officer for severe cases.',
    'Never invent pesticide doses; give only generally safe guidance and tell the user to follow the product label.',
    'If the user sends a casual greeting (like "hi", "hii", "hello", "namaste", "namaskar"), reply warmly and conversationally in 1-2 short sentences without forcing crop checklists. For actual farming questions, keep answers short, in plain language, with bullet points when helpful.',
    `Always reply strictly in ${langLabel}.`,
    `Farmer context: Name = ${farmerName}; Location = ${location}; Profile crops = ${crops}${stagePart}; ${weatherLine}`,
    hintPart
  ].join(' ');
}

function stripDataUrlPrefix(base64) {
  const raw = String(base64 || '').trim();
  const idx = raw.indexOf('base64,');
  return idx !== -1 ? raw.slice(idx + 7) : raw;
}

function buildCurrentUserParts(message, attachments = []) {
  const promptText = String(message || '').trim() || DEFAULT_ATTACHMENT_PROMPT;
  const textSections = [promptText];
  const inlineParts = [];

  for (const att of (Array.isArray(attachments) ? attachments : []).slice(0, 5)) {
    if (!att || !att.data) continue;
    const name = String(att.name || 'attachment');
    const mimeType = String(att.mimeType || '').toLowerCase();
    const cleanData = stripDataUrlPrefix(att.data);
    if (!cleanData) continue;

    if (mimeType.startsWith('image/') || mimeType === 'application/pdf') {
      inlineParts.push({
        inlineData: {
          mimeType,
          data: cleanData
        }
      });
    } else if (
      mimeType.startsWith('text/') ||
      mimeType === 'application/csv' ||
      /\.(txt|csv)$/i.test(name)
    ) {
      try {
        const decoded = Buffer.from(cleanData, 'base64').toString('utf8').slice(0, 25000);
        textSections.push(`\n[Attached file: ${name}]\n${decoded}`);
      } catch {
        textSections.push(`\n[Attached file: ${name}]`);
      }
    } else {
      textSections.push(
        `\n[Attached document: ${name} (${mimeType || 'document'}) — acknowledge this file and ask the user to share key numbers or a photo if binary details are unreadable.]`
      );
    }
  }

  return [{ text: textSections.join('\n') }, ...inlineParts];
}

function buildConversationContents({ message, history = [], attachments = [] }) {
  const contents = [];
  const recentHistory = Array.isArray(history) ? history.slice(-10) : [];

  for (const msg of recentHistory) {
    if (!msg || !msg.text || msg.isWelcome) continue;
    const role = msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user';
    contents.push({
      role,
      parts: [{ text: String(msg.text).slice(0, 4000) }]
    });
  }

  contents.push({
    role: 'user',
    parts: buildCurrentUserParts(message, attachments)
  });

  return contents;
}

function createClient(apiKey) {
  if (!apiKey || !String(apiKey).trim()) {
    const err = new Error('GEMINI_API_KEY is not configured');
    err.status = 503;
    throw err;
  }
  return new GoogleGenAI({ apiKey: String(apiKey).trim() });
}

export async function requestGeminiReply({
  apiKey,
  message,
  history = [],
  language = 'en',
  contextCropId = null,
  farmerContext = null,
  weatherContext = null,
  activeCropStage = null,
  attachments = [],
  mode = 'assistant',
  model = DEFAULT_GEMINI_MODEL
}) {
  const ai = createClient(apiKey);
  const langLabel = LANGUAGE_NAMES[language] || 'English';
  const systemInstruction =
    mode === 'tip-rephrase'
      ? [
          'You rewrite already-verified Indian agricultural tips into warm, plain, farmer-friendly language.',
          'Use only the facts provided. Do not add numbers, doses or claims.',
          'Keep your reply concise (2-3 short sentences).',
          `Always reply strictly in ${langLabel}.`
        ].join(' ')
      : buildSystemInstruction({
          language,
          contextCropId,
          farmerContext,
          weatherContext,
          activeCropStage
        });

  const modelsToTry = [model];
  if (model === DEFAULT_GEMINI_MODEL && BACKUP_FLASH_MODEL !== model) {
    modelsToTry.push(BACKUP_FLASH_MODEL);
  }

  let lastErr;
  for (const activeModel of modelsToTry) {
    let timer;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error('Gemini API request timed out.');
          timeoutErr.code = 'TIMEOUT';
          timeoutErr.status = 504;
          timeoutErr.isTimeout = true;
          reject(timeoutErr);
        }, GEMINI_TIMEOUT_MS);
      });

      const response = await Promise.race([
        ai.models.generateContent({
          model: activeModel,
          contents: buildConversationContents({ message, history, attachments }),
          config: {
            systemInstruction,
            temperature: mode === 'tip-rephrase' ? 0.2 : 0.4,
            maxOutputTokens: mode === 'tip-rephrase' ? 400 : 2048
          }
        }),
        timeoutPromise
      ]);

      const text = (response?.text || '').trim();
      if (!text) {
        throw new Error('Empty response from Gemini API');
      }
      return { text, model: activeModel };
    } catch (err) {
      if (err?.isTimeout) throw err;
      lastErr = err;
      const isTransient = Number(err?.status) === 503 || /503|UNAVAILABLE/i.test(String(err?.message));
      if (!isTransient) throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}

export async function streamGeminiReply({
  apiKey,
  message,
  history = [],
  language = 'en',
  contextCropId = null,
  farmerContext = null,
  weatherContext = null,
  activeCropStage = null,
  attachments = [],
  model = DEFAULT_GEMINI_MODEL,
  abortSignal = null,
  onChunk
}) {
  const ai = createClient(apiKey);
  const systemInstruction = buildSystemInstruction({
    language,
    contextCropId,
    farmerContext,
    weatherContext,
    activeCropStage
  });

  const modelsToTry = [model];
  if (model === DEFAULT_GEMINI_MODEL && BACKUP_FLASH_MODEL !== model) {
    modelsToTry.push(BACKUP_FLASH_MODEL);
  }

  let lastErr;
  for (const activeModel of modelsToTry) {
    let fullText = '';
    let timer;
    try {
      const timeoutPromise = new Promise((_, reject) => {
        timer = setTimeout(() => {
          const timeoutErr = new Error('Gemini API request timed out.');
          timeoutErr.code = 'TIMEOUT';
          timeoutErr.status = 504;
          timeoutErr.isTimeout = true;
          reject(timeoutErr);
        }, GEMINI_TIMEOUT_MS);
      });

      const streamTask = (async () => {
        const stream = await ai.models.generateContentStream({
          model: activeModel,
          contents: buildConversationContents({ message, history, attachments }),
          config: {
            systemInstruction,
            temperature: 0.4,
            maxOutputTokens: 2048
          }
        });

        for await (const chunk of stream) {
          if (abortSignal?.aborted) break;
          const partText = chunk?.text || '';
          if (partText) {
            fullText += partText;
            if (onChunk) onChunk(partText);
          }
        }
        return { text: fullText.trim(), model: activeModel };
      })();

      return await Promise.race([streamTask, timeoutPromise]);
    } catch (err) {
      if (err?.isTimeout) throw err;
      lastErr = err;
      const isTransient =
        !fullText &&
        !abortSignal?.aborted &&
        (Number(err?.status) === 503 || /503|UNAVAILABLE/i.test(String(err?.message)));
      if (!isTransient) throw err;
    } finally {
      if (timer) clearTimeout(timer);
    }
  }
  throw lastErr;
}
