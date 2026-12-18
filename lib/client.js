import fs from 'node:fs';
import path from 'node:path';
import qrcode from 'qrcode-terminal';
import makeWASocket, {
  useMultiFileAuthState,
  makeCacheableSignalKeyStore,
  fetchLatestBaileysVersion,
  DisconnectReason,
  Browsers,
  isJidBroadcast,
  isJidNewsletter,
} from '@whiskeysockets/baileys';
import { Database } from './db.js';
import { loadPlugins } from './plugin-loader.js';
import { handleIncoming } from './handler.js';
import { onGroupParticipants } from './group-events.js';
import { downloadMediaFrom } from './utils/message.js';
import { normalizeJid, phoneFromJid, phoneToJid } from './utils/jid.js';
import { getGroupMeta, ownerNumbers } from './permissions.js';
import { formatDuration } from './utils/format.js';
import { logger as defaultLogger, baileysLogger } from './logger.js';

const statusCodeOf = (err) => err?.output?.statusCode ?? err?.statusCode ?? err?.data?.statusCode ?? null;
const formatPairingCode = (code) => String(code ?? '').replace(/(.{4})(?=.)/g, '$1-');

export class Bot {
  constructor(config, logger = defaultLogger) {
    this.config = config;
    this.logger = logger;
    this.sock = null;
    this.started = false;
    this.shuttingDown = false;
    this.reconnectAttempts = 0;
    this.pairingRequested = false;
    this.version = null;
    this.db = null;
    this.runtime = null;
    this.plugins = { map: new Map(), list: [], categories: [], errors: [] };
    this.groupCache = new Map();
    this.cooldowns = new Map();
    this.aiMemory = new Map();
    this.commandCounts = new Map();
    this.privateNotified = new Set();
    this.stats = { startedAt: Date.now(), messages: 0, commands: 0, errors: 0 };
  }

  async init() {
    this.db = new Database(path.join(this.config.dataDir, 'database.json'));
    if (this.db.loadError) {
      this.logger.warn({ err: this.db.loadError }, 'Database was corrupt and has been reset (old copy kept)');
    }
    const saved = this.db.get('runtime', {}) ?? {};
    const savedPrefixes = Array.isArray(saved.prefixes) ? saved.prefixes : null;
    this.runtime = {
      mode: ['public', 'self', 'private'].includes(saved.mode) ? saved.mode : this.config.mode,
      prefixes: savedPrefixes ?? this.config.prefixes,
      botName: saved.botName || this.config.bot.name,
      cooldownMs: this.config.commandCooldownMs,
      readMessages: this.config.connection.readMessages,
      simulateTyping: this.config.connection.simulateTyping,
    };
    await this.loadPlugins();
    this.db.set('stats.startedAt', new Date().toISOString());
    if (!this.config.owners.length) {
      this.logger.warn('OWNER_NUMBERS is not set: owner-only commands are disabled until you set it in .env');
    }
  }

  async loadPlugins() {
    const result = await loadPlugins(path.resolve(this.config.root, 'plugins'), this.logger);
    this.plugins = result;
    this.logger.info(
      `Loaded ${result.list.length} plugins in ${result.categories.length} categories${result.errors.length ? ` (${result.errors.length} failed)` : ''}`,
    );
    return result;
  }

  downloadMedia(target, type = 'buffer') {
    return downloadMediaFrom(this, target, type);
  }

  async start() {
    if (this.started || this.shuttingDown) return;
    this.started = true;
    try {
      const { state, saveCreds } = await useMultiFileAuthState(this.config.sessionDir);
      if (!this.version) {
        try {
          const { version } = await fetchLatestBaileysVersion();
          this.version = version;
        } catch {
          this.version = undefined;
        }
      }
      const sock = makeWASocket({
        version: this.version,
        logger: baileysLogger,
        browser: Browsers.ubuntu('Chrome'),
        auth: { creds: state.creds, keys: makeCacheableSignalKeyStore(state.keys, baileysLogger) },
        printQRInTerminal: false,
        markOnlineOnConnect: false,
        syncFullHistory: false,
        generateHighQualityLinkPreview: false,
        defaultQueryTimeoutMs: 60_000,
        connectTimeoutMs: 60_000,
        keepAliveIntervalMs: 25_000,
        retryRequestDelayMs: 2_000,
        shouldIgnoreJid: (jid) => isJidBroadcast(jid) || isJidNewsletter(jid),
        getMessage: async () => undefined,
        cachedGroupMetadata: async (jid) => {
          try {
            return await getGroupMeta(this, jid);
          } catch {
            return undefined;
          }
        },
      });
      this.sock = sock;
      this.logger.info({ version: this.version?.join('.') ?? 'default' }, 'Opening connection to WhatsApp');

      sock.ev.on('creds.update', saveCreds);
      sock.ev.on('connection.update', (update) => {
        this.onConnectionUpdate(update).catch((err) => this.logger.error({ err }, 'connection.update handler failed'));
      });
      sock.ev.on('messages.upsert', ({ messages = [], type }) => {
        for (const message of messages) {
          handleIncoming(this, message, type).catch((err) =>
            this.logger.error({ err, chat: message?.key?.remoteJid }, 'Message handler failed'),
          );
        }
      });
      sock.ev.on('group-participants.update', (update) => {
        onGroupParticipants(this, update).catch((err) => this.logger.error({ err }, 'group-participants handler failed'));
      });
      sock.ev.on('groups.update', (updates = []) => {
        for (const update of updates) if (update?.id) this.groupCache.delete(update.id);
      });
      sock.ev.on('call', (calls) => this.onCall(calls));
    } catch (err) {
      this.logger.error({ err }, 'Could not start the connection, retrying in 5s');
      this.started = false;
      this.scheduleStart(5000);
    }
  }

  scheduleStart(delayMs) {
    if (this.shuttingDown) return;
    setTimeout(() => this.start(), delayMs);
  }

  async onConnectionUpdate(update) {
    const { connection, lastDisconnect, qr } = update;
    if (qr) await this.handleQr(qr);
    if (connection === 'open') {
      await this.onOpen();
    } else if (connection === 'close') {
      await this.onClose(lastDisconnect);
    }
  }

  async handleQr(qr) {
    const pairing = this.config.pairing;
    const registered = !!this.sock?.authState?.creds?.registered;
    if (!registered && pairing.enabled && pairing.phoneNumber) {
      if (!this.pairingRequested) {
        this.pairingRequested = true;
        try {
          const code = await this.sock.requestPairingCode(pairing.phoneNumber);
          this.logger.info(`PAIRING CODE: ${formatPairingCode(code)}`);
          console.log(`\n  ${formatPairingCode(code)}\n  Enter it in WhatsApp > Linked devices > Link with phone number.\n`);
        } catch (err) {
          this.pairingRequested = false;
          this.logger.error({ err }, 'Could not request a pairing code, falling back to QR');
        }
      }
      return;
    }
    this.logger.info('Scan the QR code below with WhatsApp > Linked devices > Link a device');
    qrcode.generate(qr, { small: true }, (ascii) => console.log(ascii));
    try {
      const { default: QRCode } = await import('qrcode');
      fs.mkdirSync(this.config.logDir, { recursive: true });
      const file = path.join(this.config.logDir, 'qr.png');
      fs.writeFileSync(file, await QRCode.toBuffer(qr, { width: 420, margin: 2 }));
      this.logger.info(`QR code image saved to ${file}`);
    } catch {
      /* the terminal QR is enough */
    }
  }

  async onOpen() {
    const me = this.sock.user;
    this.reconnectAttempts = 0;
    this.pairingRequested = false;
    this.db.inc('stats.connects');
    this.db.set('stats.lastConnectedAt', new Date().toISOString());
    this.logger.info(`Connected as ${me?.name ?? 'unknown'} (+${phoneFromJid(me?.id ?? '')})`);
    this.sock.sendPresenceUpdate?.('unavailable').catch(() => {});
    if (!this.config.connection.notifyOwnerOnConnect) return;
    const text =
      `✅ *${this.runtime.botName}* is online!\n` +
      `⏱ Started ${formatDuration(Date.now() - this.stats.startedAt)} ago\n` +
      `⚡ ${this.plugins.list.length} commands loaded\n` +
      `Type *${this.runtime.prefixes[0] ?? ''}menu* to begin.`;
    for (const owner of ownerNumbers(this)) {
      const jid = phoneToJid(owner);
      if (jid) await this.sock.sendMessage(jid, { text }).catch(() => {});
    }
  }

  async onClose(lastDisconnect) {
    this.started = false;
    this.sock = null;
    if (this.shuttingDown) return;
    const err = lastDisconnect?.error;
    const statusCode = statusCodeOf(err);
    this.logger.warn({ statusCode, reason: DisconnectReason[statusCode] ?? 'unknown', message: err?.message }, 'Connection closed');

    if (statusCode === DisconnectReason.loggedOut || statusCode === 401) {
      this.logger.error('Logged out of WhatsApp: clearing the session, a new QR code will appear in a moment');
      this.wipeSession();
      return this.scheduleStart(2000);
    }
    if (statusCode === DisconnectReason.restartRequired || statusCode === 515) return this.scheduleStart(1500);
    if (statusCode === DisconnectReason.connectionReplaced || statusCode === 440) {
      this.logger.error('This session was replaced by another login of the same account');
    }
    if (!this.config.connection.autoReconnect) {
      this.logger.error('Auto-reconnect is disabled. Exiting.');
      process.exit(1);
    }
    const delay = Math.min(2000 * 2 ** Math.min(this.reconnectAttempts, 5), this.config.connection.maxReconnectDelayMs);
    this.reconnectAttempts++;
    this.logger.info(`Reconnecting in ${Math.round(delay / 1000)}s`);
    this.scheduleStart(delay);
  }

  wipeSession() {
    try {
      fs.rmSync(this.config.sessionDir, { recursive: true, force: true });
      this.logger.info('Session folder deleted');
    } catch (err) {
      this.logger.error({ err }, 'Could not delete the session folder');
    }
  }

  onCall(calls = []) {
    if (!this.config.connection.rejectCalls || !this.sock) return;
    for (const call of calls) {
      if (call?.status === 'offer' && !call.isGroup) {
        this.sock.rejectCall(call.id, call.from).catch(() => {});
        this.logger.info({ from: call.from }, 'Rejected an incoming call');
      }
    }
  }

  async shutdown() {
    this.shuttingDown = true;
    this.started = false;
    this.db?.saveNow();
    try {
      this.sock?.end(undefined);
    } catch {
      /* ignore */
    }
  }
}

export default Bot;
