const MODES = ['public', 'self', 'private'];

export default {
  name: 'mode',
  aliases: ['botmode', 'setmode'],
  category: 'owner',
  description: 'Set who can use the bot: everyone (public), owner only (self) or owner plus allowed users (private).',
  usage: '{p}mode public|self|private',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const value = (ctx.args[0] ?? '').toLowerCase();
    if (!MODES.includes(value)) {
      return ctx.reply(
        `Current mode: *${ctx.bot.runtime.mode}*\n\n` +
          `• *public*: everyone can use the bot\n` +
          `• *self*: only the owner\n` +
          `• *private*: owner + users added with *${ctx.prefix}allow*`,
      );
    }
    ctx.bot.runtime.mode = value;
    ctx.db.set('runtime.mode', value);
    await ctx.reply(`✅ Mode set to *${value}*.`);
  },
};
