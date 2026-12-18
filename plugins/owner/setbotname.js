export default {
  name: 'setbotname',
  aliases: ['botname'],
  category: 'owner',
  description: 'Change the bot name shown in menus and replies.',
  usage: '{p}setbotname <new name>',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const name = ctx.text.trim();
    if (!name) return ctx.reply(`Current name: *${ctx.bot.runtime.botName}*\nUsage: *${ctx.prefix}setbotname grimy MD*`);
    if (name.length > 30) return ctx.reply('❌ The name can be at most 30 characters.');
    ctx.bot.runtime.botName = name;
    ctx.db.set('runtime.botName', name);
    await ctx.reply(`✅ I am now called *${name}*.`);
  },
};
