import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnvFile } from './lib/utils/env.js';

const root = path.dirname(fileURLToPath(import.meta.url));
loadEnvFile(path.join(root, '.env'));

const env = process.env;
const bool = (v, d = false) => (v === undefined || v === '' ? d : /^(1|true|yes|on)$/i.test(String(v).trim()));
const num = (v, d) => {
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) ? n : d;
};
const csv = (v, d = []) => (v ? String(v).split(',').map((s) => s.trim()).filter(Boolean) : d);

/** Strip everything except digits (drops '+', spaces, dashes, '00' prefix). */
export const cleanPhone = (v) => String(v ?? '').replace(/[^0-9]/g, '').replace(/^00/, '');

const prefixRaw = (env.PREFIX ?? '.').trim();
const prefixes = prefixRaw.toLowerCase() === 'none' ? [] : [...new Set(prefixRaw.replace(/\s+/g, ''))];

const MODES = ['public', 'self', 'private'];
const mode = (env.BOT_MODE ?? 'public').trim().toLowerCase();

export const config = Object.freeze({
  bot: {
    name: env.BOT_NAME?.trim() || 'grimy MD',
    shortName: env.BOT_SHORT_NAME?.trim() || 'grimy',
    version: '1.0.0',
    description: 'A multi-device WhatsApp bot powered by Baileys.',
    author: env.BOT_AUTHOR?.trim() || 'grimy',
  },
  root,
  sessionDir: path.resolve(root, env.SESSION_DIR?.trim() || 'session'),
  dataDir: path.resolve(env.DATA_DIR?.trim() || path.join(root, 'data')),
  logDir: path.resolve(root, 'logs'),
  prefixes,
  mode: MODES.includes(mode) ? mode : 'public',
  owners: csv(env.OWNER_NUMBERS ?? env.OWNER_NUMBER).map(cleanPhone).filter(Boolean),
  ownerName: env.OWNER_NAME?.trim() || 'Owner',
  pairing: {
    enabled: bool(env.USE_PAIRING_CODE, false),
    phoneNumber: cleanPhone(env.PHONE_NUMBER),
  },
  connection: {
    autoReconnect: !bool(env.DISABLE_AUTO_RECONNECT, false),
    maxReconnectDelayMs: num(env.MAX_RECONNECT_DELAY_MS, 30000),
    notifyOwnerOnConnect: bool(env.NOTIFY_ON_CONNECT, true),
    readMessages: bool(env.READ_MESSAGES, true),
    simulateTyping: bool(env.SIMULATE_TYPING, true),
    rejectCalls: bool(env.REJECT_CALLS, true),
  },
  commandCooldownMs: num(env.COMMAND_COOLDOWN_MS, 1200),
  ai: {
    apiKey: (env.AI_API_KEY || env.OPENAI_API_KEY || '').trim(),
    baseUrl: (env.AI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, ''),
    model: env.AI_MODEL?.trim() || 'gpt-4o-mini',
    imageModel: env.AI_IMAGE_MODEL?.trim() || 'gpt-image-1',
    systemPrompt:
      env.AI_SYSTEM_PROMPT?.trim() ||
      'You are grimy MD, a witty, friendly WhatsApp assistant. Answer concisely in the language the user writes in. ' +
      'Format replies for WhatsApp: *bold*, _italic_, ```monospace```. Never use Markdown headings or tables.',
    historyLimit: num(env.AI_HISTORY_LIMIT, 12),
    maxTokens: num(env.AI_MAX_TOKENS, 900),
  },
  sticker: {
    pack: env.STICKER_PACK?.trim() || 'grimy MD',
    author: env.STICKER_AUTHOR?.trim() || 'grimy',
    quality: Math.min(100, Math.max(10, num(env.STICKER_QUALITY, 85))),
    maxDurationSec: num(env.STICKER_MAX_DURATION, 8),
  },
  github: { token: (env.GITHUB_TOKEN || '').trim() },
  httpTimeoutMs: num(env.HTTP_TIMEOUT_MS, 15000),
  logLevel: env.LOG_LEVEL?.trim() || 'info',
  baileysLogLevel: env.BAILEYS_LOG_LEVEL?.trim() || 'silent',
});

export default config;
