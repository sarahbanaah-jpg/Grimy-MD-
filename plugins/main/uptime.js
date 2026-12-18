import { formatDuration } from '../../lib/utils/format.js';

export default {
  name: 'uptime',
  aliases: ['up'],
  category: 'main',
  description: 'How long the bot has been running.',
  usage: '{p}uptime',
  async run(ctx) {
    await ctx.reply(`⏱ *${ctx.bot.runtime.botName}* has been up for *${formatDuration(Date.now() - ctx.bot.stats.startedAt)}*.`);
  },
};
