import { jidNormalizedUser } from '@whiskeysockets/baileys';

/** Strip device suffix: "123:4@s.whatsapp.net" -> "123@s.whatsapp.net". Safe for @lid too. */
export function normalizeJid(jid) {
  if (!jid) return '';
  const s = String(jid).trim();
  if (!s.includes('@')) return s;
  try {
    return jidNormalizedUser(s);
  } catch {
    return s.split(':')[0] + '@' + s.split('@')[1];
  }
}

export const isPnJid = (jid) => /^\d{7,16}@s\.whatsapp\.net$/.test(normalizeJid(jid));
export const isLidJid = (jid) => /^\d{5,20}@lid$/.test(normalizeJid(jid));

export function phoneFromJid(jid) {
  const s = normalizeJid(jid);
  if (!s) return '';
  return (s.includes('@') ? s.split('@')[0] : s).replace(/\D/g, '');
}

export function phoneToJid(phone) {
  const digits = String(phone ?? '').replace(/[^0-9]/g, '').replace(/^00/, '');
  if (!/^\d{7,15}$/.test(digits)) return null;
  return `${digits}@s.whatsapp.net`;
}

export const sameJid = (a, b) => !!a && !!b && normalizeJid(a) === normalizeJid(b);

export function mentionText(jid) {
  return '@' + phoneFromJid(jid);
}

/** "@2348012345678" is a valid target for admin commands. */
export function jidFromArg(arg) {
  const s = String(arg ?? '').replace(/^@/, '').trim();
  if (s.includes('@')) {
    const j = normalizeJid(s);
    return j.includes('@s.whatsapp.net') || j.includes('@lid') ? j : null;
  }
  return phoneToJid(s);
}
