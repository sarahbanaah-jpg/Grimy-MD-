import { fetchJson } from '../../lib/utils/http.js';

const LANG_RE = /^[a-z]{2,3}(-[a-z]{2,4})?$/i;

export default {
  name: 'translate',
  aliases: ['tr', 'tl'],
  category: 'tools',
  description: 'Translate text to another language.',
  usage: '{p}translate <language code> <text>  (or reply to a message; defaults to English)',
  cooldown: 3000,
  async run(ctx) {
    const args = [...ctx.args];
    let target = null;
    if (args.length >= 2 && LANG_RE.test(args[0])) target = args.shift().toLowerCase();
    let text = args.join(' ').trim();
    if (!text) text = (ctx.quoted?.text || '').trim();
    if (!text) {
      return ctx.reply(`Usage: *${ctx.prefix}translate <language code> <text>*\ne.g. *${ctx.prefix}translate es hello world*`);
    }
    target = target || 'en';
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=${encodeURIComponent(target)}&dt=t&q=${encodeURIComponent(text.slice(0, 1500))}`;
    const data = await fetchJson(url);
    const output = (data?.[0] ?? []).map((segment) => segment?.[0] ?? '').join('');
    if (!output) throw new Error('The translation service returned nothing.');
    const from = String(data?.[2] ?? 'auto').toUpperCase();
    await ctx.reply(`🌐 *${from} → ${target.toUpperCase()}*\n\n${output}`);
  },
};
