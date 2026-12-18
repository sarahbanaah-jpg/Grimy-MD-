import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);

let ffmpegPath = null;
let ffmpegChecked = false;

/** Finds ffmpeg: FFMPEG_PATH, then the ffmpeg-static package, then whatever is on PATH. */
export async function getFfmpegPath() {
  if (ffmpegChecked) return ffmpegPath;
  ffmpegChecked = true;
  let staticPath = null;
  try {
    staticPath = (await import('ffmpeg-static')).default;
  } catch {
    staticPath = null;
  }
  for (const bin of [process.env.FFMPEG_PATH, staticPath, 'ffmpeg'].filter(Boolean)) {
    try {
      await run(bin, ['-version'], { timeout: 10_000 });
      ffmpegPath = bin;
      return bin;
    } catch {
      /* try the next candidate */
    }
  }
  return null;
}

export async function hasFfmpeg() {
  return !!(await getFfmpegPath());
}

const tail = (text, max = 500) => String(text ?? '').trim().slice(-max);

async function requireFfmpeg() {
  const bin = await getFfmpegPath();
  if (!bin) {
    throw new Error('ffmpeg is not installed. Install it (sudo apt install ffmpeg / brew install ffmpeg / npm i ffmpeg-static) and try again.');
  }
  return bin;
}

export async function runFfmpeg(args, { timeout = 90_000 } = {}) {
  const bin = await requireFfmpeg();
  try {
    const { stdout, stderr } = await run(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { timeout, maxBuffer: 4 * 1024 * 1024 });
    return { stdout, stderr };
  } catch (err) {
    throw new Error(`ffmpeg failed: ${tail(err.stderr || err.message)}`);
  }
}

/** Runs ffmpeg and feeds `input` to its stdin (raw frames, for example). */
export async function runFfmpegStdin(args, input, { timeout = 90_000 } = {}) {
  const { spawn } = await import('node:child_process');
  const bin = await requireFfmpeg();
  return new Promise((resolve, reject) => {
    const proc = spawn(bin, ['-hide_banner', '-loglevel', 'error', '-y', ...args], { stdio: ['pipe', 'ignore', 'pipe'] });
    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr = (stderr + chunk).slice(-4000);
    });
    const timer = setTimeout(() => {
      proc.kill('SIGKILL');
      reject(new Error('ffmpeg timed out'));
    }, timeout);
    proc.on('error', (err) => {
      clearTimeout(timer);
      reject(new Error(`ffmpeg could not start: ${err.message}`));
    });
    proc.on('close', (code) => {
      clearTimeout(timer);
      if (code === 0) resolve();
      else reject(new Error(`ffmpeg failed: ${tail(stderr)}`));
    });
    proc.stdin.on('error', () => {});
    proc.stdin.end(input);
  });
}

/**
 * Picks the media to work on: the quoted message wins over the current message.
 * Returns { message, info } where info comes from getMediaInfo(), or null.
 */
export function mediaTarget(ctx, types = ['image', 'video', 'sticker']) {
  if (ctx.quoted?.media && types.includes(ctx.quoted.media.type)) return { message: ctx.quoted.message, info: ctx.quoted.media };
  if (ctx.media && types.includes(ctx.media.type)) return { message: ctx.message, info: ctx.media };
  return null;
}
