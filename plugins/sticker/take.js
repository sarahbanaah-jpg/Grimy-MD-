import { Sticker, extractMetadata } from 'wa-sticker-formatter';
import { config } from '../../config.js';
import { mediaTarget } from '../../lib/utils/media.js';

export default {
  name: 'take',
  aliases: ['wm', 'steal'],
  category: 'sticker',
  description: 'Change the pack name / author shown on a sticker.',
  usage: '{p}take <pack> | <author>  (reply to a sticker; leave both out to use my defaults)',
  cooldown: 5000,
  async run(ctx) {
    const target = mediaTarget(ctx, ['sticker']);
    if (!target) return ctx.reply(`🎭 Reply to a sticker with *${ctx.prefix}take*.`);
    const [packArg, authorArg] = (ctx.text || '').split('|').map((s) => s.trim()).filter(Boolean);
    const buffer = await ctx.download(target.message);
    const old = await extractMetadata(buffer).catch(() => ({}));
    const sticker = new Sticker(buffer, {
      pack: packArg || old['sticker-pack-name'] || config.sticker.pack,
      author: authorArg || old['sticker-pack-publisher'] || config.sticker.author,
      categories: Array.isArray(old.emojis) ? old.emojis : [],
    });
    await ctx.typing();
    await ctx.reply({ sticker: await sticker.build() });
  },
};
