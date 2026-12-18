/**
 * Self test: runs the bot's message handler and plugins against a mocked WhatsApp
 * socket, so command logic can be verified without a real phone or account.
 *
 *   npm run selftest
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const DATA_DIR = path.join(os.tmpdir(), `grimy-md-selftest-${process.pid}`);
fs.rmSync(DATA_DIR, { recursive: true, force: true });

Object.assign(process.env, {
  DATA_DIR,
  SESSION_DIR: path.join(DATA_DIR, 'session'),
  OWNER_NUMBERS: '2348000000001',
  BOT_MODE: 'public', // tests begin in public mode; self mode is tested explicitly below
  OWNER_NAME: 'Test Owner',
  PREFIX: '.',
  LOG_LEVEL: process.env.LOG_LEVEL ?? 'error',
  LOG_PRETTY: 'false',
  NO_COLOR: '1',
  COMMAND_COOLDOWN_MS: '0',
  NOTIFY_ON_CONNECT: 'false',
});

const { config } = await import('../config.js');
const { Bot } = await import('../lib/client.js');
const { logger } = await import('../lib/logger.js');
const { handleIncoming } = await import('../lib/handler.js');
const { onGroupParticipants } = await import('../lib/group-events.js');
const { containsLink } = await import('../lib/automod.js');
const sharp = (await import('sharp')).default;
const { Sticker } = await import('wa-sticker-formatter');
const { buildMenu } = await import('../plugins/main/menu.js');

const OWNER = '2348000000001@s.whatsapp.net';
const ADMIN = '2348000000002@s.whatsapp.net';
const MEMBER = '2348000000003@s.whatsapp.net';
const BOT = '2348000000000@s.whatsapp.net';
const GROUP = '120363000000000000@g.us';

let passed = 0;
let failed = 0;
const failures = [];

function check(name, condition, detail = '') {
  if (condition) {
    passed += 1;
    console.log(`  PASS  ${name}`);
  } else {
    failed += 1;
    failures.push(`${name}${detail ? `: ${detail}` : ''}`);
    console.log(`  FAIL  ${name}${detail ? ` -> ${detail}` : ''}`);
  }
}

const png = await sharp({ create: { width: 64, height: 64, channels: 4, background: { r: 30, g: 140, b: 220, alpha: 1 } } }).png().toBuffer();
const webp = await new Sticker(png, { pack: 'selftest', author: 'test' }).build();

const media = () => ({ mediaKey: Buffer.alloc(32), url: '', directPath: '', fileLength: 100 });

function quoted(kind) {
  const sender = MEMBER;
  if (kind === 'image') return { message: { imageMessage: { ...media(), mimetype: 'image/png' } }, stanzaId: 'Q1', sender };
  if (kind === 'sticker') return { message: { stickerMessage: { ...media(), mimetype: 'image/webp', isAnimated: false } }, stanzaId: 'Q2', sender };
  if (kind === 'viewonce') return { message: { viewOnceMessageV2: { message: { imageMessage: { ...media(), mimetype: 'image/jpeg', viewOnce: true, caption: 'secret' } } } }, stanzaId: 'Q3', sender };
  if (kind === 'text') return { message: { conversation: 'hello from quoted text' }, stanzaId: 'Q4', sender };
  throw new Error(`unknown quote kind ${kind}`);
}

let seq = 0;
function makeMessage({ chat = GROUP, sender = MEMBER, text = '', fromMe = false, isGroup = true, quote = null, mentions = [], image = false, pushName = 'Tester' } = {}) {
  const key = { remoteJid: chat, id: `MSG${++seq}`, fromMe };
  if (isGroup) key.participant = sender;
  const contextInfo = {};
  if (quote) {
    contextInfo.stanzaId = quote.stanzaId;
    contextInfo.participant = quote.sender;
    contextInfo.quotedMessage = quote.message;
  }
  if (mentions.length) contextInfo.mentionedJid = mentions;
  let message;
  if (image) message = { imageMessage: { ...media(), mimetype: 'image/png', caption: text || null } };
  else message = { extendedTextMessage: { text } };
  if (Object.keys(contextInfo).length) {
    if (message.extendedTextMessage) message.extendedTextMessage.contextInfo = contextInfo;
    else message.imageMessage.contextInfo = contextInfo;
  }
  return { key, message, pushName, messageTimestamp: Math.floor(Date.now() / 1000) };
}

const groupMeta = {
  id: GROUP,
  subject: 'Grimy Test Group',
  desc: 'A group used for tests',
  creation: 1700000000,
  owner: OWNER,
  ownerPn: OWNER,
  announce: false,
  size: 4,
  participants: [
    { id: OWNER, phoneNumber: OWNER, admin: 'superadmin', name: 'Owner' },
    { id: ADMIN, phoneNumber: ADMIN, admin: 'admin', name: 'Admin' },
    { id: MEMBER, phoneNumber: MEMBER, admin: null, name: 'Member' },
    { id: BOT, phoneNumber: BOT, admin: 'admin', name: 'grimy MD' },
  ],
};

const calls = { participants: [], settings: [], descriptions: [], subjects: [], leaves: [], invites: 0, joins: 0, broadcast: 0, profileUpdates: 0 };
const sent = [];
let lastSent = [];

function makeSock() {
  return {
    user: { id: `${BOT.split('@')[0]}:7@s.whatsapp.net`, name: 'grimy MD' },
    async sendMessage(jid, content, opts = {}) {
      const message = { jid, content, opts, key: { remoteJid: jid, id: `SENT${sent.length + 1}`, fromMe: true } };
      sent.push(message);
      return message;
    },
    async sendPresenceUpdate() {},
    async readMessages() {},
    async groupMetadata() {
      return groupMeta;
    },
    async groupParticipantsUpdate(jid, participants, action) {
      calls.participants.push({ participants, action });
      return participants.map((p) => ({ status: '200', jid: p }));
    },
    async groupSettingUpdate(jid, setting) {
      calls.settings.push(setting);
    },
    async groupUpdateDescription(jid, text) {
      calls.descriptions.push(text);
    },
    async groupUpdateSubject(jid, text) {
      calls.subjects.push(text);
    },
    async groupLeave() {
      calls.leaves.push(true);
    },
    async groupInviteCode() {
      calls.invites += 1;
      return 'INVITECODE';
    },
    async groupRevokeInvite() {
      return 'NEWCODE';
    },
    async groupAcceptInvite() {
      calls.joins += 1;
      return '123456789@g.us';
    },
    async groupFetchAllParticipating() {
      calls.broadcast += 1;
      return { '111111111@g.us': {} };
    },
    async updateProfilePicture() {
      calls.profileUpdates += 1;
    },
    async profilePictureUrl() {
      return null;
    },
    async rejectCall() {},
  };
}

const bot = new Bot(config, logger);
bot.sock = makeSock();
bot.started = true;
await bot.init();
bot.downloadMedia = async (target) => {
  const body = target?.message ?? target;
  if (body?.stickerMessage) return webp;
  if (body?.imageMessage) return png;
  throw new Error('no downloadable media in mock');
};

async function run(message) {
  bot.cooldowns.clear(); // per-user cooldowns would make consecutive tests flaky
  sent.length = 0;
  await handleIncoming(bot, message, 'notify');
  lastSent = sent.slice();
  return sent.map((s) => s.content);
}

const textOf = (content) => (content?.text ?? content?.caption ?? '').toString();
const lastText = (contents) => textOf(contents[contents.length - 1]);

console.log('\n== plugin loading ==');
check('plugins loaded', bot.plugins.list.length >= 50, `${bot.plugins.list.length} plugins`);
check('no plugin errors', bot.plugins.errors.length === 0, JSON.stringify(bot.plugins.errors));
check('every plugin has a description', bot.plugins.list.every((p) => p.description), bot.plugins.list.filter((p) => !p.description).map((p) => p.name).join(','));
check('categories present', ['main', 'ai', 'sticker', 'tools', 'group', 'fun', 'owner'].every((c) => bot.plugins.categories.includes(c)), bot.plugins.categories.join(','));

console.log('\n== basic commands (group, member) ==');
let out = await run(makeMessage({ sender: MEMBER, text: '.ping' }));
check('ping replies (send + edit)', out.length === 2 && /Pong/.test(out.map(textOf).join(' ')) && out[1].edit !== undefined, JSON.stringify(out));
out = await run(makeMessage({ sender: MEMBER, text: '.menu' }));
const menuText = lastText(out);
check('menu mentions bot name', /ɢʀɪᴍʏ ᴍᴅ/.test(menuText), menuText.slice(0, 80));
check('menu lists ping', /\.ping/.test(menuText));
check('menu hides owner commands for member', !/\.eval\b/.test(menuText));
out = await run(makeMessage({ sender: OWNER, text: '.menu all' }));
check('menu all shows owner commands', /\.eval\b/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.help ping' }));
check('help ping', /Aliases: \.p\b/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.help nonsense' }));
check('help unknown', /do not know/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.pign' }));
check('did you mean suggestion', /Did you mean \*\.ping\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.alive' }));
check('alive', /alive/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.uptime' }));
check('uptime', /has been up/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.stats' }));
check('stats (owner)', /stats/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.owner' }));
check('owner contact card', out[0]?.contacts?.contacts?.[0]?.vcard?.includes('2348000000001'));
out = await run(makeMessage({ sender: MEMBER, text: '.profile' }));
check('profile without picture', /no profile picture/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.notacommand' }));
check('random unknown command is silent', out.length === 0, JSON.stringify(out));

console.log('\n== mode, ban, prefix, eval ==');
out = await run(makeMessage({ sender: MEMBER, text: '.mode self' }));
check('mode is owner only', out.length === 0);
out = await run(makeMessage({ sender: OWNER, text: '.mode self' }));
check('owner sets mode self', /Mode set to \*self\*/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.ping' }));
check('self mode ignores members', out.length === 0);
out = await run(makeMessage({ sender: OWNER, text: '.ping' }));
check('self mode still answers owner', out.length === 2);
await run(makeMessage({ sender: OWNER, text: '.mode public' }));
check('mode back to public', bot.runtime.mode === 'public');

out = await run(makeMessage({ sender: OWNER, text: `.ban ${MEMBER} spam` }));
check('owner bans a member', /Banned \*1\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.ping' }));
check('banned member ignored', out.length === 0);
out = await run(makeMessage({ sender: OWNER, text: '.banlist' }));
check('banlist shows member', /2348000000003/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.unban 2348000000003' }));
check('unban', /Unbanned \*1\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.ping' }));
check('unbanned member works again', out.length === 2);
out = await run(makeMessage({ sender: OWNER, text: '.ban 2348000000001' }));
check('owner cannot ban owner', /cannot be banned/.test(lastText(out)), lastText(out));

out = await run(makeMessage({ sender: OWNER, text: '.prefix !' }));
check('prefix changed', /Prefix set to \*!\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.ping' }));
check('old prefix ignored', out.length === 0);
out = await run(makeMessage({ sender: MEMBER, text: '!ping' }));
check('new prefix works', out.length === 2);
out = await run(makeMessage({ sender: OWNER, text: '!prefix .' }));
check('prefix restored', /Prefix set to \*\.\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: OWNER, text: '!ping' }));
check('old prefix ignored again', out.length === 0);
out = await run(makeMessage({ sender: OWNER, text: '.ping' }));
check('old prefix works again', out.length === 2, JSON.stringify(out));

out = await run(makeMessage({ sender: OWNER, text: '.eval 1+1' }));
check('owner eval', /2/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.eval 1+1' }));
check('eval is owner only', out.length === 0);
out = await run(makeMessage({ sender: OWNER, text: '.reload' }));
check('reload', /Reloaded \*[0-9]+\* plugins/.test(lastText(out)), lastText(out));

console.log('\n== ai ==');
out = await run(makeMessage({ sender: MEMBER, text: '.ai hello' }));
if (config.ai.apiKey) check('ai reply', lastText(out).length > 2 && !/failed/.test(lastText(out)), lastText(out).slice(0, 80));
else check('ai not configured message', /not configured/.test(lastText(out)), lastText(out));

console.log('\n== stickers and media ==');
out = await run(makeMessage({ sender: MEMBER, text: '.sticker', quote: quoted('image') }));
check('sticker from quoted image', Buffer.isBuffer(out[0]?.sticker) && out[0].sticker.subarray(8, 12).toString() === 'WEBP');
out = await run(makeMessage({ sender: MEMBER, text: '.sticker' }));
check('sticker without media explains usage', /Reply to an image/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.s full', image: true }));
check('sticker from attached image with caption', Buffer.isBuffer(out[0]?.sticker));
out = await run(makeMessage({ sender: MEMBER, text: '.toimage', quote: quoted('sticker') }));
check('toimage from quoted sticker', Buffer.isBuffer(out[0]?.image));
out = await run(makeMessage({ sender: MEMBER, text: '.take New Pack | Someone', quote: quoted('sticker') }));
check('take re-wraps sticker', Buffer.isBuffer(out[0]?.sticker));
out = await run(makeMessage({ sender: MEMBER, text: '.tovideo', quote: quoted('sticker') }));
check('tovideo produces mp4', Buffer.isBuffer(out[0]?.video) && out[0].video.length > 1000, out[0]?.video?.length);
out = await run(makeMessage({ sender: MEMBER, text: '.vv', quote: quoted('viewonce') }));
check('vv reveals view-once image', Buffer.isBuffer(out[0]?.image) && /secret/.test(out[0].caption));
out = await run(makeMessage({ sender: MEMBER, text: '.vv', quote: quoted('image') }));
check('vv without view-once explains usage', /view-once/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.qr hello world' }));
check('qr produces image', Buffer.isBuffer(out[0]?.image));

console.log('\n== tools ==');
const calc = async (expr, expected) => {
  const o = await run(makeMessage({ sender: MEMBER, text: `.calc ${expr}` }));
  check(`calc ${expr}`, new RegExp(`= \\*${expected}\\*`).test(lastText(o)), lastText(o));
};
await calc('2+2*5', '12');
await calc('sqrt(144)', '12');
await calc('15% of 80', '12');
await calc('2^10', '1024');
out = await run(makeMessage({ sender: MEMBER, text: '.calc import("fs")' }));
check('calc blocks import', /could not calculate/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.weather Lagos' }));
check('weather Lagos', /Lagos/.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.define hello' }));
check('define hello', (/hello/i.test(lastText(out)) && /_noun_|_exclamation_|_verb_/.test(lastText(out))) || /dictionary lookup .* temporarily unavailable/i.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.wiki Python (programming language)' }));
check('wiki Python', /Python/.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.npm express' }));
check('npm express', /express@/.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.github WhiskeySockets/Baileys' }));
check('github Baileys', /WhiskeySockets\/Baileys/.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.translate es hello world' }));
check('translate to spanish', /Hola Mundo/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.lyrics Blinding Lights' }));
check('lyrics', /Blinding Lights/.test(lastText(out)) && lastText(out).length > 200, lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: MEMBER, text: '.meme' }));
check('meme returns image or friendly failure', out.length === 1 && (out[0]?.image !== undefined || /could not find/.test(lastText(out))), lastText(out).slice(0, 80));

console.log('\n== fun ==');
out = await run(makeMessage({ sender: MEMBER, text: '.quote' }));
check('quote', /— \*/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.joke' }));
check('joke', lastText(out).length > 10);
out = await run(makeMessage({ sender: MEMBER, text: '.fact' }));
check('fact', lastText(out).length > 10);
out = await run(makeMessage({ sender: MEMBER, text: '.8ball will it rain?' }));
check('8ball', /rain/.test(lastText(out)) && lastText(out).length > 25);
out = await run(makeMessage({ sender: MEMBER, text: '.roll 2d6' }));
check('roll 2d6', /2d6/.test(lastText(out)) && /= \*\d+\*/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.flip' }));
check('flip', /Heads|Tails/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.ship Ana, Sam' }));
check('ship', /Ana/.test(lastText(out)) && /%/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.rate pizza' }));
check('rate', /\/100/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.truth' }));
check('truth', /Truth/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.dare' }));
check('dare', /Dare/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.pick pizza, sushi, pasta' }));
check('pick', /I pick: \*/.test(lastText(out)));

console.log('\n== group commands ==');
out = await run(makeMessage({ sender: MEMBER, text: `.kick ${MEMBER}` }));
check('kick blocked for non-admin', /Only group admins/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: ADMIN, text: '.kick', mentions: [MEMBER] }));
check('kick by admin calls WhatsApp', calls.participants.at(-1)?.action === 'remove' && calls.participants.at(-1)?.participants[0] === MEMBER && /done/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: ADMIN, text: '.promote', mentions: [MEMBER] }));
check('promote by admin', calls.participants.at(-1)?.action === 'promote');
out = await run(makeMessage({ sender: ADMIN, text: '.demote', mentions: [BOT] }));
check('demote by admin', calls.participants.at(-1)?.action === 'demote');
out = await run(makeMessage({ sender: ADMIN, text: '.add 2348012345678' }));
check('add by admin', calls.participants.at(-1)?.action === 'add' && calls.participants.at(-1)?.participants[0] === '2348012345678@s.whatsapp.net');
out = await run(makeMessage({ sender: ADMIN, text: '.mute' }));
check('mute closes group', calls.settings.at(-1) === 'announcement' && /locked/i.test(lastText(out)));
out = await run(makeMessage({ sender: ADMIN, text: '.unmute' }));
check('unmute opens group', calls.settings.at(-1) === 'not_announcement');
out = await run(makeMessage({ sender: ADMIN, text: '.tagall meeting now' }));
check('tagall mentions all', lastSent[0]?.opts?.mentions?.length === 4 && /meeting now/.test(lastText(out)), JSON.stringify(lastSent[0]?.opts?.mentions));
out = await run(makeMessage({ sender: ADMIN, text: '.hidetag secret' }));
check('hidetag mentions all without listing names', lastSent[0]?.opts?.mentions?.length === 4 && /secret/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.tagall' }));
check('tagall blocked for non-admin', /Only group admins/.test(lastText(out)));
out = await run(makeMessage({ sender: MEMBER, text: '.gclink' }));
check('gclink blocked for non-admin', /Only group admins/.test(lastText(out)));
out = await run(makeMessage({ sender: ADMIN, text: '.gclink' }));
check('gclink works for admin', /chat\.whatsapp\.com\/INVITECODE/.test(lastText(out)));
out = await run(makeMessage({ sender: ADMIN, text: '.resetlink' }));
check('resetlink', /NEWCODE/.test(lastText(out)));
out = await run(makeMessage({ sender: ADMIN, text: '.setdesc New description' }));
check('setdesc', calls.descriptions.at(-1) === 'New description');
out = await run(makeMessage({ sender: ADMIN, text: '.setname Fresh Name' }));
check('setname', calls.subjects.at(-1) === 'Fresh Name');
out = await run(makeMessage({ sender: MEMBER, text: '.groupinfo' }));
check('groupinfo', /Grimy Test Group/.test(lastText(out)) && /Members: \*4\*/.test(lastText(out)), lastText(out).slice(0, 80));
out = await run(makeMessage({ sender: ADMIN, text: '.leave' }));
check('leave calls groupLeave', calls.leaves.length === 1);

console.log('\n== antilink ==');
out = await run(makeMessage({ sender: ADMIN, text: '.antilink on' }));
check('antilink on', /Antilink is \*on\*/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: 'check this https://example.com/hello' }));
check('member link deleted + warned', out.some((c) => c?.delete !== undefined) && /not allowed/.test(out.map(textOf).join(' ')), JSON.stringify(out.map((c) => Object.keys(c))));
out = await run(makeMessage({ sender: ADMIN, text: 'my link https://example.com' }));
check('admin link is not touched', out.length === 0);
out = await run(makeMessage({ sender: MEMBER, text: 'normal message without links' }));
check('normal message is untouched', out.length === 0);
await run(makeMessage({ sender: ADMIN, text: '.antilink set warn' }));
await run(makeMessage({ sender: ADMIN, text: '.antilink max 2' }));
out = await run(makeMessage({ sender: MEMBER, text: 'https://a.com' }));
check('warning 1/2', /Warning 1\/2/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: 'https://b.com' }));
check('second warning kicks', /removed/.test(lastText(out)) && calls.participants.at(-1)?.action === 'remove', lastText(out));
await run(makeMessage({ sender: ADMIN, text: '.antilink off' }));
check('link regex detects invites', containsLink('join chat.whatsapp.com/ABC123') && !containsLink('hello world') && !containsLink('the end.'));

console.log('\n== welcome / goodbye ==');
out = await run(makeMessage({ sender: ADMIN, text: '.welcome set Welcome {user} to *{group}*! You are #{count}' }));
check('welcome set', /saved and messages enabled/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: ADMIN, text: '.welcome preview' }));
check('welcome preview', /Preview/.test(lastText(out)) && /Grimy Test Group/.test(lastText(out)), lastText(out).slice(0, 80));
sent.length = 0;
await onGroupParticipants(bot, { id: GROUP, participants: ['2348000000005@s.whatsapp.net'], action: 'add' });
check('welcome sent on join', sent.length === 1 && /Grimy Test Group/.test(textOf(sent[0].content)) && sent[0].content?.mentions?.includes('2348000000005@s.whatsapp.net'), JSON.stringify(sent.map((s) => s.content)));
await run(makeMessage({ sender: ADMIN, text: '.goodbye on' }));
sent.length = 0;
await onGroupParticipants(bot, { id: GROUP, participants: ['2348000000006@s.whatsapp.net'], action: 'remove' });
check('goodbye sent on leave', sent.length === 1 && /Goodbye/.test(textOf(sent[0].content)));
await run(makeMessage({ sender: ADMIN, text: '.goodbye off' }));
sent.length = 0;
await onGroupParticipants(bot, { id: GROUP, participants: ['2348000000007@s.whatsapp.net'], action: 'remove' });
check('goodbye off sends nothing', sent.length === 0);

console.log('\n== private chat ==');
out = await run(makeMessage({ isGroup: false, chat: MEMBER, sender: MEMBER, text: '.ping' }));
check('ping works in private chat', out.length === 2);
out = await run(makeMessage({ isGroup: false, chat: MEMBER, sender: MEMBER, text: '.kick' }));
check('group-only command explains itself in private chat', /only works in groups/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ isGroup: false, chat: OWNER, sender: OWNER, text: '.join https://chat.whatsapp.com/ABCDEFGHIJK' }));
check('owner join group', calls.joins === 1 && /Joined/.test(lastText(out)));
out = await run(makeMessage({ isGroup: false, chat: OWNER, sender: OWNER, text: '.broadcast hello all' }));
check('broadcast reaches groups', calls.broadcast === 1 && /finished/.test(lastText(out)) && sent.some((s) => s.jid === '111111111@g.us'));

console.log('\n== misc ==');
out = await run(makeMessage({ sender: OWNER, text: '.setbotname Grimy Bot' }));
check('setbotname', bot.runtime.botName === 'Grimy Bot' && /now called/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: MEMBER, text: '.menu' }));
check('menu shows new name', /ɢʀɪᴍʏ ʙᴏᴛ/.test(lastText(out)), lastText(out).slice(0, 60));
out = await run(makeMessage({ sender: OWNER, text: '.setbotname grimy MD' }));
out = await run(makeMessage({ sender: OWNER, text: '.allow 2348011112222' }));
check('allow user', /can now use the bot/.test(lastText(out)), lastText(out));
out = await run(makeMessage({ sender: OWNER, text: '.allowlist' }));
check('allowlist', /2348011112222/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.disallow 2348011112222' }));
check('disallow', /removed from the allow list/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.addowner 2348022223333' }));
check('addowner', /is now an owner/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.removeowner 2348022223333' }));
check('removeowner', /was removed/.test(lastText(out)));
out = await run(makeMessage({ sender: OWNER, text: '.setpp', quote: quoted('image') }));
check('setpp', calls.profileUpdates === 1 && /Profile picture updated/.test(lastText(out)));

// message with no content and status broadcast must be ignored
sent.length = 0;
await handleIncoming(bot, { key: { remoteJid: GROUP, id: 'x', fromMe: false, participant: MEMBER }, message: null, pushName: 'T' }, 'notify');
await handleIncoming(bot, makeMessage({ sender: MEMBER, text: '.ping', chat: 'status@broadcast' }), 'notify');
await handleIncoming(bot, makeMessage({ sender: MEMBER, text: '.ping' }), 'append');
check('empty / status / append messages ignored', sent.length === 0);

check('database file exists', fs.existsSync(path.join(DATA_DIR, 'database.json')));
bot.db.saveNow();
const db = JSON.parse(fs.readFileSync(path.join(DATA_DIR, 'database.json'), 'utf8'));
check('stats recorded', db.stats.messages > 50 && db.stats.commands > 30, JSON.stringify(db.stats));
check('runtime prefix saved', JSON.stringify(db.runtime.prefixes) === '["."]', JSON.stringify(db.runtime.prefixes));
check('no banned users left', Object.keys(db.banned).length === 0, JSON.stringify(db.banned));

// menu rendering for every context must not throw
for (const who of [MEMBER, OWNER]) {
  const menu = buildMenu({ bot, senderName: 'Tester', sender: who, isOwner: who === OWNER, isGroup: true, prefix: '.', chat: GROUP });
  check(`menu renders for ${who === OWNER ? 'owner' : 'member'}`, typeof menu === 'string' && menu.length > 200);
}

await bot.shutdown();
fs.rmSync(DATA_DIR, { recursive: true, force: true });

console.log(`\n${passed} passed, ${failed} failed`);
if (failed) {
  console.log('\nFailures:');
  for (const f of failures) console.log(` - ${f}`);
  process.exit(1);
}
process.exit(0);
