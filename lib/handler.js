import { getContentType, isJidGroup, isJidNewsletter } from '@whiskeysockets/baileys';
import { config } from '../config.js';
import { normalizeJid, phoneFromJid } from './utils/jid.js';
import { unwrapMessage, getMessageText, getContextInfo, getQuoted, getMediaInfo, detectViewOnce } from './utils/message.js';
import { isOwnerUser, isBannedUser, isAllowedUser, getGroupMeta, findParticipant, isAdminRole, isBotAdmin, resolveSenderPn } from './permissions.js';
import { runAutomod } from './automod.js';
import { closest, truncate, code } from './utils/format.js';
import { commandUsage } from './help.js';

const COMMAND_TIMEOUT_MS = 60_000;
const NAME_RE = /^[a-z0-9][a-z0-9_-]{0,31}$/;

export function parseCommand(text, prefixes) {
  if (!text) return null;
  const trimmed = String(text).trim();
  if (!trimmed) return null;
  let prefix = null;
  let body = trimmed;
  if (prefixes.length) {
    const found = prefixes.find((p) => trimmed.startsWith(p));
    if (!found) return null;
    prefix = found;
    body = trimmed.slice(found.length).trim();
  }
  if (!body) return null;
  const match = body.match(/^(\S+)(?:\s+([\s\S]*))?$/);
  if (!match) return null;
  const name = match[1].toLowerCase();
  if (!NAME_RE.test(name)) return null;
  const rest = (match[2] ?? '').trim();
  return { name, args: rest ? rest.split(/\s+/) : [], text: rest, prefix };
}

function withTimeout(promise, ms, message) {
  let timer;
  const timeout = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms);
  });
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer));
}

function notifyPrivate(bot, chat) {
  if (bot.privateNotified.has(chat)) return;
  bot.privateNotified.add(chat);
  if (bot.privateNotified.size > 5000) bot.privateNotified.clear();
  bot.sock.sendMessage(chat, { text: '🔒 This is a private bot. Only its owner can use it.' }).catch(() => {});
}

export async function handleIncoming(bot, m, type) {
  if (type !== 'notify') return;
  const key = m.key ?? {};
  const chat = key.remoteJid;
  if (!chat || key.fromMe || !m.message) return;
  if (chat === 'status@broadcast' || isJidNewsletter(chat) || m.isGroupStatus) return;
  const rawMessage = m.message;
  const message = unwrapMessage(rawMessage);
  if (!message || !getContentType(message)) return;

  const isGroup = isJidGroup(chat);
  const sender = normalizeJid(isGroup ? key.participant ?? chat : chat);
  const senderPn = resolveSenderPn(key, isGroup);
  const candidates = [sender, senderPn].filter(Boolean);
  const isOwner = isOwnerUser(bot, ...candidates);

  if (!isOwner) {
    if (isBannedUser(bot, ...candidates)) return;
    const mode = bot.runtime.mode;
    if (mode === 'self') return;
    if (mode === 'private' && !isAllowedUser(bot, ...candidates)) return notifyPrivate(bot, chat);
  }

  bot.stats.messages++;
  bot.db.inc('stats.messages');

  const ctx = await buildContext(bot, { m, key, chat, isGroup, message, rawMessage, sender, senderPn, isOwner });
  try {
    if (await runAutomod(bot, ctx)) return;
  } catch (err) {
    bot.logger.warn({ err }, 'Automod failed');
  }

  const parsed = parseCommand(ctx.rawText, bot.runtime.prefixes);
  if (!parsed) return;
  await dispatch(bot, ctx, parsed);
}

async function buildContext(bot, base) {
  const { m, key, chat, isGroup, message, rawMessage, sender, senderPn, isOwner } = base;
  let groupMeta = null;
  let isAdminUser = false;
  let isSuperAdmin = false;
  let botIsAdmin = false;
  if (isGroup) {
    groupMeta = await getGroupMeta(bot, chat).catch((err) => {
      bot.logger.warn({ err, chat }, 'Could not fetch group metadata');
      return null;
    });
    const me = findParticipant(groupMeta, [sender, senderPn].filter(Boolean));
    isAdminUser = isAdminRole(me);
    isSuperAdmin = me?.admin === 'superadmin' || !!me?.isSuperAdmin;
    botIsAdmin = isBotAdmin(groupMeta, bot);
  }

  const contextInfo = getContextInfo(message);
  const quoted = getQuoted(message);
  const mentions = [...new Set((contextInfo?.mentionedJid ?? []).map(normalizeJid).filter(Boolean))];
  const rawText = getMessageText(message);
  const media = getMediaInfo(message);
  const prefix = bot.runtime.prefixes[0] ?? '';

  const ctx = {
    bot,
    sock: bot.sock,
    config,
    db: bot.db,
    logger: bot.logger,
    m,
    key,
    message,
    rawMessage,
    chat,
    isGroup,
    chatType: isGroup ? 'group' : 'dm',
    chatName: isGroup ? groupMeta?.subject ?? '' : m.pushName ?? 'private chat',
    sender,
    senderPn,
    senderPhone: phoneFromJid(senderPn ?? sender),
    senderName: m.pushName || 'User',
    isOwner,
    isAdmin: isAdminUser,
    isSuperAdmin,
    isBotAdmin: botIsAdmin,
    groupMeta,
    participants: groupMeta?.participants ?? [],
    rawText,
    mentions,
    quoted,
    media,
    viewOnce: detectViewOnce(rawMessage) || !!quoted?.isViewOnce,
    command: null,
    args: [],
    text: '',
    prefix: null,
  };

  ctx.send = (content, jid = chat, opts = {}) => bot.sock.sendMessage(jid, content, opts);
  ctx.reply = (content, opts = {}) => {
    const payload = typeof content === 'string' ? { text: content } : content;
    return bot.sock.sendMessage(chat, payload, { quoted: m, ...opts });
  };
  ctx.react = async (emoji) => {
    try {
      await bot.sock.sendMessage(chat, { react: { text: String(emoji), key } });
    } catch {
      /* reactions are best effort */
    }
  };
  ctx.deleteMsg = () => bot.sock.sendMessage(chat, { delete: key });
  ctx.typing = async () => {
    if (ctx._typingSent || !bot.runtime.simulateTyping) return;
    ctx._typingSent = true;
    try {
      await bot.sock.sendPresenceUpdate('composing', chat);
    } catch {
      /* ignore */
    }
  };
  ctx.download = (target = quoted?.message ?? message, type = 'buffer') => bot.downloadMedia(target, type);
  ctx.quotedTarget = () => quoted?.message ?? message;
  ctx.helpText = (plugin = ctx.plugin) => commandUsage(plugin, ctx.prefix || prefix);
  return ctx;
}

async function dispatch(bot, ctx, parsed) {
  const map = bot.plugins.map;
  const plugin = map.get(parsed.name);
  const prefix = parsed.prefix ?? bot.runtime.prefixes[0] ?? '';

  if (!plugin) {
    const guess = closest(parsed.name, [...map.keys()], parsed.name.length <= 4 ? 1 : 2);
    if (guess) return ctx.reply(`❓ Unknown command *${prefix}${parsed.name}*. Did you mean *${prefix}${guess}*?`).catch(() => {});
    if (!bot.runtime.prefixes.length) return;
    return;
  }

  ctx.plugin = plugin;
  ctx.command = parsed.name; // the alias the user actually typed (plugins can branch on it)
  ctx.args = parsed.args;
  ctx.text = parsed.text;
  ctx.prefix = prefix;

  if (!ctx.isOwner && plugin.cooldown !== 0) {
    const cooldown = plugin.cooldown ?? bot.runtime.cooldownMs;
    const last = bot.cooldowns.get(ctx.sender);
    if (last && Date.now() - last < cooldown) return;
    bot.cooldowns.set(ctx.sender, Date.now());
    if (bot.cooldowns.size > 10000) {
      for (const [key, at] of bot.cooldowns) if (Date.now() - at > 5 * 60_000) bot.cooldowns.delete(key);
    }
  }

  if (plugin.ownerOnly && !ctx.isOwner) return;
  if (plugin.groupOnly && !ctx.isGroup) return ctx.reply('❌ This command only works in groups.');
  if (plugin.privateOnly && ctx.isGroup) return ctx.reply('❌ This command only works in private chat.');
  if (plugin.adminOnly && ctx.isGroup && !(ctx.isAdmin || ctx.isSuperAdmin || ctx.isOwner)) {
    return ctx.reply('❌ Only group admins can use this command.');
  }
  if (plugin.botAdmin && ctx.isGroup && !ctx.isBotAdmin) {
    return ctx.reply('❌ I need to be an admin to do that. Promote me first.');
  }

  if (bot.runtime.readMessages) bot.sock.readMessages([ctx.key]).catch(() => {});

  const started = Date.now();
  try {
    await withTimeout(Promise.resolve(plugin.run(ctx)), COMMAND_TIMEOUT_MS, `The command took longer than ${COMMAND_TIMEOUT_MS / 1000}s and was cancelled.`);
    bot.stats.commands++;
    bot.db.inc('stats.commands');
    bot.commandCounts.set(plugin.name, (bot.commandCounts.get(plugin.name) ?? 0) + 1);
    bot.logger.info(
      { cmd: plugin.name, user: ctx.senderPhone || ctx.sender, chat: ctx.isGroup ? 'group' : 'private', ms: Date.now() - started },
      'command executed',
    );
  } catch (err) {
    bot.stats.errors = (bot.stats.errors ?? 0) + 1;
    bot.logger.error({ err, cmd: plugin.name, user: ctx.senderPhone || ctx.sender, jid: ctx.chat }, 'Command failed');
    const detail = ctx.isOwner ? code(truncate(err?.stack ?? String(err), 1500)) : truncate(err?.message ?? 'Unknown error', 200);
    await ctx.reply(`❌ *${plugin.name} failed*\n${detail}`).catch(() => {});
  } finally {
    if (ctx._typingSent) bot.sock.sendPresenceUpdate('paused', ctx.chat).catch(() => {});
  }
}
