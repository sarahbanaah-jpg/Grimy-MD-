import { ensureGroupAdmin } from '../../lib/utils/group.js';

export default {
  name: 'resetlink',
  aliases: ['revokelink', 'resetgclink'],
  category: 'group',
  description: 'Revoke the current invite link and create a new one.',
  usage: '{p}resetlink',
  groupOnly: true,
  adminOnly: true,
  botAdmin: true,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx))) return;
    const code = await ctx.sock.groupRevokeInvite(ctx.chat);
    await ctx.reply(`🔄 *Old link revoked.* New invite link:\nhttps://chat.whatsapp.com/${code}`);
  },
};
