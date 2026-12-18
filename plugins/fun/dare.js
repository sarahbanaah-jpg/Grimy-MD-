import { DARES } from '../../lib/data/fun.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'dare',
  aliases: ['dares'],
  category: 'fun',
  description: 'Give a dare.',
  usage: '{p}dare',
  async run(ctx) {
    await ctx.reply(`🔥 *Dare:* ${pick(DARES)}`);
  },
};
