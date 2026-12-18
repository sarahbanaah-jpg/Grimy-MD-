import { ensureGroupAdmin } from '../../lib/utils/group.js';

export default {
  name: 'setdesc',
  aliases: ['setdescription'],
  category: 'group',
  description: 'Change the group description.',
  usage: '{p}setdesc <text>',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    const text = (ctx.text || ctx.quoted?.text || '').trim();
    if (!text) return ctx.reply(`Usage: *${ctx.prefix}setdesc <text>*`);
    if (text.length > 500) return ctx.reply('❌ The description can be at most 500 characters.');
    await ctx.sock.groupUpdateDescription(ctx.chat, text);
    await ctx.reply('✅ *Group description updated.*');
  },
};
