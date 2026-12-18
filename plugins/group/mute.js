import { ensureGroupAdmin } from '../../lib/utils/group.js';
export default {
  name: 'mute',
  aliases: ['close', 'lock'],
  category: 'group',
  description: 'Close the group so only admins can send messages.',
  usage: '{p}mute',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    await ctx.sock.groupSettingUpdate(ctx.chat, 'announcement');
    await ctx.reply('🔒 *Group locked.* Only admins can send messages now.');
  },
};
