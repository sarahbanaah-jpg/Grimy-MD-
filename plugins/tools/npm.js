import { fetchJson, describeHttpError } from '../../lib/utils/http.js';
import { formatDate, truncate } from '../../lib/utils/format.js';

export default {
  name: 'npm',
  aliases: ['npmpkg'],
  category: 'tools',
  description: 'Show info about an npm package.',
  usage: '{p}npm <package>',
  cooldown: 3000,
  async run(ctx) {
    const name = (ctx.args[0] ?? '').replace(/^https?:\/\/www\.npmjs\.com\/package\//, '').replace(/\/+$/, '').trim();
    if (!name) return ctx.reply(`Usage: *${ctx.prefix}npm <package>*  e.g. *${ctx.prefix}npm express*`);
    let data;
    try {
      data = await fetchJson(`https://registry.npmjs.org/${name.split('/').map(encodeURIComponent).join('/')}`);
    } catch (err) {
      if (err.status === 404) return ctx.reply(`❌ Package *${name}* was not found on npm.`);
      throw new Error(describeHttpError(err));
    }
    const latest = data['dist-tags']?.latest;
    const v = data.versions?.[latest] ?? {};
    const deps = Object.keys(v.dependencies ?? {}).length;
    await ctx.reply(
      `📦 *${data.name}@${latest}*\n` +
        `${v.description ? `_${truncate(v.description, 200)}_\n\n` : '\n'}` +
        `📄 License: ${v.license ?? 'n/a'}\n` +
        `🔗 Dependencies: ${deps}\n` +
        `👤 Author: ${typeof v.author === 'string' ? v.author : v.author?.name ?? 'n/a'}\n` +
        `🏷 Keywords: ${(v.keywords ?? []).slice(0, 6).join(', ') || 'none'}\n` +
        `🗓 Published: ${formatDate(data.time?.[latest])}\n` +
        `🔗 ${data.homepage || `https://www.npmjs.com/package/${data.name}`}`,
    );
  },
};
