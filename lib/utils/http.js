import { config } from '../../config.js';

export class HttpError extends Error {
  constructor(message, { status = null, body = '', url = '' } = {}) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    this.body = body;
    this.url = url;
  }
}

const USER_AGENT = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36 grimyMD/1.0';

async function request(url, options = {}) {
  const { method = 'GET', headers = {}, body, timeout = config.httpTimeoutMs, accept = 'application/json, text/plain, */*' } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const isForm = typeof FormData !== 'undefined' && body instanceof FormData;
    const res = await fetch(url, {
      method,
      redirect: 'follow',
      headers: {
        'user-agent': USER_AGENT,
        accept,
        ...(body && !isForm ? { 'content-type': 'application/json' } : {}),
        ...headers,
      },
      body: body === undefined ? undefined : isForm ? body : JSON.stringify(body),
      signal: controller.signal,
    });
    if (!res.ok) {
      let text = '';
      try {
        text = (await res.text()).slice(0, 300);
      } catch {
        /* ignore */
      }
      throw new HttpError(`Request failed with HTTP ${res.status}`, { status: res.status, body: text, url });
    }
    return res;
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (err?.name === 'AbortError') throw new HttpError(`Request timed out after ${timeout}ms`, { url });
    throw new HttpError(`Network error: ${err?.message ?? err}`, { url });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchJson(url, options) {
  const res = await request(url, options);
  try {
    return await res.json();
  } catch {
    throw new HttpError('The server returned invalid JSON', { status: res.status, url });
  }
}

export async function fetchText(url, options) {
  const res = await request(url, { ...options, accept: 'text/plain, */*' });
  return res.text();
}

export async function fetchBuffer(url, options) {
  const res = await request(url, { ...options, accept: '*/*' });
  return Buffer.from(await res.arrayBuffer());
}

export function postJson(url, body, options = {}) {
  return fetchJson(url, { ...options, method: 'POST', body });
}

/** Human-friendly description of an HttpError, used in replies to users. */
export function describeHttpError(err) {
  if (err instanceof HttpError) {
    if (err.status === 401 || err.status === 403) return 'access was denied (check API key / permissions)';
    if (err.status === 404) return 'nothing was found';
    if (err.status === 429) return 'too many requests right now, try again in a minute';
    if (err.status >= 500) return 'the service is having problems, try again later';
    return err.message.toLowerCase();
  }
  return err?.message ?? 'unknown error';
}
