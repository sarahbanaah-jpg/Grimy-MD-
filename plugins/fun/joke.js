import { JOKES } from '../../lib/data/fun.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: 'joke',
  aliases: ['jokes'],
  category: 'fun',
  description: 'Tell a joke.',
  usage: '{p}joke',
  async run(ctx) {
    const [setup, punch] = pick(JOKES);
    await ctx.reply(punch ? `${setup}\n\n_${punch}_` : setup);
  },
};
