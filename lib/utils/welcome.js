import { ensureGroupAdmin } from './group.js';
import { DEFAULT_WELCOME, DEFAULT_GOODBYE, renderTemplate } from '../group-events.js';

/** Shared implementation for the `welcome` and `goodbye` commands. */
export async function welcomeCommand(ctx, kind) {
  if (!(await ensureGroupAdmin(ctx, { needBotAdmin: false }))) return;
  const settings = ctx.db.group(ctx.chat)[kind];
  const label = kind === 'welcome' ? 'Welcome' : 'Goodbye';
  const sub = (ctx.args[0] ?? '').toLowerCase();
  const p = ctx.prefix;

  if (!sub) {
    return ctx.reply(
      `👋 *${label} messages*: ${settings.enabled ? 'ON ✅' : 'OFF ❌'}\nText: ${settings.text ? 'custom' : 'default'}\n\n` +
        `• ${p}${kind} on / off\n• ${p}${kind} set <text>\n• ${p}${kind} reset\n• ${p}${kind} preview\n\n` +
        `Placeholders: {user} {group} {count} {desc} {prefix}`,
    );
  }
  if (sub === 'on') {
    ctx.db.groupSet(ctx.chat, { [kind]: { enabled: true } });
    return ctx.reply(`✅ ${label} messages are now *on*.`);
  }
  if (sub === 'off') {
    ctx.db.groupSet(ctx.chat, { [kind]: { enabled: false } });
    return ctx.reply(`❌ ${label} messages are now *off*.`);
  }
  if (sub === 'set') {
    const text = ctx.text.replace(/^set\s+/i, '').trim();
    if (!text) return ctx.reply(`Usage: *${p}${kind} set <text>*\nPlaceholders: {user} {group} {count}`);
    if (text.length > 900) return ctx.reply('❌ Text is too long (max 900 characters).');
    ctx.db.groupSet(ctx.chat, { [kind]: { text, enabled: true } });
    return ctx.reply(`✅ ${label} text saved and messages enabled.`);
  }
  if (sub === 'reset') {
    ctx.db.groupSet(ctx.chat, { [kind]: { text: null } });
    return ctx.reply(`✅ ${label} text reset to the default.`);
  }
  if (sub === 'preview') {
    const template = settings.text || (kind === 'welcome' ? DEFAULT_WELCOME : DEFAULT_GOODBYE);
    const text = renderTemplate(template, {
      user: '@' + ctx.senderPhone,
      group: ctx.chatName,
      count: ctx.participants.length,
      desc: (ctx.groupMeta?.desc ?? '').slice(0, 200),
      prefix: p,
    });
    return ctx.reply(`👀 *Preview* (not sent to the group):\n\n${text}`, { mentions: [ctx.sender] });
  }
  return ctx.reply(`❓ Unknown option *${sub}*. Use on, off, set, reset or preview.`);
}
