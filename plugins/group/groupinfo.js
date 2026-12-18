import { formatDate, truncate } from '../../lib/utils/format.js';
import { isAdminRole } from '../../lib/permissions.js';
import { normalizeJid } from '../../lib/utils/jid.js';
import { label } from '../../lib/utils/group.js';

export default {
  name: 'groupinfo',
  aliases: ['ginfo', 'gcinfo'],
  category: 'group',
  description: 'Show information about this group.',
  usage: '{p}groupinfo',
  groupOnly: true,
  async run(ctx) {
    const meta = ctx.groupMeta;
    if (!meta) return ctx.reply('❌ I could not load the group information.');
    const admins = ctx.participants.filter((p) => isAdminRole(p)).length;
    const owner = meta.ownerPn || meta.owner;
    await ctx.reply(
      `ℹ️ *${meta.subject}*\n\n` +
        `👥 Members: *${meta.size ?? ctx.participants.length}* (${admins} admins)\n` +
        `📝 Description: ${truncate(meta.desc || 'none', 300)}\n` +
        `🔒 Announce only: ${meta.announce ? 'yes' : 'no'}\n` +
        `🛡 Approval to join: ${meta.joinApprovalMode ? 'yes' : 'no'}\n` +
        `📅 Created: ${formatDate(meta.creation ? meta.creation * 1000 : Date.now())}\n` +
        `👑 Owner: ${owner ? label(normalizeJid(owner)) : 'unknown'}`,
    );
  },
};
