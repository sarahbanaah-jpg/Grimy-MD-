import { config } from '../config.js';

function friendlyError(status, message) {
  if (status === 401) return 'The AI API key was rejected (401). Check AI_API_KEY in your .env.';
  if (status === 403) return 'The AI provider refused access (403). Check that your key has access to the model.';
  if (status === 404) return `The AI model *${config.ai.model}* was not found (404). Check AI_MODEL and AI_BASE_URL.`;
  if (status === 429) return 'The AI is rate limited or out of quota right now (429). Try again in a minute.';
  if (status >= 500) return 'The AI service is having problems right now. Try again later.';
  return message || `The AI request failed (${status}).`;
}

const extractText = (content) => {
  if (typeof content === 'string') return content;
  if (Array.isArray(content)) return content.map((part) => part?.text ?? '').join('');
  return '';
};

async function callEndpoint(path, body, timeoutMs) {
  const res = await fetch(`${config.ai.baseUrl}${path}`, {
    method: 'POST',
    headers: { authorization: `Bearer ${config.ai.apiKey}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(timeoutMs),
  });
  const data = await res.json().catch(() => null);
  return { res, data };
}

export async function chatComplete(messages, { maxTokens = config.ai.maxTokens, timeoutMs = 60_000 } = {}) {
  if (!config.ai.apiKey) throw new Error('The AI is not configured. Add AI_API_KEY (or OPENAI_API_KEY) to your .env file.');
  let { res, data } = await callEndpoint('/chat/completions', { model: config.ai.model, messages, max_tokens: maxTokens }, timeoutMs);
  if (!res.ok && res.status === 400) {
    const message = String(data?.error?.message ?? JSON.stringify(data ?? ''));
    if (/max_tokens|max_completion_tokens|unsupported|not supported/i.test(message)) {
      ({ res, data } = await callEndpoint('/chat/completions', { model: config.ai.model, messages, max_completion_tokens: maxTokens }, timeoutMs));
    }
  }
  if (!res.ok) throw new Error(friendlyError(res.status, data?.error?.message));
  const text = extractText(data?.choices?.[0]?.message?.content);
  if (!text.trim()) throw new Error('The AI returned an empty answer.');
  return text.trim();
}

export async function generateImage(prompt, { timeoutMs = 120_000 } = {}) {
  if (!config.ai.apiKey) throw new Error('Image generation is not configured. Add AI_API_KEY to your .env file.');
  const { res, data } = await callEndpoint('/images/generations', { model: config.ai.imageModel, prompt, n: 1, size: '1024x1024' }, timeoutMs);
  if (!res.ok) throw new Error(friendlyError(res.status, data?.error?.message));
  const item = data?.data?.[0];
  if (!item) throw new Error('The image service returned no image.');
  if (item.b64_json) return Buffer.from(item.b64_json, 'base64');
  if (item.url) {
    const image = await fetch(item.url, { signal: AbortSignal.timeout(60_000) });
    if (!image.ok) throw new Error('Could not download the generated image.');
    return Buffer.from(await image.arrayBuffer());
  }
  throw new Error('The image service returned an unknown format.');
}
