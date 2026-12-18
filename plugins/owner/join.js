export default {
  name: 'join',
  aliases: ['joingroup'],
  category: 'owner',
  description: 'Make the bot join a group from an invite link.',
  usage: '{p}join https://chat.whatsapp.com/XXXX',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const match = String(ctx.text ?? '').match(/chat\.whatsapp\.com\/([A-Za-z0-9]{10,30})/);
    const code = match?.[1] ?? (ctx.args[0] && /^[A-Za-z0-9]{10,30}$/.test(ctx.args[0]) ? ctx.args[0] : null);
    if (!code) return ctx.reply(`Usage: *${ctx.prefix}join https://chat.whatsapp.com/XXXX*`);
    const jid = await ctx.sock.groupAcceptInvite(code);
    if (!jid) return ctx.reply('❌ I could not join. The link may be invalid or the group may be full.');
    await ctx.reply(`✅ Joined *${jid}*.`);
  },
};
