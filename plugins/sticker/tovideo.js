import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { config } from '../../config.js';
import { mediaTarget, runFfmpeg, runFfmpegStdin } from '../../lib/utils/media.js';

const MAX_FRAMES = 150;
const SCALE = 'scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p';

/**
 * ffmpeg cannot decode animated WebP, so sharp extracts the frames (raw RGBA)
 * and they are piped into ffmpeg. Static stickers simply loop for 3 seconds.
 */
export default {
  name: 'tovideo',
  aliases: ['tovid', 'tomp4'],
  category: 'sticker',
  description: 'Turn a sticker into a short MP4 video.',
  usage: '{p}tovideo  (reply to a sticker)',
  cooldown: 5000,
  async run(ctx) {
    const target = mediaTarget(ctx, ['sticker', 'image']);
    if (!target) return ctx.reply(`🎬 Reply to a sticker with *${ctx.prefix}tovideo*.`);
    const buffer = await ctx.download(target.message);
    await ctx.typing();
    const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'grimy-md-'));
    const output = path.join(dir, 'output.mp4');
    try {
      const meta = await sharp(buffer, { animated: true }).metadata();
      const frames = meta.pages ?? 1;
      const width = meta.width;
      const height = meta.pageHeight ?? meta.height;

      if (frames <= 1 || !target.info.isAnimated) {
        const input = path.join(dir, 'input.webp');
        await fs.writeFile(input, buffer);
        await runFfmpeg(['-loop', '1', '-t', '3', '-i', input, '-vf', SCALE, '-r', '15', '-c:v', 'libx264', '-preset', 'veryfast', '-an', output]);
      } else {
        const count = Math.max(1, Math.min(frames, MAX_FRAMES));
        const { data, info } = await sharp(buffer, { animated: true, pages: count }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
        const delays = Array.isArray(meta.delay) ? meta.delay.filter((d) => Number.isFinite(d) && d > 0) : [];
        const avgDelay = delays.length ? delays.reduce((a, b) => a + b, 0) / delays.length : 66;
        const fps = Math.max(8, Math.min(30, Math.round(1000 / avgDelay)));
        await runFfmpegStdin(
          ['-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${info.width}x${height}`, '-r', String(fps), '-i', 'pipe:0', '-vf', SCALE, '-c:v', 'libx264', '-preset', 'veryfast', '-an', output],
          data,
        );
      }
      const video = await fs.readFile(output);
      if (video.length > 16 * 1024 * 1024) throw new Error('The video would be too large to send.');
      await ctx.reply({ video, mimetype: 'video/mp4', gifPlayback: true, caption: `✅ Converted by ${config.bot.name}` });
    } finally {
      fs.rm(dir, { recursive: true, force: true }).catch(() => {});
    }
  },
};
