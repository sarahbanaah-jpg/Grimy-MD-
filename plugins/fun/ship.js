import { SHIP_COMMENTS } from '../../lib/data/fun.js';
import { hashString } from '../../lib/utils/format.js';
import { normalizeJid } from '../../lib/utils/jid.js';
import { displayNameFor } from '../../lib/utils/group.js';

function names(ctx) {
  if (ctx.mentions.length >= 2) return ctx.mentions.slice(0, 2).map((j) => displayNameFor(ctx, normalizeJid(j)));
  const parts = ctx.text.split(/\s*(?:,|\||\+|&|\band\b)\s*/i).map((s) => s.trim()).filter(Boolean);
  if (parts.length >= 2) return parts.slice(0, 2);
  if (parts.length === 1) return [ctx.senderName, parts[0]];
  return null;
}

function bar(percent) {
  const filled = Math.round(percent / 10);
  return '▰'.repeat(filled) + '▱'.repeat(10 - filled);
}

export default {
  name: 'ship',
  aliases: ['love'],
  category: 'fun',
  description: 'Ship two names and get a compatibility score.',
  usage: '{p}ship <name> <name>   or   {p}ship @a @b',
  async run(ctx) {
    const pair = names(ctx);
    if (!pair) return ctx.reply(`💘 Usage: *${ctx.prefix}ship Ana, Sam*  or mention two people.`);
    const [a, b] = pair;
    const percent = 5 + (hashString([a.toLowerCase(), b.toLowerCase()].sort().join('|')) % 95);
    const tier = SHIP_COMMENTS.find(([lo, hi]) => percent >= lo && percent <= hi)?.[2] ?? 'Interesting.';
    await ctx.reply(`💘 *${a}* + *${b}*\n\n${bar(percent)} *${percent}%*\n_${tier}_`);
  },
};
