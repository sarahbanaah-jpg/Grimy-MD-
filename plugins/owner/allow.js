import { ownerNumbers } from '../../lib/permissions.js';
import { phoneFromJid, jidFromArg, normalizeJid } from '../../lib/utils/jid.js';

export default {
  name: 'allow',
  aliases: ['allowlist', 'disallow', 'unallow'],
  category: 'owner',
  description: 'Manage users allowed to use the bot in private mode: allow, disallow, allowlist.',
  usage: '{p}allow @user|<number>   |   {p}disallow <number>   |   {p}allowlist',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const action = ctx.command;
    const list = ctx.db.get('allowed.users', []) ?? [];
    const jid = jidFromArg(ctx.args[0] ?? '') || (ctx.quoted?.sender ? normalizeJid(ctx.quoted.sender) : null);
    const number = jid ? phoneFromJid(jid) : null;

    if (action === 'allowlist') {
      return ctx.reply(list.length ? `✅ *Allowed users (${list.length})*\n${list.map((n) => `• +${n}`).join('\n')}` : '📭 Nobody is allowed yet (owners always are).');
    }
    if (!number) return ctx.reply(`Usage: *${ctx.prefix}${action} @user* or *${ctx.prefix}${action} 2348012345678*`);
    if (action === 'allow') {
      if (ownerNumbers(ctx.bot).includes(number)) return ctx.reply('ℹ️ Owners already have access.');
      if (list.includes(number)) return ctx.reply(`ℹ️ +${number} is already allowed.`);
      ctx.db.set('allowed.users', [...list, number]);
      return ctx.reply(`✅ +${number} can now use the bot (private mode only).`);
    }
    ctx.db.set('allowed.users', list.filter((n) => n !== number));
    return ctx.reply(`✅ +${number} was removed from the allow list.`);
  },
};
