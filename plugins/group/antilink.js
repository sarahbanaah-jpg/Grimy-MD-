import { ensureGroupAdmin } from '../../lib/utils/group.js';

const ACTIONS = ['delete', 'warn', 'kick'];

export default {
  name: 'antilink',
  aliases: ['autolink'],
  category: 'group',
  description: 'Delete links posted by non-admins, or warn/kick the poster.',
  usage: '{p}antilink on|off|set delete|warn|kick|max <2-10>',
  groupOnly: true,
  adminOnly: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx, { needBotAdmin: false }))) return;
    const current = ctx.db.group(ctx.chat).antilink;
    const sub = (ctx.args[0] ?? '').toLowerCase();
    const p = ctx.prefix;
    const notAdmin = !ctx.isBotAdmin ? '\n⚠️ Promote me to admin so I can delete links.' : '';

    if (!sub) {
      return ctx.reply(
        `🔗 *Antilink*: ${current.enabled ? 'ON ✅' : 'OFF ❌'}\n` +
          `Action: *${current.action}*${current.action === 'warn' ? ` (kick after ${current.maxWarnings} warnings)` : ''}${notAdmin}\n\n` +
          `• ${p}antilink on / off\n• ${p}antilink set delete|warn|kick\n• ${p}antilink max <2-10>`,
      );
    }
    if (sub === 'on') {
      ctx.db.groupSet(ctx.chat, { antilink: { enabled: true } });
      return ctx.reply(`✅ Antilink is *on* (action: *${current.action}*).${notAdmin}`);
    }
    if (sub === 'off') {
      ctx.db.groupSet(ctx.chat, { antilink: { enabled: false } });
      return ctx.reply('❌ Antilink is *off*.');
    }
    if (sub === 'set') {
      const action = (ctx.args[1] ?? '').toLowerCase();
      if (!ACTIONS.includes(action)) return ctx.reply(`Usage: *${p}antilink set delete|warn|kick*`);
      ctx.db.groupSet(ctx.chat, { antilink: { action, enabled: true } });
      return ctx.reply(`✅ Antilink action set to *${action}* and enabled.${notAdmin}`);
    }
    if (sub === 'max') {
      const n = parseInt(ctx.args[1], 10);
      if (!(n >= 2 && n <= 10)) return ctx.reply(`Usage: *${p}antilink max <2-10>*`);
      ctx.db.groupSet(ctx.chat, { antilink: { maxWarnings: n } });
      return ctx.reply(`✅ Warnings before a kick: *${n}*.`);
    }
    return ctx.reply(`❓ Unknown option *${sub}*. Use on, off, set or max.`);
  },
};
