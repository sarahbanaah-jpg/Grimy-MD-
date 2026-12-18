import { config } from '../../config.js';
import { fetchJson, fetchBuffer, describeHttpError } from '../../lib/utils/http.js';
import { compactNumber, formatDate, truncate } from '../../lib/utils/format.js';

export default {
  name: 'github',
  aliases: ['gh', 'repo'],
  category: 'tools',
  description: 'Show info about a GitHub repository.',
  usage: '{p}github <owner/repo>',
  cooldown: 3000,
  async run(ctx) {
    const slug = (ctx.args[0] ?? '').replace(/^https?:\/\/github\.com\//, '').replace(/\.git$/, '').replace(/\/+$/, '');
    if (!/^[\w.-]+\/[\w.-]+$/.test(slug)) return ctx.reply(`Usage: *${ctx.prefix}github owner/repo*`);
    const headers = { accept: 'application/vnd.github+json' };
    if (config.github.token) headers.authorization = `Bearer ${config.github.token}`;
    let repo;
    try {
      repo = await fetchJson(`https://api.github.com/repos/${slug}`, { headers });
    } catch (err) {
      if (err.status === 404) return ctx.reply(`❌ Repository *${slug}* was not found.`);
      throw new Error(describeHttpError(err));
    }
    const caption =
      `🐙 *${repo.full_name}*\n` +
      `${repo.description ? `_${truncate(repo.description, 220)}_\n\n` : '\n'}` +
      `⭐ Stars: *${compactNumber(repo.stargazers_count)}*\n` +
      `🍴 Forks: ${compactNumber(repo.forks_count)}\n` +
      `👀 Watchers: ${compactNumber(repo.subscribers_count)}\n` +
      `🐛 Open issues: ${compactNumber(repo.open_issues_count)}\n` +
      `💻 Language: ${repo.language ?? 'n/a'}\n` +
      `📄 License: ${repo.license?.spdx_id ?? 'none'}\n` +
      `🗓 Updated: ${formatDate(repo.pushed_at)}\n` +
      `${repo.topics?.length ? `🏷 Topics: ${repo.topics.slice(0, 6).join(', ')}\n` : ''}` +
      `🔗 ${repo.html_url}`;
    try {
      const image = await fetchBuffer(repo.owner?.avatar_url, { timeout: 8000 });
      return ctx.reply({ image, caption });
    } catch {
      return ctx.reply(caption);
    }
  },
};
