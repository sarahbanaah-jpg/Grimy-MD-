import pino from 'pino';
import { config } from '../config.js';

const pretty = process.stdout.isTTY && !process.env.NO_COLOR && process.env.LOG_PRETTY !== 'false';

export const logger = pino({
  level: config.logLevel,
  base: { name: config.bot.shortName },
  timestamp: pino.stdTimeFunctions.isoTime,
  ...(pretty
    ? {
        transport: {
          target: 'pino-pretty',
          options: { colorize: true, translateTime: 'SYS:HH:MM:ss', ignore: 'pid,hostname,name' },
        },
      }
    : {}),
});

export const baileysLogger = logger.child({ module: 'baileys' }, { level: config.baileysLogLevel });

export default logger;
