import { getMediaInfo } from '../../lib/utils/message.js';

export default {
  name: 'vv',
  aliases: ['viewonce', 'reveal'],
  category: 'tools',
  description: 'Resend a view-once photo, video or voice note.',
  usage: '{p}vv  (reply to a view-once message)',
  cooldown: 4000,
  async run(ctx) {
    const candidates = [];
    if (ctx.quoted) candidates.push({ message: ctx.quoted.message, viewOnce: ctx.quoted.isViewOnce });
    candidates.push({ message: ctx.message, viewOnce: ctx.viewOnce || !!ctx.media?.viewOnce });
    const found = candidates.find((c) => c.message && c.viewOnce && getMediaInfo(c.message));
    if (!found) return ctx.reply('👀 Reply to a *view-once* photo, video or voice note with this command.');
    const info = getMediaInfo(found.message);
    const buffer = await ctx.download(found.message);
    const caption = `${info.caption ? info.caption + '\n\n' : ''}_— revealed by ${ctx.bot.runtime.botName}_`;
    if (info.type === 'image') return ctx.reply({ image: buffer, caption });
    if (info.type === 'video') return ctx.reply({ video: buffer, caption, mimetype: info.mime });
    if (info.type === 'audio') return ctx.reply({ audio: buffer, mimetype: info.mime, ptt: info.isPtt });
    return ctx.reply('❓ I can only reveal photos, videos and voice notes.');
  },
};
