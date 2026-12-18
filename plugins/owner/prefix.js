export default {
  name: 'prefix',
  aliases: ['setprefix'],
  category: 'owner',
  description: 'Change the command prefix(es). Use "none" for no prefix.',
  usage: '{p}prefix .   |   {p}prefix .!/   |   {p}prefix none',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const raw = ctx.args[0];
    const current = ctx.bot.runtime.prefixes;
    if (!raw) {
      return ctx.reply(`Current prefix(es): *${current.join(' ') || 'none'}*\nUsage: *${ctx.prefix}prefix .* or *${ctx.prefix}prefix none*`);
    }
    let prefixes;
    if (raw.toLowerCase() === 'none') {
      prefixes = [];
    } else {
      prefixes = [...new Set(raw.replace(/\s/g, '').split(''))].filter((c) => !/[a-z0-9]/i.test(c));
      if (!prefixes.length) return ctx.reply('❌ Use punctuation characters, for example *. or !* or *none*.');
      if (prefixes.length > 3) return ctx.reply('❌ At most 3 prefixes.');
    }
    ctx.bot.runtime.prefixes = prefixes;
    ctx.db.set('runtime.prefixes', prefixes);
    await ctx.reply(`✅ Prefix set to *${prefixes.join(' ') || 'none'}*. Commands now look like *${prefixes[0] ?? ''}menu*.`);
  },
};
