import sharp from 'sharp';
import { mediaTarget } from '../../lib/utils/media.js';

export default {
  name: 'toimage',
  aliases: ['toimg', 'topng'],
  category: 'sticker',
  description: 'Convert a sticker into a normal image.',
  usage: '{p}toimage  (reply to a sticker)',
  cooldown: 4000,
  async run(ctx) {
    const target = mediaTarget(ctx, ['sticker', 'image', 'video']);
    if (!target) return ctx.reply(`🖼 Reply to a sticker with *${ctx.prefix}toimage*.`);
    const buffer = await ctx.download(target.message);
    await ctx.typing();
    const png = await sharp(buffer, { animated: false, page: 0 }).png().toBuffer();
    await ctx.reply({ image: png, caption: `✅ Converted by ${ctx.bot.runtime.botName}` });
  },
};
