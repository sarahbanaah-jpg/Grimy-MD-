import { fetchJson, describeHttpError } from '../../lib/utils/http.js';
import { truncate } from '../../lib/utils/format.js';

export default {
  name: 'lyrics',
  aliases: ['lyric'],
  category: 'tools',
  description: 'Find lyrics for a song.',
  usage: '{p}lyrics <song title> [artist]',
  cooldown: 5000,
  async run(ctx) {
    const query = (ctx.text || ctx.quoted?.text || '').trim();
    if (!query) return ctx.reply(`Usage: *${ctx.prefix}lyrics <song title> [artist]*`);
    let results;
    try {
      results = await fetchJson(`https://lrclib.net/api/search?q=${encodeURIComponent(query)}`);
    } catch (err) {
      throw new Error(describeHttpError(err));
    }
    const track = (Array.isArray(results) ? results : []).find((r) => r.plainLyrics);
    if (!track) return ctx.reply(`🔍 No lyrics found for *${query}*. Try adding the artist name.`);
    const body = truncate(track.plainLyrics.trim(), 3500, '\n\n… (truncated)');
    await ctx.reply(
      `🎵 *${track.trackName}* — ${track.artistName}` +
        `${track.albumName ? `\n💿 _${track.albumName}_` : ''}\n\n${body}\n\n_source: lrclib.net_`,
    );
  },
};
