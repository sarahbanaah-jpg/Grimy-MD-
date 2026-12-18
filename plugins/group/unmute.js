import { ensureGroupAdmin } from '../../lib/utils/group.js';
export default {
  name: 'unmute',
  aliases: ['open', 'unlock'],
  category: 'group',
  description: 'Open the group so everyone can send messages.',
  usage: '{p}unmute',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chat, 'not_announcement');
    await ctx.reply('🔓 *Group unlocked.* Everyone can send messages again.');
  },
};
