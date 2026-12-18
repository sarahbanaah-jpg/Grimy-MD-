import { ensureGroupAdmin, label } from '../../lib/utils/group.js';
import { normalizeJid } from '../../lib/utils/jid.js';

export default {
  name: 'tagall',
  aliases: ['everyone'],
  category: 'group',
  description: 'Mention everyone in the group.',
  usage: '{p}tagall [message]',
  groupOnly: true,
  adminOnly: true,
  cooldown: 8000,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx, { needBotAdmin: false }))) return;
    const members = ctx.participants.filter((p) => p.phoneNumber || p.id);
    const jids = [...new Set(members.map((p) => normalizeJid(p.phoneNumber ?? p.id)))].filter((j) => j.includes('@'));
    if (!jids.length) return ctx.reply('❌ I could not read the member list of this group.');
    const lines = members.map((p) => `• ${label(normalizeJid(p.phoneNumber ?? p.id))}`).join('\n');
    const note = ctx.text ? `\n\n📢 ${ctx.text}` : '';
    await ctx.reply(`🔔 *Attention everyone*${note}\n\n${lines}`, { mentions: jids });
  },
};
