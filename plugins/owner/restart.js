export default {
  name: 'restart',
  aliases: ['reboot'],
  category: 'owner',
  description: 'Restart the bot process (works with pm2, Docker or systemd).',
  usage: '{p}restart',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    await ctx.reply('♻️ Restarting... I will be back in a few seconds.').catch(() => {});
    ctx.bot.db.saveNow();
    setTimeout(() => process.exit(0), 800).unref?.();
  },
};
