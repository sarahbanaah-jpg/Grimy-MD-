import { ownerNumbers } from '../../lib/permissions.js';
import { phoneFromJid, jidFromArg, normalizeJid } from '../../lib/utils/jid.js';

export default {
  name: 'owners',
  aliases: ['addowner', 'removeowner', 'ownerlist'],
  category: 'owner',
  description: 'Manage owners: list them, add or remove an owner number.',
  usage: '{p}owners   |   {p}addowner @user|<number>   |   {p}removeowner <number>',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const action = ctx.command;
    const list = ctx.db.get('owners', []) ?? [];
    const jid = jidFromArg(ctx.args[0] ?? '') || (ctx.quoted?.sender ? normalizeJid(ctx.quoted.sender) : null);
    const number = jid ? phoneFromJid(jid) : null;

    if (action === 'addowner') {
      if (!number) return ctx.reply(`Usage: *${ctx.prefix}addowner @user* or *${ctx.prefix}addowner 2348012345678*`);
      if (ownerNumbers(ctx.bot).includes(number)) return ctx.reply(`ℹ️ +${number} is already an owner.`);
      ctx.db.set('owners', [...list, number]);
      return ctx.reply(`✅ +${number} is now an owner.`);
    }
    if (action === 'removeowner') {
      if (!number) return ctx.reply(`Usage: *${ctx.prefix}removeowner 2348012345678*`);
      if (list.includes(number)) {
        ctx.db.set('owners', list.filter((n) => n !== number));
        return ctx.reply(`✅ +${number} was removed. (Owners from .env must be removed there.)`);
      }
      return ctx.reply('ℹ️ That number was not added with this command (it may come from OWNER_NUMBERS in .env).');
    }
    const numbers = ownerNumbers(ctx.bot);
    await ctx.reply(numbers.length ? `👑 *Owners*\n${numbers.map((n) => `• +${n}`).join('\n')}` : '❌ No owners are configured.');
  },
};
