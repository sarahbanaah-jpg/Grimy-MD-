export default {
  name: 'reload',
  aliases: ['rl'],
  category: 'owner',
  description: 'Reload every plugin file without restarting the bot.',
  usage: '{p}reload',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const result = await ctx.bot.loadPlugins();
    await ctx.reply(`♻️ Reloaded *${result.list.length}* plugins in ${result.categories.length} categories.${result.errors.length ? `\n⚠️ ${result.errors.length} failed to load (see logs).` : ''}`);
  },
};
