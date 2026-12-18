import { randomInt } from '../../lib/utils/format.js';

export default {
  name: 'roll',
  aliases: ['dice'],
  category: 'fun',
  description: 'Roll dice (default: one six-sided die).',
  usage: '{p}roll [NdM]   e.g. {p}roll 2d6',
  async run(ctx) {
    const input = (ctx.args[0] ?? '').toLowerCase();
    const match = input.match(/^(\d{0,2})d(\d{1,4})$/);
    const count = match ? Math.min(Math.max(parseInt(match[1] || '1', 10), 1), 20) : 1;
    const sides = match ? Math.min(Math.max(parseInt(match[2], 10), 2), 1000) : 6;
    const rolls = Array.from({ length: count }, () => randomInt(1, sides));
    const total = rolls.reduce((a, b) => a + b, 0);
    const faces = ['', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅'];
    const pretty = sides === 6 && count <= 6 ? ' ' + rolls.map((r) => faces[r]).join(' ') : '';
    await ctx.reply(`🎲 Rolling *${count}d${sides}*${pretty}\n\n${rolls.join(' + ')} = *${total}*`);
  },
};
