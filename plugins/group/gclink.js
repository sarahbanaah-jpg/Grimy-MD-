import { ensureGroupAdmin } from '../../lib/utils/group.js';

export default {
  name: 'gclink',
  aliases: ['link', 'invite'],
  category: 'group',
  description: 'Get the invite link of this group.',
  usage: '{p}gclink',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    const code = await ctx.sock.groupInviteCode(ctx.chat);
    await ctx.reply(`🔗 *Invite link*\nhttps://chat.whatsapp.com/${code}`);
  },
};
