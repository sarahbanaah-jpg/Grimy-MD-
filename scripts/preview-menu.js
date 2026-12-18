/**
 * Prints the menu (as an owner would see it) and the full command list without
 * connecting to WhatsApp. Useful for docs, screenshots or a quick sanity check.
 *
 *   npm run menu-preview
 *   node scripts/preview-menu.js --all
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

// Keep this run away from the real database so it never changes saved settings.
process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'grimy-menu-'));
process.env.LOG_LEVEL = process.env.LOG_LEVEL || 'error';

const { config } = await import('../config.js');
const { Bot } = await import('../lib/client.js');
const { logger } = await import('../lib/logger.js');
const { buildMenu } = await import('../plugins/main/menu.js');
const { commandUsage } = await import('../lib/help.js');

const bot = new Bot(config, logger);
await bot.init();

const ctx = {
  bot,
  prefix: bot.runtime.prefixes[0] ?? '',
  senderName: config.ownerName || 'Owner',
  isOwner: true,
  isSuperAdmin: false,
  isAdmin: false,
  isGroup: true,
};

const showAll = process.argv.includes('--all');
console.log(buildMenu(ctx, { showAll }));
console.log('\n' + '='.repeat(60) + '\n');

const p = ctx.prefix;
for (const cat of bot.plugins.categories) {
  const cmds = bot.plugins.list.filter((pl) => pl.category === cat).sort((a, b) => a.name.localeCompare(b.name));
  if (!cmds.length) continue;
  console.log(`[${cat.toUpperCase()}]`);
  for (const c of cmds) {
    const aliases = (c.aliases ?? []).length ? `  (aliases: ${c.aliases.map((a) => p + a).join(', ')})` : '';
    console.log(`  ${p}${c.name.padEnd(12)} ${c.description}${aliases}`);
    console.log(`  ${' '.repeat(13)} usage: ${commandUsage(c, p)}`);
  }
  console.log('');
}
console.log(`${bot.plugins.list.length} commands loaded from ${bot.plugins.categories.length} categories.`);
bot.db?.saveNow?.();
process.exit(0);
