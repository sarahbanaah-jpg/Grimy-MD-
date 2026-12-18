import { MEME_SUBREDDITS } from '../../lib/data/fun.js';
import { fetchJson } from '../../lib/utils/http.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'meme',
  aliases: ['memes'],
  category: 'fun',
  description: 'Send a random meme.',
  usage: '{p}meme',
  cooldown: 4000,
  async run(ctx) {
    await ctx.typing();
    for (let i = 0; i < 3; i++) {
      const subreddit = ctx.args[0] && /^\w+$/.test(ctx.args[0]) ? ctx.args[0] : pick(MEME_SUBREDDITS);
      try {
        const data = await fetchJson(`https://meme-api.com/gimme/${subreddit}`, { timeout: 8000 });
        if (data?.nsfw || !data?.url) continue;
        return await ctx.reply({ image: { url: data.url }, caption: `😂 *${data.title}*\n_r/${data.subreddit}_` });
      } catch {
        continue;
      }
    }
    return ctx.reply('😢 I could not find a meme right now. Try again in a moment.');
  },
};
