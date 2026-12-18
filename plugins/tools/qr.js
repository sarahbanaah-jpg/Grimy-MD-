import QRCode from 'qrcode';

export default {
  name: 'qr',
  aliases: ['qrcode'],
  category: 'tools',
  description: 'Create a QR code from text or a link.',
  usage: '{p}qr <text or link>',
  cooldown: 3000,
  async run(ctx) {
    const text = (ctx.text || ctx.quoted?.text || '').trim();
    if (!text) return ctx.reply(`Usage: *${ctx.prefix}qr <text or link>*`);
    if (text.length > 600) return ctx.reply('❌ Text is too long for a QR code (max 600 characters).');
    const image = await QRCode.toBuffer(text, { width: 600, margin: 2, errorCorrectionLevel: 'M' });
    await ctx.reply({ image, caption: `🔳 QR code for: ${text.slice(0, 80)}` });
  },
};
