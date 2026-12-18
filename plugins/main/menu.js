import { smallCaps, formatDuration } from '../../lib/utils/format.js';

const TITLES = { main: 'MAIN', ai: 'AI', sticker: 'STICKER', tools: 'TOOLS', group: 'GROUP', fun: 'FUN', owner: 'OWNER' };
const RULE = '━━━━━━━━━━━━━━━━━━━━';

function visible(plugin, ctx, showAll) {
  if (!showAll && plugin.hidden) return false;
  if (plugin.ownerOnly && !ctx.isOwner) return false;
  if (plugin.groupOnly && !ctx.isGroup) return false;
  if (plugin.privateOnly && ctx.isGroup) return false;
  return true;
}

export function buildMenu(ctx, { showAll = false } = {}) {
  const { bot } = ctx;
  const p = ctx.prefix ?? bot.runtime.prefixes[0] ?? '';
  const list = bot.plugins.list.filter((pl) => visible(pl, ctx, showAll));
  let out = `╭${RULE}╮\n   ❖ ${smallCaps(bot.runtime.botName)} ❖\n   ${smallCaps('version')} ${bot.config.bot.version}\n╰${RULE}╯\n\n`;
  out += `👤 ${smallCaps('user')}: ${ctx.senderName}\n`;
  out += `🌐 ${smallCaps('mode')}: ${bot.runtime.mode.toUpperCase()}\n`;
  out += `⏱ ${smallCaps('uptime')}: ${formatDuration(Date.now() - bot.stats.startedAt)}\n`;
  out += `⚡ ${smallCaps('commands')}: ${list.length}\n`;
  out += `🔑 ${smallCaps('prefix')}: ${p || '(none)'}\n`;
  for (const cat of bot.plugins.categories) {
    const cmds = list.filter((pl) => pl.category === cat).sort((a, b) => a.name.localeCompare(b.name));
    if (!cmds.length) continue;
    out += `\n┏━━━ ${smallCaps(TITLES[cat] ?? cat)} ━━━┓\n`;
    out += cmds.map((c) => `┃ ⌁ ${p}${c.name}`).join('\n') + '\n';
    out += '┗━━━━━━━━━━━━━━━━━━━━┛';
  }
  out += `\n\n› ${smallCaps('type')} *${p}help <command>* ${smallCaps('for details')}`;
  if (!showAll) out += `\n› ${smallCaps('type')} *${p}menu all* ${smallCaps('to see hidden commands')}`;
  return out;
}

export default {
  name: 'menu',
  aliases: ['commands', 'm'],
  category: 'main',
  description: 'Show every command I understand.',
  usage: '{p}menu [all]',
  cooldown: 3000,
  async run(ctx) {
    await ctx.reply(buildMenu(ctx, { showAll: ctx.args.includes('all') }));
  },
};
