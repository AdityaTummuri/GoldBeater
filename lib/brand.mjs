// Reads and writes the brand file.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { LOOKS, pickLook, resolve } from './looks.mjs';
import { hex } from './color.mjs';
import { designMd, tokens } from './design.mjs';

const line = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const priv = (dir) => path.join(dir, '.goldbeater', 'brand.json');

// Keep a byte-for-byte copy of anything that is about to change.
const keep = (dir, n, text) => {
  const f = path.join(dir, n);
  if (fs.existsSync(f)) { const old = fs.readFileSync(f); if (old.equals(Buffer.from(text))) return; const b = path.join(dir, '.goldbeater/backup', `${crypto.createHash('sha256').update(old).digest('hex').slice(0, 16)}-${n}`); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(f, b); }
  fs.writeFileSync(f, text);
};
const theirs = (dir) => { const f = path.join(dir, 'DESIGN.md'); return fs.existsSync(f) && !/^look:\s*\S/m.test((fs.readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/) || [])[1] || ''); };

export function saveBrand(dir, { name, what, look, color, allow, art }) {
  const prev = readBrand(dir) || {};
  const b = { name: line(name || prev.name || 'Untitled'), what: line(what || prev.what || ''), allow: allow ?? prev.allow ?? [] };
  const asked = String(look || '').toLowerCase().trim();
  b.look = LOOKS[asked] ? asked : prev.look && !look ? prev.look : pickLook(`${b.what} ${asked}`);
  b.color = color === undefined ? prev.color || '' : hex(color) || '';
  b.art = Math.max(1, Math.round(+(art ?? prev.art ?? 1)) || 1); if (b.art === 1) delete b.art;
  if (typeof b.allow === 'string') b.allow = b.allow.split(/[\s,]+/).filter(Boolean);
  fs.mkdirSync(path.join(dir, '.goldbeater'), { recursive: true });
  if (prev.foreign || theirs(dir)) { fs.writeFileSync(priv(dir), JSON.stringify(b, null, 1)); return { ...b, foreign: true }; } // someone else's DESIGN.md is never rewritten
  keep(dir, 'DESIGN.md', designMd(b));
  keep(dir, 'design.tokens.json', JSON.stringify(tokens(resolve(b)), null, 2) + '\n');
  return b;
}

export function readBrand(dir) {
  const f = path.join(dir, 'DESIGN.md'); let b = null;
  if (fs.existsSync(f)) {
    const m = fs.readFileSync(f, 'utf8').match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (m) {
      b = {}; let top = '';
      for (const row of m[1].split(/\r?\n/)) {
        const i = row.indexOf(':'); if (i < 0) continue;
        const k = row.slice(0, i).trim(), v = row.slice(i + 1).trim().replace(/^(["'])(.*)\1$/, '$2').replace(/\\"/g, '"');
        if (!/^\s/.test(row)) { top = k; if (v || !(k in b)) b[k] = v; } else if (top === 'colors' && k === 'primary') b.primary = v;
      }
      b = { name: b.name, what: b.description || b.what || '', look: b.look, color: b.color, art: b.art, allow: b.allow, foreign: !b.look, primary: b.primary };
      if (b.foreign) b.color = hex(b.primary) || '';
    }
  }
  if ((!b || b.foreign) && fs.existsSync(priv(dir))) b = { ...(b || {}), ...JSON.parse(fs.readFileSync(priv(dir), 'utf8')) };
  if (!b || (!b.name && !b.look)) return null;
  b.look = LOOKS[b.look] ? b.look : pickLook(b.what);
  if (!Array.isArray(b.allow)) b.allow = String(b.allow || '').split(/[\s,]+/).filter(Boolean);
  b.art = +b.art > 1 ? +b.art : undefined;
  delete b.primary;
  return b;
}
