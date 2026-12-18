import { config } from '../config.js';
import { normalizeJid, phoneFromJid, isPnJid } from './utils/jid.js';

export function ownerNumbers(bot) {
  const list = [...(config.owners ?? []), ...((bot?.db?.get('owners', []) ?? []))];
  return [...new Set(list.map((p) => String(p).replace(/\D/g, '')).filter(Boolean))];
}

export function isOwnerUser(bot, ...candidates) {
  const owners = ownerNumbers(bot);
  if (!owners.length) return false;
  return candidates.some((c) => {
    if (!c) return false;
    const digits = phoneFromJid(c);
    return digits && owners.includes(digits);
  });
}

export function isBannedUser(bot, ...candidates) {
  const banned = bot?.db?.get('banned', {}) ?? {};
  return candidates.some((c) => c && banned[normalizeJid(c)]);
}

export function isAllowedUser(bot, ...candidates) {
  const list = bot?.db?.get('allowed.users', []) ?? [];
  return candidates.some((c) => c && list.includes(phoneFromJid(c)));
}

const GROUP_CACHE_MS = 60_000;

/** Group metadata with a short-lived cache (also used by Baileys for sending). */
export async function getGroupMeta(bot, jid, { force = false } = {}) {
  const hit = bot.groupCache.get(jid);
  if (!force && hit && Date.now() - hit.at < GROUP_CACHE_MS) return hit.meta;
  const meta = await bot.sock.groupMetadata(jid);
  bot.groupCache.set(jid, { at: Date.now(), meta });
  return meta;
}

export function findParticipant(meta, candidates) {
  const ids = candidates.filter(Boolean).map(normalizeJid);
  if (!ids.length) return null;
  return (meta?.participants ?? []).find((p) => {
    return (
      ids.includes(normalizeJid(p.id)) ||
      (p.lid && ids.includes(normalizeJid(p.lid))) ||
      (p.phoneNumber && ids.includes(normalizeJid(p.phoneNumber)))
    );
  }) ?? null;
}

export const isAdminRole = (p) => !!p && (p.admin === 'admin' || p.admin === 'superadmin' || !!p.isAdmin || !!p.isSuperAdmin);

export function botIds(bot) {
  const user = bot?.sock?.user;
  return [user?.id, user?.lid].filter(Boolean).map(normalizeJid);
}

export const isBotAdmin = (meta, bot) => isAdminRole(findParticipant(meta, botIds(bot)));

/** Resolve the phone-number (PN) JID of the sender when WhatsApp gives us one. */
export function resolveSenderPn(key, isGroup) {
  const part = isGroup ? key.participant : key.remoteJid;
  const alt = isGroup ? key.participantAlt : key.remoteJidAlt;
  if (part && isPnJid(part)) return normalizeJid(part);
  if (alt && isPnJid(alt)) return normalizeJid(alt);
  return null;
}
