import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const CATEGORY_ORDER = ['main', 'ai', 'sticker', 'tools', 'group', 'fun', 'owner', 'other'];

/**
 * Loads every plugins/<category>/<name>.js file.
 * Each file must export default { name, run(ctx), ...meta }.
 * Files starting with "_" are ignored (use them for shared helpers).
 */
export async function loadPlugins(dir, logger) {
  const map = new Map();
  const list = [];
  const errors = [];
  if (!fs.existsSync(dir)) return { map, list, categories: [], errors };

  const stamp = Date.now();
  const categoriesDirs = fs.readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();

  for (const categoryDir of categoriesDirs) {
    const fullDir = path.join(dir, categoryDir);
    const files = fs.readdirSync(fullDir).filter((f) => f.endsWith('.js') && !f.startsWith('_')).sort();
    for (const file of files) {
      try {
        const mod = await import(`${pathToFileURL(path.join(fullDir, file)).href}?v=${stamp}`);
        const raw = mod.default ?? Object.values(mod).find((v) => v && typeof v.run === 'function');
        if (!raw || typeof raw.run !== 'function' || !raw.name) throw new Error('Plugin must export default { name, run() }');
        const plugin = {
          aliases: [],
          description: '',
          usage: '',
          ownerOnly: false,
          adminOnly: false,
          botAdmin: false,
          groupOnly: false,
          privateOnly: false,
          cooldown: null,
          hidden: false,
          ...raw,
          category: raw.category ?? categoryDir,
        };
        plugin.name = String(plugin.name).toLowerCase();
        const keys = [plugin.name, ...plugin.aliases.map((a) => String(a).toLowerCase())];
        for (const key of [...new Set(keys)]) {
          if (map.has(key)) {
            logger.warn({ file: `${categoryDir}/${file}`, command: key, owner: map.get(key).name }, 'Duplicate command/alias skipped');
            continue;
          }
          map.set(key, plugin);
        }
        list.push(plugin);
      } catch (err) {
        errors.push({ file: `${categoryDir}/${file}`, message: err.message });
        logger.error({ err, file: `${categoryDir}/${file}` }, 'Failed to load plugin');
      }
    }
  }

  const present = [...new Set(list.map((p) => p.category))];
  const categories = [
    ...CATEGORY_ORDER.filter((c) => present.includes(c)),
    ...present.filter((c) => !CATEGORY_ORDER.includes(c)).sort(),
  ];
  return { map, list, categories, errors };
}
