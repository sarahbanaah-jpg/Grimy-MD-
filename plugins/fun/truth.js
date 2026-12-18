import { TRUTHS } from '../../lib/data/fun.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'truth',
  aliases: ['truths'],
  category: 'fun',
  description: 'Ask a truth question.',
  usage: '{p}truth',
  async run(ctx) {
    await ctx.reply(`😳 *Truth:* ${pick(TRUTHS)}`);
  },
};
