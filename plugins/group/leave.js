import { sleep } from '../../lib/utils/format.js';

export default {
  name: 'leave',
  aliases: ['gtfo'],
  category: 'group',
  description: 'Make the bot leave this group.',
  usage: '{p}leave',
  groupOnly: true,
  adminOnly: true,
  async run(ctx) {
    if (!(ctx.isOwner || ctx.isAdmin || ctx.isSuperAdmin)) return ctx.reply('❌ Only group admins can ask me to leave.');
    await ctx.reply(`👋 Leaving *${ctx.chatName}*. Goodbye!`);
    await sleep(800);
    await ctx.sock.groupLeave(ctx.chat);
  },
};
