import { mediaTarget } from '../../lib/utils/media.js';

export default {
  name: 'setpp',
  aliases: ['setbotpp', 'botpp'],
  category: 'owner',
  description: 'Set the profile picture of the bot account.',
  usage: '{p}setpp  (reply to an image)',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const target = mediaTarget(ctx, ['image', 'sticker']);
    if (!target) return ctx.reply(`🖼 Reply to an image with *${ctx.prefix}setpp*.`);
    const buffer = await ctx.download(target.message);
    await ctx.typing();
    await ctx.sock.updateProfilePicture(ctx.sock.user.id, { url: buffer });
    await ctx.reply('✅ Profile picture updated.');
  },
};
