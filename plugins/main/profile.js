import { fetchBuffer } from '../../lib/utils/http.js';
import { normalizeJid, phoneFromJid } from '../../lib/utils/jid.js';
import { displayNameFor } from '../../lib/utils/group.js';

export default {
  name: 'profile',
  aliases: ['pp', 'getpp'],
  category: 'main',
  description: 'Show the profile picture of you or someone else.',
  usage: '{p}profile [@user or reply]',
  cooldown: 5000,
  async run(ctx) {
    const target = normalizeJid(ctx.mentions[0] ?? ctx.quoted?.sender ?? ctx.sender);
    const name = displayNameFor(ctx, target);
    const caption = `👤 *${name}*\n📞 +${phoneFromJid(target)}`;
    const url = await ctx.sock.profilePictureUrl(target, 'image').catch(() => null);
    if (!url) return ctx.reply(`${caption}\n\n_This user has no profile picture._`);
    await ctx.typing();
    try {
      const image = await fetchBuffer(url, { timeout: 10_000 });
      return ctx.reply({ image, caption });
    } catch {
      return ctx.reply({ image: { url }, caption });
    }
  },
};
