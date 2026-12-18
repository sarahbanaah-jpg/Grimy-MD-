import { isOwnerUser } from '../../lib/permissions.js';
import { phoneFromJid, jidFromArg, normalizeJid } from '../../lib/utils/jid.js';
import { targetsFrom } from '../../lib/utils/group.js';

function showList(ctx) {
  const entries = Object.entries(ctx.db.get('banned', {}) ?? {});
  if (!entries.length) return ctx.reply('✅ No users are banned.');
  return ctx.reply(`🚫 *Banned users (${entries.length})*\n${entries.map(([jid, info]) => `• +${phoneFromJid(jid)} — ${info?.reason ?? 'no reason'}`).join('\n')}`);
}

export default {
  name: 'ban',
  aliases: ['banuser', 'unban', 'banlist'],
  category: 'owner',
  description: 'Ban a user from using the bot (also unban / banlist).',
  usage: '{p}ban @user [reason]   |   {p}ban 2348012345678   |   {p}unban 2348012345678   |   {p}banlist',
  ownerOnly: true,
  cooldown: 0,
  async run(ctx) {
    const action = ctx.command;
    const banned = ctx.db.get('banned', {}) ?? {};
    const first = (ctx.args[0] ?? '').toLowerCase();

    if (action === 'banlist' || first === 'list') return showList(ctx);

    if (action === 'unban' || first === 'unban') {
      const args = action === 'unban' ? ctx.args : ctx.args.slice(1);
      const targets = [
        ...ctx.mentions.map(normalizeJid),
        ...args.map(jidFromArg).filter(Boolean),
        ...(ctx.quoted?.sender ? [normalizeJid(ctx.quoted.sender)] : []),
      ];
      if (!targets.length) return ctx.reply(`Usage: *${ctx.prefix}unban @user* or *${ctx.prefix}unban 2348012345678*`);
      let count = 0;
      for (const jid of targets) {
        const phone = phoneFromJid(jid);
        for (const key of Object.keys(banned)) {
          if (phoneFromJid(key) === phone) {
            delete banned[key];
            count += 1;
          }
        }
      }
      ctx.db.set('banned', banned);
      return ctx.reply(count ? `✅ Unbanned *${count}* user(s).` : 'ℹ️ That user is not banned.');
    }

    const targets = targetsFrom(ctx, { keepSelf: true });
    if (!targets.length) return ctx.reply(`Usage: *${ctx.prefix}ban @user [reason]*`);
    const reason = ctx.args.filter((a) => !jidFromArg(a)).join(' ').slice(0, 120) || 'no reason given';
    let count = 0;
    for (const jid of targets) {
      if (isOwnerUser(ctx.bot, jid)) continue;
      banned[normalizeJid(jid)] = { at: new Date().toISOString(), by: ctx.senderPhone || 'owner', reason };
      count += 1;
    }
    ctx.db.set('banned', banned);
    await ctx.reply(count ? `🚫 Banned *${count}* user(s). Reason: _${reason}_` : '❌ Owners cannot be banned.');
  },
};
