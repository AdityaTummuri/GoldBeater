// Every read and write goes through here, so a failure is one plain sentence and never leaves half a job behind.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';

export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex').slice(0, 16);
const WHY = { EACCES: 'there is no permission to use it', EPERM: 'there is no permission to use it', EROFS: 'the disk is read-only', ENOSPC: 'the disk is full', EDQUOT: 'the disk quota is used up', ENOENT: 'it does not exist', ENOTDIR: 'part of its path is a file, not a folder', EISDIR: 'it is a folder, not a file', EEXIST: 'something else is in the way', ENAMETOOLONG: 'its name is too long', ELOOP: 'its links lead back to each other', EMFILE: 'too many files are open', EBUSY: 'another program is using it', EIO: 'the disk reported an error' };
const brief = (f) => (f.length > 160 ? f.slice(0, 157) + '...' : f);
export const why = (e) => WHY[e?.code] || 'the computer refused';

// The raw messages of JavaScript and the file system mean nothing to the person reading them.
export function plainly(e) {
  if (e?.code && e.syscall) return `Cannot use ${brief(String(e.path || 'a file'))}: ${why(e)}.`;
  if (e instanceof TypeError || e instanceof RangeError || e instanceof ReferenceError || e instanceof SyntaxError || e instanceof URIError || e?.code || !e?.message) return 'Something in this request has a shape that cannot be used, and nothing more was written. Call slots to see what to send.';
  return e.message;
}

const stat = (f, link) => { try { return link ? fs.lstatSync(f) : fs.statSync(f); } catch (e) { if (e.code === 'ENOENT' || e.code === 'ENOTDIR') return null; throw new Error(`Cannot use ${brief(f)}: ${why(e)}.`); } };
export const place = (p, name = 'dir') => {
  if (typeof p !== 'string' || !p.trim() || p.includes('\0')) throw new Error(`${name} must be a path, such as /Users/me/project.`);
  return path.resolve(p.trim().replace(/^~(?=$|[/\\])/, () => os.homedir()));
};
// The project folder. It may not exist yet, but it must be possible for it to be a folder.
export function folder(p) {
  const dir = place(p ?? '.'); let up = dir, s; while (!(s = stat(up)) && path.dirname(up) !== up) up = path.dirname(up);
  if (s && !s.isDirectory()) throw new Error(`${up} is a file, not a folder. Send the project folder as dir.`);
  return dir;
}

export function load(f, name = path.basename(f), max = 2e8) {
  const s = stat(f); if (!s) return null; if (s.isDirectory()) throw new Error(`${name} is a folder, not a file.`); if (!s.isFile()) throw new Error(`${name} is not an ordinary file.`);
  if (s.size > max) throw new Error(`${name} is too large to read (${Math.round(s.size / 1e6)} MB).`);
  try { return fs.readFileSync(f); } catch (e) { throw new Error(`Cannot read ${name}: ${why(e)}.`); }
}
// Spreadsheet programs still save as UTF-16 and as Windows-1252.
export function decode(raw, name) {
  let t; if (raw[0] === 0xff && raw[1] === 0xfe) t = new TextDecoder('utf-16le').decode(raw); else if (raw[0] === 0xfe && raw[1] === 0xff) t = new TextDecoder('utf-16be').decode(raw);
  else { try { t = new TextDecoder('utf-8', { fatal: true }).decode(raw); } catch { t = new TextDecoder('windows-1252').decode(raw); } }
  if (t.includes('\0')) throw new Error(`${name} is not a text file.`);
  return t;
}

// Width and height from the first bytes of a picture: null when they do not say, undefined when this is no picture.
function sizeOf(b, svg) {
  const two = (w, h) => ((w = Math.round(w)) > 0 && (h = Math.round(h)) > 0 && Math.max(w, h) < 1e5 ? [w, h] : null), at = (i, n) => b.toString('latin1', i, i + n);
  if (svg) { const tag = /<(?:\w+:)?svg\b[^<>]*/i.exec(b.toString('utf8', 0, 65536))?.[0], n = (k) => new RegExp(`\\s${k}\\s*=\\s*["']\\s*([\\d.]+)(?:px)?\\s*["']`).exec(tag)?.[1], v = /\sviewBox\s*=\s*["']\s*[-\d.e]+[\s,]+[-\d.e]+[\s,]+([\d.]+)[\s,]+([\d.]+)/.exec(tag); return tag && (two(n('width'), n('height')) || (v ? two(v[1], v[2]) : null)); }
  if (at(0, 8) === '\x89PNG\r\n\x1a\n') return b.length < 24 ? null : two(b.readUInt32BE(16), b.readUInt32BE(20));
  if (at(0, 4) === 'RIFF' && at(8, 4) === 'WEBP') { if (b.length < 30) return null; const k = at(12, 4), n = b.readUInt32LE(21); return k === 'VP8X' ? two(b.readUIntLE(24, 3) + 1, b.readUIntLE(27, 3) + 1) : k === 'VP8L' ? two((n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1) : k === 'VP8 ' ? two(b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff) : null; }
  if (b[0] !== 0xff || b[1] !== 0xd8) return undefined;
  for (let i = 2; i + 9 < b.length && b[i] === 0xff;) { const m = b[i + 1]; if (m === 0xff) i++; else if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return two(b.readUInt16BE(i + 7), b.readUInt16BE(i + 5)); else i += m === 1 || (m >= 0xd0 && m <= 0xd8) ? 2 : 2 + b.readUInt16BE(i + 2); }
  return null;
}
// A picture the user named: its address from the pages, which all stand in the project folder itself, and its size.
// Throws the reason when it cannot be shown, as the end of a sentence without its full stop.
export function picture(dir, p) {
  p = String(p).trim(); const no = (s) => { throw new Error(`${p.length > 60 ? p.slice(0, 57) + '...' : p} ${s}`); };
  if (/^(?:[a-z][a-z\d+.-]+:|[\\/]{2})/i.test(p)) no('is a web address, and only files in the project folder can be shown');
  const ext = /\.(svg|png|jpe?g|webp)$/i.exec(p)?.[1].toLowerCase(); if (!ext) no('is not an svg, png, jpg or webp file');
  const f = path.resolve(dir, p), rel = path.relative(dir, f); if (path.isAbsolute(rel) || rel.split(path.sep)[0] === '..') no('is outside the project folder');
  let s; try { s = stat(f); } catch { no('cannot be read'); } if (!s) no('does not exist in the project folder'); if (!s.isFile()) no('is not a file');
  if (!within(rootOf(dir), fs.realpathSync(f))) no('is a link to a place outside the project folder');
  let fd, b = Buffer.alloc(Math.min(s.size, 5e5)); try { fd = fs.openSync(f, 'r'); b = b.subarray(0, fs.readSync(fd, b, 0, b.length, 0)); } catch (e) { no(`cannot be read: ${why(e)}`); } finally { if (fd !== undefined) fs.closeSync(fd); }
  const size = sizeOf(b, ext === 'svg'); if (size === undefined) no('does not hold a picture of that kind');
  return { url: rel.split(path.sep).map(encodeURIComponent).join('/'), size, path: rel.split(path.sep).join('/') };
}

// Goldbeater's own notes in .goldbeater. A damaged one is reported, not thrown.
export function note(dir, name) {
  const raw = load(path.join(dir, '.goldbeater', name), `.goldbeater/${name}`); if (!raw) return { value: null, bad: false };
  try { const value = JSON.parse(raw.toString('utf8')); if (value && typeof value === 'object' && !Array.isArray(value)) return { value, bad: false }; } catch {}
  return { value: null, bad: true };
}

const within = (root, real) => real === root || real.startsWith(root + path.sep), rootOf = (dir) => { try { return fs.realpathSync(dir); } catch { return dir; } };
// Why a target cannot be written, or null. Looks only; changes nothing.
function blocked(dir, name, root) {
  let at = dir; const steps = name.split('/');
  for (const [i, x] of steps.entries()) {
    at = path.join(at, x); const here = steps.slice(0, i + 1).join('/'), last = i === steps.length - 1; let s = stat(at, true); if (!s) break;
    if (s.isSymbolicLink()) { // a link inside the project is fine; one that leaves it would change files elsewhere
      let real; try { real = fs.realpathSync(at); } catch { return `${here} is a link to something that is not there. Remove the link first.`; }
      if (!within(root, real)) return `${here} is a link to a place outside this folder. Remove the link first, or use another dir.`; s = stat(at);
    }
    if (last ? !s.isFile() : !s.isDirectory()) return last ? `${here} is a folder, and a file has to go there. Move it first, or use another dir.` : `${here} is a file, and a folder has to go there. Move it first, or use another dir.`;
    try { fs.accessSync(at, last ? fs.constants.W_OK : fs.constants.R_OK | fs.constants.X_OK); } catch (e) { return `Cannot write ${here}: ${why(e)}.`; }
  }
  let up = path.dirname(path.join(dir, name)), s; while (!(s = stat(up)) && path.dirname(up) !== up) up = path.dirname(up);
  if (!stat(path.join(dir, name))) try { fs.accessSync(up, fs.constants.W_OK | fs.constants.X_OK); } catch (e) { return `Cannot write in ${up}: ${why(e)}.`; }
  return null;
}

export function refuse(dir, names) { const root = rootOf(dir); for (const n of names) { const no = blocked(dir, n, root); if (no) throw new Error(`${no} Nothing was written.`); } }

// Writes a whole set of files or none of them. Each item is [name, text, keep]; keep (or keep(old bytes)) asks for a
// copy of the old bytes in .goldbeater/backup. If one write fails, everything before it is put back.
export function commit(dir, items) {
  refuse(dir, items.map((x) => x[0])); const todo = [], backups = []; for (const [name, body, keep] of items) {
    const old = load(path.join(dir, name), name); if (old?.equals(Buffer.from(body))) continue;
    if (old && (typeof keep === 'function' ? keep(old) : keep)) { const b = `.goldbeater/backup/${sha(old)}-${path.basename(name)}`; refuse(dir, [b]); backups.push(b); if (!stat(path.join(dir, b))) todo.push([b, old, null]); }
    todo.push([name, body, old]);
  }
  const done = [], made = []; let now = dir;
  try {
    for (const [name, body, old] of todo) {
      const f = path.join(dir, name), up = path.dirname(f); now = f; const first = fs.mkdirSync(up, { recursive: true }); if (first) made.push([first, up]);
      done.push([f, old]); fs.writeFileSync(f, body);
    }
  } catch (e) {
    const left = []; for (const [f, old] of done.reverse()) try { if (old) fs.writeFileSync(f, old); else fs.rmSync(f, { force: true }); } catch { left.push(path.relative(dir, f)); }
    for (const [first, up] of made.reverse()) for (let d = up; ; d = path.dirname(d)) { try { fs.rmdirSync(d); } catch { break; } if (d === first) break; }
    throw new Error(`Cannot write ${path.relative(dir, now)}: ${why(e)}. ${left.length ? `These could not be put back: ${left.join(', ')}. The old copies are in .goldbeater/backup.` : 'Everything was put back as it was.'}`);
  }
  return backups;
}
