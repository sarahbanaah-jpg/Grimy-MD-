import { formatBytes, formatDuration } from '../../lib/utils/format.js';
import { ownerNumbers } from '../../lib/permissions.js';

export default {
  name: 'stats',
  aliases: ['botstats'],
  category: 'main',
  description: 'Show bot statistics.',
  usage: '{p}stats',
  async run(ctx) {
    const { bot } = ctx;
    const mem = process.memoryUsage();
    const top = [...bot.commandCounts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([n, c]) => `${ctx.prefix}${n} (${c})`)
      .join(', ');
    let text =
      `📊 *${bot.runtime.botName} stats*\n` +
      `⏱ Uptime: ${formatDuration(Date.now() - bot.stats.startedAt)}\n` +
      `💬 Messages seen: ${bot.stats.messages}\n` +
      `⚙️ Commands run: ${bot.stats.commands}\n` +
      `🧠 Memory: ${formatBytes(mem.rss)}\n` +
      `🔌 Connections: ${bot.db.get('stats.connects', 0)}\n` +
      `📦 Plugins: ${bot.plugins.list.length}\n` +
      `🌐 Mode: ${bot.runtime.mode}`;
    if (top) text += `\n🏆 Most used: ${top}`;
    if (ctx.isOwner) {
      text +=
        `\n\n👑 Owners: ${ownerNumbers(bot).length}` +
        `\n🚫 Banned: ${Object.keys(bot.db.get('banned', {})).length}` +
        `\n❌ Errors: ${bot.stats.errors}`;
    }
    await ctx.reply(text);
  },
};
