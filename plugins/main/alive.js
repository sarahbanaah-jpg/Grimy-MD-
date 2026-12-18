import { formatBytes, formatDuration } from '../../lib/utils/format.js';

export default {
  name: 'alive',
  aliases: ['hello', 'bot'],
  category: 'main',
  description: 'Show a quick status of the bot.',
  usage: '{p}alive',
  async run(ctx) {
    const { bot } = ctx;
    const mem = process.memoryUsage();
    const text =
      `🤖 *${bot.runtime.botName}* is alive and well!\n\n` +
      `⏱ Uptime: ${formatDuration(Date.now() - bot.stats.startedAt)}\n` +
      `🌐 Mode: ${bot.runtime.mode}\n` +
      `⚡ Commands: ${bot.plugins.list.length}\n` +
      `🧠 Memory: ${formatBytes(mem.rss)}\n` +
      `🟢 Node: ${process.version}\n` +
      `🖥 Platform: ${process.platform}\n\n` +
      `_Powered by Baileys_`;
    await ctx.reply(text);
  },
};
