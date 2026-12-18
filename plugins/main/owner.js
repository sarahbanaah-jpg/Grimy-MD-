import { ownerNumbers } from '../../lib/permissions.js';

export default {
  name: 'owner',
  aliases: ['creator'],
  category: 'main',
  description: 'Show the owner contact card.',
  usage: '{p}owner',
  async run(ctx) {
    const owners = ownerNumbers(ctx.bot);
    if (!owners.length) return ctx.reply('❌ No owner is configured. Add OWNER_NUMBERS to your .env file.');
    const baseName = ctx.bot.config.ownerName;
    const contacts = owners.map((n, i) => ({
      displayName: owners.length > 1 ? `${baseName} ${i + 1}` : baseName,
      vcard: `BEGIN:VCARD\nVERSION:3.0\nFN:${baseName}\nN:;${baseName};;;\nTEL;type=CELL;type=VOICE;waid=${n}:+${n}\nEND:VCARD`,
    }));
    await ctx.reply({ contacts: { displayName: `${baseName} (${ctx.bot.runtime.botName})`, contacts } });
  },
};
