import { fetchJson } from '../../lib/utils/http.js';

export default {
  name: 'define',
  aliases: ['dictionary', 'meaning'],
  category: 'tools',
  description: 'Look up the meaning of an English word.',
  usage: '{p}define <word>',
  async run(ctx) {
    const word = ctx.args[0];
    if (!word) return ctx.reply(`Usage: *${ctx.prefix}define <word>*`);
    let data;
    try {
      data = await fetchJson(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
    } catch (err) {
      if (err.status === 404) return ctx.reply(`❌ No definition found for *${word}*.`);
      return ctx.reply(`⚠️ Dictionary lookup for *${word}* is temporarily unavailable. Please try again later.`);
    }
    const entry = Array.isArray(data) ? data[0] : null;
    if (!entry) return ctx.reply(`❌ No definition found for *${word}*.`);
    const phonetic = entry.phonetic || entry.phonetics?.find((p) => p.text)?.text;
    let out = `📖 *${entry.word}*${phonetic ? ` (${phonetic})` : ''}\n`;
    let n = 0;
    for (const meaning of entry.meanings ?? []) {
      for (const def of (meaning.definitions ?? []).slice(0, 2)) {
        n += 1;
        out += `\n*${n}.* _${meaning.partOfSpeech}_ — ${def.definition}`;
        if (def.example) out += `\n   _"${def.example}"_`;
        if (n >= 4) break;
      }
      if (n >= 4) break;
    }
    const synonyms = [...new Set((entry.meanings ?? []).flatMap((m) => m.synonyms ?? []))].slice(0, 6);
    if (synonyms.length) out += `\n\n🔁 Synonyms: ${synonyms.join(', ')}`;
    out += '\n\n_source: dictionaryapi.dev_';
    await ctx.reply(out);
  },
};
