// A skill's text is paid for on every request once it is loaded, so size is a feature.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SKILLS = fs.readdirSync(path.join(ROOT, 'skills'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
const FILES = [...SKILLS.map((n) => [n, `skills/${n}/SKILL.md`]), ...fs.readdirSync(path.join(ROOT, 'agents')).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), `agents/${f}`])];
const KEYS = { skills: ['name', 'description', 'license', 'allowed-tools', 'disable-model-invocation', 'user-invocable', 'model', 'argument-hint'], agents: ['name', 'description', 'model', 'tools', 'color', 'skills'] };
const MAX = { goldbeater: 1700 }, OTHER = 600;

// Strict on purpose: plain one-line "key: value" pairs, which every client reads the same way.
function parse(text) {
  const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text); assert.ok(m, 'needs front matter between --- lines');
  const head = {};
  for (const l of m[1].split('\n')) { const p = /^([a-z][a-z-]*): (\S.*)$/.exec(l); assert.ok(p, `bad front matter line "${l}"`); assert.ok(!(p[1] in head), `${p[1]} twice`); assert.ok(!/^[&*!|>%@`\[{#]|: | #/.test(p[2]) || /^".*"$/.test(p[2]), `quote the value of ${p[1]}`); head[p[1]] = p[2]; }
  return { head, body: m[2].trim() };
}

test('front matter is valid and names match the files', () => {
  for (const [name, f] of FILES) {
    const { head, body } = parse(fs.readFileSync(path.join(ROOT, f), 'utf8'));
    assert.equal(head.name, name, f); assert.match(name, /^[a-z0-9]+(-[a-z0-9]+)*$/); assert.ok(name.length <= 64, f);
    assert.ok(head.description.length >= 40 && head.description.length <= 320, `${f} description is ${head.description.length} characters`);
    assert.match(head.description, /\bUse when\b/, `${f} must say when to use it`);
    for (const k of Object.keys(head)) assert.ok(KEYS[f.split('/')[0]].includes(k), `${f} has unknown key ${k}`);
    assert.ok(body, `${f} is empty`);
  }
});

test('skills stay small', () => {
  for (const [name, f] of FILES) { const n = parse(fs.readFileSync(path.join(ROOT, f), 'utf8')).body.length, max = MAX[name] || OTHER; assert.ok(n <= max, `${f} is ${n} characters, limit ${max}`); }
});

test('files a skill links to exist', () => {
  for (const [, f] of FILES) for (const m of fs.readFileSync(path.join(ROOT, f), 'utf8').matchAll(/\]\((?!https?:)([^)#]+)/g)) assert.ok(fs.existsSync(path.join(ROOT, path.dirname(f), m[1])), `${f} links to ${m[1]}`);
});

test('the goldbeater skill keeps its safety rules', () => {
  const t = fs.readFileSync(path.join(ROOT, 'skills/goldbeater/SKILL.md'), 'utf8');
  for (const r of [/only facts the user gave/, /ask the user before sending `overwrite`/, /never read the made files back/, /Never write HTML or CSS/, /confirm/]) assert.match(t, r);
});
