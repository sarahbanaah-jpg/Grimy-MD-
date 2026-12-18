import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { code, truncate } from '../../lib/utils/format.js';

const run = promisify(exec);

export default {
  name: 'exec',
  aliases: ['shell', 'run'],
  category: 'owner',
  description: 'Run a shell command on the host (dangerous, owner only).',
  usage: '{p}exec <command>',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const command = ctx.text || ctx.quoted?.text;
    if (!command) return ctx.reply(`Usage: *${ctx.prefix}exec uname -a*`);
    let output;
    try {
      const { stdout, stderr } = await run(command, { timeout: 30_000, maxBuffer: 4 * 1024 * 1024, windowsHide: true });
      output = (stdout + (stderr ? `\n[stderr]\n${stderr}` : '')).trim() || '(no output)';
    } catch (err) {
      output = `Error: ${err?.stderr || err?.message || err}`;
    }
    await ctx.reply(code(truncate(output, 3500)));
  },
};
