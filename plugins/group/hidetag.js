import { ensureGroupAdmin } from '../../lib/utils/group.js';
import { normalizeJid } from '../../lib/utils/jid.js';

export default {
  name: 'hidetag',
  aliases: ['ht', 'silent'],
  category: 'group',
  description: 'Mention everyone without showing their names.',
  usage: '{p}hidetag <message>',
  groupOnly: true,
  adminOnly: true,
  cooldown: 8000,
  async run(ctx) {
    if (!(await ensureGroupAdmin(ctx, { needBotAdmin: false }))) return;
    const jids = [...new Set(ctx.participants.map((p) => normalizeJid(p.phoneNumber ?? p.id)))].filter((j) => j.includes('@'));
    if (!jids.length) return ctx.reply('❌ I could not read the member list of this group.');
    await ctx.reply(ctx.text || '📢 Attention', { mentions: jids });
  },
};
