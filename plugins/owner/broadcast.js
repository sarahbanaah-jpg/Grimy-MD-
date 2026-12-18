import { sleep } from '../../lib/utils/format.js';

export default {
  name: 'broadcast',
  aliases: ['bc'],
  category: 'owner',
  description: 'Send a message to every group the bot is in.',
  usage: '{p}broadcast <text>   (or reply to a message)',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const text = ctx.text || ctx.quoted?.text;
    if (!text) return ctx.reply(`Usage: *${ctx.prefix}broadcast <text>*`);
    await ctx.typing();
    const all = await ctx.sock.groupFetchAllParticipating();
    const jids = Object.keys(all ?? {}).filter((jid) => jid.endsWith('@g.us'));
    if (!jids.length) return ctx.reply('📭 I am not in any group yet.');
    await ctx.reply(`📣 Sending to *${jids.length}* groups...`);
    let sent = 0;
    let failed = 0;
    for (const jid of jids) {
      try {
        await ctx.sock.sendMessage(jid, { text });
        sent += 1;
      } catch {
        failed += 1;
      }
      await sleep(1200); // slow down to avoid WhatsApp rate limits
    }
    await ctx.reply(`✅ Broadcast finished: *${sent}* sent, *${failed}* failed.`);
  },
};
