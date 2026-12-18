import { normalizeJid, phoneFromJid } from './utils/jid.js';
import { getGroupMeta } from './permissions.js';

export const DEFAULT_WELCOME = '👋 Welcome {user} to *{group}*!\nYou are member #{count}.\nType *{prefix}menu* to see what I can do.';
export const DEFAULT_GOODBYE = '👋 Goodbye {user}, we will miss you in *{group}*.';

export function renderTemplate(template, vars) {
  return String(template ?? '').replace(/\{(\w+)\}/g, (match, key) => (vars[key] !== undefined ? String(vars[key]) : match));
}

/** Welcome / goodbye messages when people join or leave a group. */
export async function onGroupParticipants(bot, update) {
  const { id, participants = [], action } = update ?? {};
  if (!id || !participants.length) return;
  bot.groupCache.delete(id);
  const kind = action === 'add' ? 'welcome' : action === 'remove' ? 'goodbye' : null;
  if (!kind) return;
  const settings = bot.db.group(id)[kind];
  if (!settings?.enabled) return;

  const meta = await getGroupMeta(bot, id, { force: true }).catch(() => null);
  const subject = meta?.subject ?? 'this group';
  const prefix = bot.runtime.prefixes[0] ?? '';
  const botJid = normalizeJid(bot.sock?.user?.id);

  for (const raw of participants) {
    const jid = normalizeJid(typeof raw === 'string' ? raw : raw?.phoneNumber ?? raw?.id);
    if (!jid || !jid.includes('@')) continue;
    if (kind === 'goodbye' && jid === botJid) continue;
    const vars = {
      user: '@' + phoneFromJid(jid),
      group: subject,
      count: meta?.size ?? '',
      desc: meta?.desc ?? '',
      prefix,
    };
    const template = settings.text || (kind === 'welcome' ? DEFAULT_WELCOME : DEFAULT_GOODBYE);
    await bot.sock
      .sendMessage(id, { text: renderTemplate(template, vars), mentions: [jid] })
      .catch((err) => bot.logger.warn({ err }, `Failed to send ${kind}`));
  }
}
