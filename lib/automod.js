import { normalizeJid, phoneFromJid } from './utils/jid.js';
import { autoDelete } from './utils/chat.js';

const LINK_RE =
  /(?:https?:\/\/|www\.)[^\s]+|(?:chat\.whatsapp\.com|wa\.me|whatsapp\.com\/channel|t\.me|telegram\.me|telegram\.dog|discord\.gg|discord\.com\/invite|fb\.me|fb\.com|facebook\.com\/groups)\/[^\s]+/i;

export const containsLink = (text) => LINK_RE.test(String(text ?? ''));

function warnKey(group, user) {
  return `${group}:${user}`;
}

/**
 * Group automod (anti-link). Returns true when the message was handled (deleted/kicked),
 * so the command handler should stop processing it.
 */
export async function runAutomod(bot, ctx) {
  if (!ctx.isGroup || ctx.isOwner) return false;
  const settings = bot.db.group(ctx.chat);
  const antilink = settings.antilink;
  if (!antilink?.enabled) return false;
  if (ctx.isAdmin || ctx.isSuperAdmin) return false;
  const text = ctx.rawText;
  if (!text || !containsLink(text)) return false;
  if (!ctx.isBotAdmin) {
    bot.logger.warn({ chat: ctx.chat }, 'Antilink is on but I am not an admin in this group');
    return false;
  }

  const action = antilink.action ?? 'delete';
  const target = normalizeJid(ctx.sender);
  const who = '@' + phoneFromJid(target);
  await ctx.deleteMsg().catch(() => {});

  if (action === 'kick') {
    await bot.sock.groupParticipantsUpdate(ctx.chat, [target], 'remove').catch(() => {});
    const sent = await ctx.reply(`👢 ${who} was removed for sharing links. (antilink)`, { mentions: [target] }).catch(() => null);
    autoDelete(bot, ctx.chat, sent, 8000);
    return true;
  }

  if (action === 'warn') {
    const key = warnKey(ctx.chat, target);
    const warnings = bot.db.get('warnings', {}) ?? {};
    const count = (Number(warnings[key]) || 0) + 1;
    warnings[key] = count;
    bot.db.set('warnings', warnings);
    const max = antilink.maxWarnings ?? 3;
    if (count >= max) {
      delete warnings[key];
      bot.db.set('warnings', warnings);
      await bot.sock.groupParticipantsUpdate(ctx.chat, [target], 'remove').catch(() => {});
      const sent = await ctx.reply(`👢 ${who} reached ${max}/${max} warnings and was removed. (antilink)`, { mentions: [target] }).catch(() => null);
      autoDelete(bot, ctx.chat, sent, 8000);
    } else {
      const sent = await ctx.reply(`⚠️ ${who}, links are not allowed here. Warning ${count}/${max}.`, { mentions: [target] }).catch(() => null);
      autoDelete(bot, ctx.chat, sent, 8000);
    }
    return true;
  }

  const sent = await ctx.reply(`🚫 ${who}, links are not allowed in this group.`, { mentions: [target] }).catch(() => null);
  autoDelete(bot, ctx.chat, sent, 6000);
  return true;
}
