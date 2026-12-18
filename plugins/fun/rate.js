import { RATE_COMMENTS } from '../../lib/data/fun.js';
import { hashString } from '../../lib/utils/format.js';

export default {
  name: 'rate',
  aliases: ['score'],
  category: 'fun',
  description: 'Rate something from 0 to 100.',
  usage: '{p}rate <something>',
  async run(ctx) {
    const thing = ctx.text || ctx.quoted?.text;
    if (!thing) return ctx.reply(`⭐ What should I rate? *${ctx.prefix}rate my playlist*`);
    const percent = hashString(thing.toLowerCase()) % 101;
    const tier = RATE_COMMENTS.find(([lo, hi]) => percent >= lo && percent <= hi)?.[2] ?? '';
    await ctx.reply(`⭐ *${thing.slice(0, 80)}*: *${percent}/100*\n_${tier}_`);
  },
};
