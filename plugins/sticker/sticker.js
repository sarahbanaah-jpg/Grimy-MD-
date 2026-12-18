import { Sticker, StickerTypes } from 'wa-sticker-formatter';
import { config } from '../../config.js';
import { mediaTarget } from '../../lib/utils/media.js';

const TYPES = { full: StickerTypes.FULL, crop: StickerTypes.CROPPED, circle: StickerTypes.CIRCLE, rounded: StickerTypes.ROUNDED };

export default {
  name: 'sticker',
  aliases: ['s', 'stiker', 'make'],
  category: 'sticker',
  description: 'Turn an image, GIF or short video into a WhatsApp sticker.',
  usage: '{p}sticker [full|crop|circle|rounded]  (reply to or attach media)',
  cooldown: 5000,
  async run(ctx) {
    const target = mediaTarget(ctx, ['image', 'video', 'sticker']);
    if (!target) {
      return ctx.reply(`🖼 Reply to an image, GIF or short video with *${ctx.prefix}sticker*, or send it with the command as the caption.`);
    }
    if (target.info.type === 'sticker') {
      return ctx.reply(`😅 That is already a sticker. Try *${ctx.prefix}toimage* or *${ctx.prefix}take* instead.`);
    }
    const flag = (ctx.args[0] ?? '').toLowerCase();
    const type = TYPES[flag] ?? StickerTypes.DEFAULT;
    await ctx.typing();
    const buffer = await ctx.download(target.message);
    const animated = target.info.type === 'video' || !!target.info.isAnimated;
    const sticker = new Sticker(buffer, {
      pack: config.sticker.pack,
      author: config.sticker.author,
      type,
      quality: config.sticker.quality,
      fps: 15,
      maxDuration: config.sticker.maxDurationSec,
      maxSize: 900 * 1024,
    });
    let output;
    try {
      output = await sticker.build();
    } catch (err) {
      if (/ffmpeg/i.test(err.message)) {
        throw new Error('Animated stickers need ffmpeg. Install it (sudo apt install ffmpeg) or send a static image instead.');
      }
      throw err;
    }
    await ctx.reply({ sticker: output });
    if (animated) ctx.react('🎞️');
  },
};
