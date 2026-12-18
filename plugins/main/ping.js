export default {
  name: 'ping',
  aliases: ['p'],
  category: 'main',
  description: 'Check bot response speed.',
  usage: '{p}ping',
  async run(ctx) {
    const start = Date.now();
    const sent = await ctx.reply('🏓 Pinging...');
    const roundTrip = Date.now() - start;
    const stamp = Number(ctx.m.messageTimestamp?.toNumber?.() ?? ctx.m.messageTimestamp ?? 0) * 1000;
    const delay = stamp ? Math.max(0, Date.now() - stamp) : null;
    const text = `🏓 *Pong!*\n⚡ Round trip: *${roundTrip} ms*\n📨 Message delay: *${delay ?? '?'} ms*`;
    try {
      await ctx.sock.sendMessage(ctx.chat, { edit: sent.key, text });
    } catch {
      await ctx.reply(text);
    }
  },
};
