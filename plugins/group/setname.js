import { ensureGroupAdmin } from '../../lib/utils/group.js';

export default {
  name: 'setname',
  aliases: ['setsubject'],
  category: 'group',
  description: 'Change the group name.',
  usage: '{p}setname <new name>',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    const text = (ctx.text || ctx.quoted?.text || '').trim();
    if (!text) return ctx.reply(`Usage: *${ctx.prefix}setname <new name>*`);
    if (text.length > 25) return ctx.reply('❌ A group name can be at most 25 characters.');
    await ctx.sock.groupUpdateSubject(ctx.chat, text);
    await ctx.reply(`✅ *Group renamed to:* ${text}`);
  },
};
