import { generateImage } from '../../lib/ai.js';

export default {
  name: 'imagine',
  aliases: ['draw', 'imagegen'],
  category: 'ai',
  description: 'Generate an image from a text prompt (needs AI_API_KEY).',
  usage: '{p}imagine <description>',
  cooldown: 15000,
  async run(ctx) {
    const prompt = (ctx.text || ctx.quoted?.text || '').trim();
    if (!prompt) return ctx.reply(`🎨 Describe the image you want: *${ctx.prefix}imagine a neon city at night*`);
    await ctx.typing();
    const image = await generateImage(prompt.slice(0, 900));
    await ctx.reply({ image, caption: `🎨 *${prompt.slice(0, 200)}*` });
  },
};
