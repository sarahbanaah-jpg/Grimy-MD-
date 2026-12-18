import { normalizeJid, phoneFromJid, jidFromArg } from './jid.js';

/** Collect target JIDs from mentions, the quoted message and plain phone numbers. */
export function targetsFrom(ctx, { keepSelf = false } = {}) {
  const targets = new Map();
  for (const j of ctx.mentions) targets.set(normalizeJid(j), true);
  if (ctx.quoted?.sender) targets.set(normalizeJid(ctx.quoted.sender), true);
  for (const arg of ctx.args) {
    const jid = jidFromArg(arg);
    if (jid) targets.set(normalizeJid(jid), true);
  }
  if (!keepSelf) targets.delete(normalizeJid(ctx.sender));
  return [...targets.keys()].filter((j) => j && j.includes('@'));
}

const STATUS_TEXT = {
  200: 'done',
  403: 'not allowed (admin/member rules)',
  404: 'not found',
  406: 'not accepted',
  409: 'already in that state',
  500: 'server error',
};
const STATUS_ICON = { 200: '✅', 403: '⛔', 404: '🔍', 406: '⚠️', 409: 'ℹ️', 500: '💥' };

export function describeStatus(status) {
  const code = Number(status);
  return { icon: STATUS_ICON[code] ?? '❔', text: STATUS_TEXT[code] ?? String(status ?? 'unknown') };
}

/** Guard shared by group-admin plugins. Replies with the reason when it fails. */
export async function ensureGroupAdmin(ctx, { needBotAdmin = true } = {}) {
  if (!ctx.isGroup) {
    await ctx.reply('❌ This command only works in groups.');
    return false;
  }
  if (!ctx.isOwner && !(ctx.isAdmin || ctx.isSuperAdmin)) {
    await ctx.reply('❌ Only group admins can use this command.');
    return false;
  }
  if (needBotAdmin && !ctx.isBotAdmin) {
    await ctx.reply('❌ I need to be an admin to do that. Promote me first.');
    return false;
  }
  return true;
}

export function label(jid) {
  return '@' + phoneFromJid(jid);
}

export async function updateParticipants(ctx, action, verb) {
  if (!(await ensureGroupAdmin(ctx))) return;
  const targets = targetsFrom(ctx);
  if (!targets.length) {
    await ctx.reply('❌ Mention someone, reply to their message, or type their number with country code.');
    return;
  }
  if (targets.length > 5) {
    await ctx.reply('❌ I can only handle up to 5 people at once.');
    return;
  }
  await ctx.typing();
  let results;
  try {
    results = await ctx.sock.groupParticipantsUpdate(ctx.chat, targets, action);
  } catch (err) {
    await ctx.reply(`❌ WhatsApp refused the request: ${err?.message ?? err}`);
    return;
  }
  const lines = (Array.isArray(results) ? results : []).map((r, i) => {
    const jid = normalizeJid(r?.jid ?? targets[i]);
    const s = describeStatus(r?.status);
    return `${s.icon} ${label(jid)} — ${s.text}`;
  });
  await ctx.reply(`${verb}\n${lines.join('\n')}`.trim(), { mentions: targets });
}

/** Best human name we know for a JID (group participant name, else pushName, else number). */
export function displayNameFor(ctx, jid) {
  const j = normalizeJid(jid);
  const p = ctx.participants.find(
    (x) => normalizeJid(x.id) === j || (x.lid && normalizeJid(x.lid) === j) || (x.phoneNumber && normalizeJid(x.phoneNumber) === j),
  );
  if (p?.name || p?.notify) return p.name || p.notify;
  if (j === normalizeJid(ctx.sender)) return ctx.senderName;
  return '+' + phoneFromJid(j);
}
