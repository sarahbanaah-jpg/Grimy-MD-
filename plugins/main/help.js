export default {
  name: 'help',
  aliases: ['h'],
  category: 'main',
  description: 'Show help for a single command.',
  usage: '{p}help <command>',
  async run(ctx) {
    const name = ctx.args[0]?.toLowerCase().replace(/[^\w-]/g, '');
    if (!name) return ctx.reply(`ℹ️ Type *${ctx.prefix}menu* to see all commands, or *${ctx.prefix}help <command>* for details.`);
    const plugin = ctx.bot.plugins.map.get(name);
    if (!plugin) return ctx.reply(`❓ I do not know the command *${name}*.\nTry *${ctx.prefix}menu* for the full list.`);
    await ctx.reply(ctx.helpText(plugin));
  },
};
