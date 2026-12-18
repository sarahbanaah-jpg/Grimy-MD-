import { QUOTES } from '../../lib/data/fun.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'quote',
  aliases: ['inspire'],
  category: 'fun',
  description: 'Random inspirational quote.',
  usage: '{p}quote',
  async run(ctx) {
    const [text, author] = pick(QUOTES);
    await ctx.reply(`❝ _${text}_\n\n— *${author}*`);
  },
};
