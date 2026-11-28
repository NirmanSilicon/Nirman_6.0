/**
 * Zero-Cost Cloudflare Worker Proxy for FarmSaathi Gemini AI.
 * Deploy for ₹0 on Cloudflare Workers Free Tier so your GEMINI_API_KEY
 * stays a server-side secret and is NEVER exposed on GitHub Pages.
 *
 * Setup:
 *   1. npx wrangler secret put GEMINI_API_KEY
 *   2. npx wrangler deploy cloudflare-worker/gemini-proxy.js --name farmsaathi-gemini-proxy
 *   3. Set VITE_GEMINI_PROXY_URL=https://farmsaathi-gemini-proxy.<your-subdomain>.workers.dev
 */

const LANGUAGE_NAMES = {
  en: 'English',
  hi: 'Hindi (हिंदी in Devanagari script)',
  or: 'Odia (ଓଡ଼ିଆ in Odia script)'
};

const DEFAULT_ATTACHMENT_PROMPT =
  'Analyze this uploaded crop image or farm document and give practical farming advice.';

function getEndpoint(model = 'gemini-3.8-flash', useVertex = false) {
  if (useVertex) {
    return `https://aiplatform.googleapis.com/v1/publishers/google/models/${model}:generateContent`;
  }
  return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
}

function stripDataUrlPrefix(base64) {
  const raw = String(base64 || '').trim();
  const idx = raw.indexOf('base64,');
  return idx !== -1 ? raw.slice(idx + 7) : raw;
}

function decodeBase64Utf8(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder('utf-8', { fatal: false }).decode(bytes);
}

function buildUserParts(message, attachments = []) {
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
      inlineParts.push({ inlineData: { mimeType, data: cleanData } });
    } else if (
      mimeType.startsWith('text/') ||
      mimeType === 'application/csv' ||
      /\.(txt|csv)$/i.test(name)
    ) {
      try {
        const decoded = decodeBase64Utf8(cleanData).slice(0, 25000);
        textSections.push(`\n[Attached file: ${name}]\n${decoded}`);
      } catch {
        textSections.push(`\n[Attached file: ${name}]`);
      }
    } else {
      textSections.push(
        `\n[Attached document: ${name} (${mimeType || 'document'}) — acknowledge this file and advise sharing key measurements or a clear photo if binary details are needed.]`
      );
    }
  }

  return [{ text: textSections.join('\n') }, ...inlineParts];
}

export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    try {
      const apiKey = (env.GEMINI_API_KEY || '').trim();
      if (!apiKey) {
        return new Response(JSON.stringify({ error: 'Server GEMINI_API_KEY missing' }), {
          status: 500,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const { message, language = 'en', contextCropId, farmerContext, attachments = [] } =
        await request.json();
      const langLabel = LANGUAGE_NAMES[language] || 'English';
      const location = farmerContext
        ? `${farmerContext.village || 'Bhubaneswar'}, ${farmerContext.district || 'Khordha'}, ${farmerContext.state || 'Odisha'}`
        : 'Bhubaneswar, Odisha, India';

      const systemText = [
        'You are FarmSaathi AI, a friendly agricultural assistant for Indian farmers, especially in Odisha.',
        `Reply in ${langLabel}. Keep answers concise, practical, and farmer-friendly.`,
        `Farmer context: Location = ${location}. Focus crop = ${contextCropId || 'general'}.`,
        'When photos or documents are attached, analyze them carefully and give practical advice.',
        'Advise consulting local KVK before exact chemical dosages.'
      ].join(' ');

      const upstream = await fetch(
        getEndpoint(env.GEMINI_MODEL || 'gemini-3.8-flash', env.GEMINI_USE_VERTEX === 'true'),
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemText }] },
            contents: [{ role: 'user', parts: buildUserParts(message, attachments) }],
            generationConfig: { temperature: 0.4, maxOutputTokens: 800 }
          })
        }
      );

      const data = await upstream.json();
      if (!upstream.ok) {
        return new Response(JSON.stringify({ error: data?.error?.message || 'Upstream Gemini error' }), {
          status: upstream.status,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
      }

      const text =
        data?.candidates?.[0]?.content?.parts
          ?.map((p) => p.text || '')
          .join('')
          .trim() || '';

      return new Response(JSON.stringify({ text }), {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: err.message || 'Proxy error' }), {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }
  }
};
