import util from 'node:util';
import { code, truncate } from '../../lib/utils/format.js';

const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;

export default {
  name: 'eval',
  aliases: ['ev'],
  category: 'owner',
  description: 'Run JavaScript inside the bot process.',
  usage: '{p}eval <code>   (or reply to a message containing code)',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const source = ctx.text || ctx.quoted?.text;
    if (!source) return ctx.reply(`Usage: *${ctx.prefix}eval 1+1*`);
    if (source.length > 4000) return ctx.reply('❌ Code is too long (max 4000 characters).');
    let output;
    try {
      const fn = new AsyncFunction('ctx', 'bot', 'sock', 'db', 'config', 'util', '__source', '"use strict";\nreturn eval(__source);');
      const result = await fn(ctx, ctx.bot, ctx.sock, ctx.db, ctx.config, util, source);
      output = util.inspect(result, { depth: 2, maxStringLength: 1500, breakLength: 90 });
    } catch (err) {
      output = `Error: ${err?.stack ?? err}`;
    }
    await ctx.reply(code(truncate(output, 3500)));
  },
};
