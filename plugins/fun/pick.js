import { pick } from '../../lib/utils/format.js';

export default {
  name: 'pick',
  aliases: ['choose'],
  category: 'fun',
  description: 'Pick a random option from a list.',
  usage: '{p}pick pizza, burger, sushi',
  async run(ctx) {
    const raw = ctx.text;
    if (!raw) return ctx.reply(`🎯 Give me options: *${ctx.prefix}pick pizza, burger, sushi*`);
    const options = raw.split(/\s*(?:,|\||\bor\b)\s*/i).map((s) => s.trim()).filter(Boolean);
    if (options.length < 2) return ctx.reply('🎯 Give me at least two options separated by commas.');
    await ctx.reply(`🎯 I pick: *${pick(options.slice(0, 50))}*`);
  },
};
