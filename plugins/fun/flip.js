import { randomInt } from '../../lib/utils/format.js';

export default {
  name: 'flip',
  aliases: ['coin', 'coinflip'],
  category: 'fun',
  description: 'Flip a coin.',
  usage: '{p}flip',
  async run(ctx) {
    await ctx.reply(randomInt(0, 1) ? '🪙 *Heads!*' : '🪙 *Tails!*');
  },
};
