import { FACTS } from '../../lib/data/fun.js';
import { fetchJson } from '../../lib/utils/http.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'fact',
  aliases: ['facts'],
  category: 'fun',
  description: 'Tell a random fact.',
  usage: '{p}fact',
  async run(ctx) {
    let fact = null;
    try {
      const data = await fetchJson('https://uselessfacts.jsph.pl/api/v2/facts/random', { timeout: 6000 });
      fact = data?.text ?? null;
    } catch {
      fact = null;
    }
    await ctx.reply(`💡 ${fact || pick(FACTS)}`);
  },
};
