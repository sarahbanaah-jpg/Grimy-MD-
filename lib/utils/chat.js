/** Delete a sent message after `ms` milliseconds (best effort, ignored on error). */
export function autoDelete(bot, jid, sent, ms = 6000) {
  if (!sent?.key) return;
  const timer = setTimeout(() => {
    bot.sock.sendMessage(jid, { delete: sent.key }).catch(() => {});
  }, ms);
  timer.unref?.();
}
