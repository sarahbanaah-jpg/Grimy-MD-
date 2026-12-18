/* Text / number / time formatting helpers used across the bot. */

const SMALL_CAPS = {
  a: 'ᴀ', b: 'ʙ', c: 'ᴄ', d: 'ᴅ', e: 'ᴇ', f: 'ꜰ', g: 'ɢ', h: 'ʜ', i: 'ɪ', j: 'ᴊ',
  k: 'ᴋ', l: 'ʟ', m: 'ᴍ', n: 'ɴ', o: 'ᴏ', p: 'ᴘ', q: 'ǫ', r: 'ʀ', s: 'ꜱ', t: 'ᴛ',
  u: 'ᴜ', v: 'ᴠ', w: 'ᴡ', x: 'x', y: 'ʏ', z: 'ᴢ',
};

/** "grimy MD" -> "ɢʀɪᴍʏ ᴍᴅ" */
export function smallCaps(text) {
  return String(text ?? '')
    .toLowerCase()
    .replace(/[a-z]/g, (c) => SMALL_CAPS[c] ?? c);
}

const BOLD_UPPER = 0x1d5d4;
const BOLD_LOWER = 0x1d5ee;
const BOLD_DIGIT = 0x1d7ec;

/** Unicode bold letters ("Hi 42" -> "𝗛𝗶 𝟰𝟮"). Renders on most modern phones. */
export function bold(text) {
  return String(text ?? '').replace(/[A-Za-z0-9]/g, (c) => {
    const code = c.charCodeAt(0);
    if (code >= 65 && code <= 90) return String.fromCodePoint(BOLD_UPPER + code - 65);
    if (code >= 97 && code <= 122) return String.fromCodePoint(BOLD_LOWER + code - 97);
    return String.fromCodePoint(BOLD_DIGIT + code - 48);
  });
}

export function formatDuration(ms) {
  if (!Number.isFinite(ms) || ms < 0) ms = 0;
  const total = Math.floor(ms / 1000);
  const d = Math.floor(total / 86400);
  const h = Math.floor((total % 86400) / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const parts = [];
  if (d) parts.push(`${d}d`);
  if (h) parts.push(`${h}h`);
  if (m) parts.push(`${m}m`);
  if (s || !parts.length) parts.push(`${s}s`);
  return parts.join(' ');
}

export function formatBytes(bytes) {
  const n = Number(bytes);
  if (!Number.isFinite(n) || n <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.min(Math.floor(Math.log(n) / Math.log(1024)), units.length - 1);
  const value = n / 1024 ** i;
  return `${value >= 10 || i === 0 ? Math.round(value) : value.toFixed(1)} ${units[i]}`;
}

const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
export function compactNumber(n) {
  const v = Number(n);
  return Number.isFinite(v) ? compact.format(v) : String(n);
}

export function truncate(text, max = 400, suffix = '…') {
  const s = String(text ?? '');
  if (s.length <= max) return s;
  return s.slice(0, Math.max(0, max - suffix.length)) + suffix;
}

/** Wrap text in a WhatsApp monospace block, escaping inner backticks. */
export function code(text, lang = '') {
  const safe = String(text ?? '').replace(/```/g, "'''");
  return '```' + lang + '\n' + safe + '\n```';
}

export function pick(arr, rng = Math.random) {
  if (!Array.isArray(arr) || !arr.length) return undefined;
  return arr[Math.floor(rng() * arr.length) % arr.length];
}

export function randomInt(min, max) {
  const lo = Math.ceil(Math.min(min, max));
  const hi = Math.floor(Math.max(min, max));
  return lo + Math.floor(Math.random() * (hi - lo + 1));
}

export function hashString(str) {
  let h = 2166136261;
  for (let i = 0; i < String(str).length; i++) {
    h ^= String(str).charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function shuffle(arr) {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** Damerau-Levenshtein distance (optimal string alignment), used for "did you mean ...?" suggestions. */
export function levenshtein(a, b) {
  a = String(a);
  b = String(b);
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  const rows = [Array.from({ length: b.length + 1 }, (_, i) => i)];
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      row[j] = Math.min(rows[i - 1][j] + 1, row[j - 1] + 1, rows[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) row[j] = Math.min(row[j], rows[i - 2][j - 2] + 1);
    }
    rows.push(row);
  }
  return rows[a.length][b.length];
}

export function closest(word, candidates, maxDistance = 2) {
  let best = null;
  let bestScore = Infinity;
  for (const candidate of candidates) {
    const d = levenshtein(word, candidate);
    if (d < bestScore && d <= maxDistance && candidate !== word) {
      best = candidate;
      bestScore = d;
    }
  }
  return best;
}

/** Converts common Markdown/LLM output into WhatsApp's lightweight markup. */
export function toWhatsAppMarkdown(input) {
  let s = String(input ?? '').replace(/\r\n?/g, '\n').trim();
  s = s.replace(/^#{1,6}\s+(.+)$/gm, '*$1*'); // headings -> bold
  s = s.replace(/^\s*\|?[\s:|-]+\|?\s*$/gm, ''); // table separator rows
  s = s.replace(/^\s*\|(.+)\|\s*$/gm, (_m, row) => row.split('|').map((c) => c.trim()).filter(Boolean).join(' │ '));
  s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '$1 ($2)');
  s = s.replace(/\*\*\*(.+?)\*\*\*/gs, '*_$1_*');
  s = s.replace(/\*\*(.+?)\*\*/gs, '*$1*');
  s = s.replace(/__(.+?)__/gs, '_$1_');
  s = s.replace(/~~(.+?)~~/gs, '~$1~');
  s = s.replace(/```[a-zA-Z0-9_-]*\n([\s\S]*?)```/g, (_m, body) => '```' + body.replace(/```/g, "'''").replace(/\n$/, '') + '```');
  s = s.replace(/\n{3,}/g, '\n\n');
  return s.trim();
}

export function formatDate(value, options = {}) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return 'unknown';
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric', ...options });
}

export function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
