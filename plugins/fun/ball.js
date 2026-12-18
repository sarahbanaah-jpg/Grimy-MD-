import { BALL } from '../../lib/data/fun.js';
import { pick } from '../../lib/utils/format.js';

export default {
  name: '8ball',
  aliases: ['eightball', 'magic8'],
  category: 'fun',
  description: 'Ask the magic 8-ball a yes/no question.',
  usage: '{p}8ball <question>',
  async run(ctx) {
    const question = ctx.text;
    if (!question) return ctx.reply(`🎱 Ask a yes/no question: *${ctx.prefix}8ball will I win the lottery?*`);
    await ctx.reply(`🎱 *${question.slice(0, 200)}*\n\n🎯 _${pick(BALL)}_`);
  },
};
