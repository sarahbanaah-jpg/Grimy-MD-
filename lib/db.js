import fs from 'node:fs';
import path from 'node:path';

const isPlainObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);

function deepMerge(base, patch) {
  if (!isPlainObject(patch)) return patch === undefined ? base : patch;
  const out = isPlainObject(base) ? { ...base } : {};
  for (const [k, v] of Object.entries(patch)) {
    out[k] = isPlainObject(v) && isPlainObject(out[k]) ? deepMerge(out[k], v) : v;
  }
  return out;
}

function getPath(obj, p) {
  if (!p) return obj;
  let cur = obj;
  for (const key of String(p).split('.')) {
    if (cur === null || cur === undefined || typeof cur !== 'object') return undefined;
    cur = cur[key];
  }
  return cur;
}

function setPath(obj, p, value) {
  const keys = String(p).split('.');
  let cur = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const k = keys[i];
    if (!isPlainObject(cur[k])) cur[k] = {};
    cur = cur[k];
  }
  cur[keys[keys.length - 1]] = value;
  return value;
}

const DEFAULTS = () => ({
  version: 1,
  runtime: { mode: null, prefixes: null, botName: null },
  owners: [],
  banned: {},
  warnings: {},
  groups: {},
  allowed: { users: [] },
  stats: { messages: 0, commands: 0, connects: 0, startedAt: null, lastConnectedAt: null },
});

const groupDefaults = () => ({
  antilink: { enabled: false, action: 'delete', maxWarnings: 3 },
  welcome: { enabled: false, text: null },
  goodbye: { enabled: false, text: null },
});

/** Tiny JSON-file store with debounced atomic writes. */
export class Database {
  constructor(file) {
    this.file = file;
    this.data = DEFAULTS();
    this.timer = null;
    this.loadError = null;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    this.load();
  }

  load() {
    if (!fs.existsSync(this.file)) return this.writeNow();
    try {
      const raw = JSON.parse(fs.readFileSync(this.file, 'utf8'));
      this.data = deepMerge(DEFAULTS(), raw);
    } catch (err) {
      const backup = `${this.file}.corrupt-${Date.now()}`;
      try {
        fs.renameSync(this.file, backup);
      } catch {
        /* ignore */
      }
      this.data = DEFAULTS();
      this.loadError = { message: err.message, backup };
      this.writeNow();
    }
  }

  get(p, d) {
    const v = getPath(this.data, p);
    return v === undefined ? d : v;
  }

  set(p, v) {
    setPath(this.data, p, v);
    this.save();
    return v;
  }

  inc(p, n = 1) {
    return this.set(p, (Number(this.get(p, 0)) || 0) + n);
  }

  del(p) {
    const keys = String(p).split('.');
    const parent = getPath(this.data, keys.slice(0, -1).join('.'));
    if (parent && typeof parent === 'object') {
      delete parent[keys[keys.length - 1]];
      this.save();
    }
  }

  /** Group settings with defaults filled in. */
  group(jid) {
    const existing = this.data.groups[jid];
    if (!existing) {
      this.data.groups[jid] = groupDefaults();
      this.save();
      return this.data.groups[jid];
    }
    const merged = deepMerge(groupDefaults(), existing);
    this.data.groups[jid] = merged;
    return merged;
  }

  groupSet(jid, patch) {
    this.group(jid);
    this.data.groups[jid] = deepMerge(this.data.groups[jid], patch);
    this.save();
    return this.data.groups[jid];
  }

  save() {
    if (this.timer) return;
    this.timer = setTimeout(() => {
      this.timer = null;
      this.writeNow();
    }, 300);
    this.timer.unref?.();
  }

  writeNow() {
    if (this.timer) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    try {
      const tmp = `${this.file}.${process.pid}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(this.data, null, 2));
      fs.renameSync(tmp, this.file);
    } catch {
      /* never crash the bot because of a failed write */
    }
  }

  saveNow() {
    this.writeNow();
  }
}

export default Database;
