import { config } from '../../config.js';
import { chatComplete } from '../../lib/ai.js';
import { toWhatsAppMarkdown } from '../../lib/utils/format.js';

const MAX_CHATS = 500;

function memoryFor(bot, chat) {
  if (!bot.aiMemory.has(chat)) {
    if (bot.aiMemory.size >= MAX_CHATS) bot.aiMemory.delete(bot.aiMemory.keys().next().value);
    bot.aiMemory.set(chat, [{ role: 'system', content: config.ai.systemPrompt }]);
  }
  return bot.aiMemory.get(chat);
}

export default {
  name: 'ai',
  aliases: ['chat', 'ask', 'gpt'],
  category: 'ai',
  description: 'Talk to an AI assistant. It remembers the conversation in each chat.',
  usage: '{p}ai <question>   |   {p}ai reset   (or reply to a message)',
  cooldown: 3000,
  async run(ctx) {
    if (!config.ai.apiKey) {
      return ctx.reply('🤖 The AI is not configured. Add *AI_API_KEY* (or *OPENAI_API_KEY*) to your .env file and restart the bot.');
    }
    const prompt = (ctx.text || ctx.quoted?.text || '').trim();
    if (!prompt) return ctx.reply(`🤖 Ask me something: *${ctx.prefix}ai why is the sky blue?*`);
    if (/^(reset|clear|forget)$/i.test(prompt)) {
      ctx.bot.aiMemory.delete(ctx.chat);
      return ctx.reply('🧠 Memory cleared for this chat.');
    }
    const history = memoryFor(ctx.bot, ctx.chat);
    history.push({ role: 'user', content: prompt.slice(0, 4000) });
    const keep = Math.max(2, config.ai.historyLimit) * 2;
    let trimmed = [history[0], ...history.slice(1).slice(-keep)];
    await ctx.typing();
    let answer;
    try {
      answer = await chatComplete(trimmed);
    } catch (err) {
      trimmed.pop(); // do not remember a message that failed
      throw err;
    }
    trimmed.push({ role: 'assistant', content: answer });
    if (trimmed.length > keep + 1) trimmed = [trimmed[0], ...trimmed.slice(trimmed.length - keep)];
    ctx.bot.aiMemory.set(ctx.chat, trimmed);
    await ctx.reply(toWhatsAppMarkdown(answer));
  },
};
