import { config } from './config.js';
import { logger } from './lib/logger.js';
import { Bot } from './lib/client.js';

const bot = new Bot(config, logger);

let closing = false;
async function shutdown(signal) {
  if (closing) return;
  closing = true;
  logger.info(`Received ${signal}, shutting down...`);
  await bot.shutdown();
  setTimeout(() => process.exit(0), 1500).unref?.();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason instanceof Error ? reason : new Error(String(reason)) }, 'Unhandled promise rejection');
});
process.on('uncaughtException', (err) => {
  logger.error({ err }, 'Uncaught exception (the bot keeps running)');
});

logger.info(`Starting ${config.bot.name} v${config.bot.version}`);
await bot.init();
await bot.start();
