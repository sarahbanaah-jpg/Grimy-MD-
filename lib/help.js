export function permissionLabels(plugin) {
  return [
    plugin.ownerOnly && 'owner only',
    plugin.adminOnly && 'group admins',
    plugin.botAdmin && 'bot must be an admin',
    plugin.groupOnly && 'groups only',
    plugin.privateOnly && 'private chat only',
  ].filter(Boolean);
}

export function commandUsage(plugin, prefix = '.') {
  const usage = (plugin.usage || `{p}${plugin.name}`).replaceAll('{p}', prefix);
  const aliases = (plugin.aliases ?? []).length ? `\n• Aliases: ${plugin.aliases.map((a) => prefix + a).join(', ')}` : '';
  const perms = permissionLabels(plugin);
  return (
    `*${prefix}${plugin.name}*\n` +
    `${plugin.description || 'No description provided.'}\n` +
    `• Category: ${plugin.category}\n` +
    `• Usage: ${usage}` +
    aliases +
    (perms.length ? `\n• Requires: ${perms.join(', ')}` : '')
  );
}
