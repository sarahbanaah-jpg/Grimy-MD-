import { getContentType, downloadMediaMessage } from '@whiskeysockets/baileys';

/** Message wrappers that can hide the real content (ephemeral, view-once, edits, captioned docs). */
const WRAPPERS = [
  'ephemeralMessage',
  'viewOnceMessage',
  'viewOnceMessageV2',
  'viewOnceMessageV2Extension',
  'documentWithCaptionMessage',
  'editedMessage',
  'deviceSentMessage',
  'groupStatusMessageV2',
  'botInvokeMessage',
];

export function unwrapMessage(message, depth = 0) {
  if (!message || depth > 12) return message;
  for (const key of WRAPPERS) {
    const inner = message[key];
    if (inner && inner.message) return unwrapMessage(inner.message, depth + 1);
  }
  return message;
}

/** Detects view-once even when it is nested inside another wrapper. */
export function detectViewOnce(rawMessage) {
  let m = rawMessage;
  for (let i = 0; i < 12 && m; i++) {
    if (m.viewOnceMessage || m.viewOnceMessageV2 || m.viewOnceMessageV2Extension) return true;
    const next = WRAPPERS.map((k) => m[k]?.message).find(Boolean);
    if (!next) break;
    m = next;
  }
  return false;
}

const toNum = (v) => (v == null ? null : typeof v === 'object' && typeof v.toNumber === 'function' ? v.toNumber() : Number(v));

export function getMessageText(message) {
  if (!message) return '';
  if (typeof message.conversation === 'string') return message.conversation;
  const ext = message.extendedTextMessage;
  if (ext) return ext.text ?? ext.matchedText ?? '';
  if (message.imageMessage) return message.imageMessage.caption ?? '';
  if (message.videoMessage) return message.videoMessage.caption ?? '';
  if (message.documentMessage) return message.documentMessage.caption ?? '';
  if (message.buttonsResponseMessage) return message.buttonsResponseMessage.selectedButtonId || message.buttonsResponseMessage.selectedDisplayText || '';
  if (message.listResponseMessage) return message.listResponseMessage.singleSelectReply?.selectedRowId || message.listResponseMessage.title || '';
  if (message.templateButtonReplyMessage) return message.templateButtonReplyMessage.selectedId || message.templateButtonReplyMessage.selectedDisplayText || '';
  if (message.interactiveResponseMessage) return message.interactiveResponseMessage.body?.text ?? '';
  if (message.pollCreationMessage) return message.pollCreationMessage.name ?? '';
  return '';
}

/** contextInfo can live on any message type; find it wherever it is. */
export function getContextInfo(message) {
  if (!message) return null;
  for (const value of Object.values(message)) {
    if (value && typeof value === 'object' && value.contextInfo) return value.contextInfo;
  }
  return null;
}

export function getMediaInfo(message) {
  if (!message) return null;
  if (message.imageMessage) {
    const img = message.imageMessage;
    return { type: 'image', mime: img.mimetype || 'image/jpeg', isAnimated: false, viewOnce: !!img.viewOnce, size: toNum(img.fileLength), caption: img.caption ?? '' };
  }
  if (message.videoMessage) {
    const vid = message.videoMessage;
    return { type: 'video', mime: vid.mimetype || 'video/mp4', isAnimated: !!vid.gifPlayback, gif: !!vid.gifPlayback, seconds: toNum(vid.seconds), viewOnce: !!vid.viewOnce, size: toNum(vid.fileLength), caption: vid.caption ?? '' };
  }
  if (message.audioMessage) {
    const aud = message.audioMessage;
    return { type: 'audio', mime: aud.mimetype || 'audio/ogg', isPtt: !!aud.ptt, seconds: toNum(aud.seconds), viewOnce: !!aud.viewOnce, size: toNum(aud.fileLength) };
  }
  if (message.stickerMessage) {
    const st = message.stickerMessage;
    return { type: 'sticker', mime: st.mimetype || 'image/webp', isAnimated: !!st.isAnimated, isVideo: !!st.isVideo, isLottie: !!st.isLottie, viewOnce: false, size: toNum(st.fileLength) };
  }
  if (message.documentMessage) {
    const doc = message.documentMessage;
    return { type: 'document', mime: doc.mimetype || 'application/octet-stream', fileName: doc.fileName || 'file', size: toNum(doc.fileLength), caption: doc.caption ?? '' };
  }
  return null;
}

export function getQuoted(message) {
  const contextInfo = getContextInfo(message);
  if (!contextInfo?.quotedMessage) return null;
  const raw = contextInfo.quotedMessage;
  const inner = unwrapMessage(raw);
  const participant = contextInfo.participant ?? null;
  return {
    raw,
    message: inner,
    key: { remoteJid: null, id: contextInfo.stanzaId ?? null, participant },
    stanzaId: contextInfo.stanzaId ?? null,
    participant,
    sender: participant,
    isViewOnce: detectViewOnce(raw),
    type: getContentType(inner) ?? null,
    text: getMessageText(inner),
    media: getMediaInfo(inner),
    mentions: (contextInfo.mentionedJid ?? []).map(String),
  };
}

/** Downloads media from a WAMessage (or a bare IMessage) into a Buffer. */
export async function downloadMediaFrom(bot, target, type = 'buffer') {
  const message = target?.key ? target : { key: { remoteJid: '', id: '' }, message: target };
  const inner = unwrapMessage(message.message);
  if (!inner || !getContentType(inner) || !getMediaInfo(inner)) throw new Error('There is no media to download here.');
  return downloadMediaMessage(
    { ...message, message: inner },
    type,
    {},
    { reuploadRequest: bot.sock.updateMediaMessage, logger: bot.logger.child({ level: 'silent' }) },
  );
}

export const MEDIA_WORDS = { image: 'image', video: 'video', audio: 'audio', sticker: 'sticker', document: 'document' };
