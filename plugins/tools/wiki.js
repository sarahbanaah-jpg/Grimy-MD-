import { fetchJson, fetchBuffer, describeHttpError } from '../../lib/utils/http.js';
import { truncate } from '../../lib/utils/format.js';

export default {
  name: 'wiki',
  aliases: ['wikipedia'],
  category: 'tools',
  description: 'Quick summary from Wikipedia.',
  usage: '{p}wiki <topic>',
  cooldown: 3000,
  async run(ctx) {
    const topic = (ctx.text || ctx.quoted?.text || '').trim();
    if (!topic) return ctx.reply(`Usage: *${ctx.prefix}wiki <topic>*`);
    let data;
    try {
      data = await fetchJson(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(topic.replace(/\s+/g, '_'))}`);
    } catch (err) {
      if (err.status === 404) return ctx.reply(`❌ No Wikipedia article found for *${topic}*.`);
      throw new Error(describeHttpError(err));
    }
    if (data.type === 'disambiguation') return ctx.reply(`🤔 *${data.title}* is ambiguous. Try something more specific.`);
    const link = data.content_urls?.desktop?.page;
    const caption = `📚 *${data.title}*\n\n${truncate(data.extract ?? '', 1100)}${link ? `\n\n🔗 ${link}` : ''}`;
    const thumb = data.thumbnail?.source;
    if (thumb && /\.(jpe?g|png)$/i.test(thumb)) {
      try {
        const image = await fetchBuffer(thumb.replace(/\/(\d+)px-/, '/600px-'), { timeout: 10_000 });
        return ctx.reply({ image, caption });
      } catch {
        /* fall back to text */
      }
    }
    await ctx.reply(caption);
  },
};
