// List 魔网 and 中立 cards with single-card value (current build), AI cast rate and the weave/neutral packs using them.
// Neutral = CARDS faction 'neutral', plus faction '' cards that no other faction's fixed packs use.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const d = require('./dossier.json');
const cv = require('./cardvalues-bbdad93c.json');
const cast = Object.fromEntries(require('../castprobe.json').map(r => [r.key, +(r.casts / Math.max(1, r.drawn)).toFixed(2)]));
const pc = Object.fromEntries(require('./packcast.json').map(r => [r.key, +(r.casts / Math.max(1, r.drawn)).toFixed(2)]));
const val = Object.fromEntries(cv.rows.map(r => [r.key, r.delta]));
const all = [...d.spells, ...d.units];
const starter = new Set(d.starter.map(s => s.key));
const other = new Set(['ember', 'orbit', 'shadow-arms', 'snowline', 'tide'].flatMap(f => require(`../../../fixed-packs-${f}.json`).flatMap(p => p.cards)));
const wn = require('../../../fixed-packs-weave-neutral.json');
const usedIn = k => wn.filter(p => p.cards.includes(k)).map(p => p.name);
const rows = all.filter(c => c.faction === 'weave' || c.faction === 'neutral' || (c.faction === '' && !other.has(c.key))).map(c => ({
  key: c.key, name: c.name, group: c.faction === 'weave' ? '魔网' : '中立', kind: c.kind === 'unit' ? `${c.atk}/${c.hp}` : '魔',
  deploy: c.deploy, value: val[c.key] ?? null, cast: pc[c.key] ?? cast[c.key] ?? null, starter: starter.has(c.key), packs: usedIn(c.key), text: c.text
})).sort((a, b) => (a.group > b.group ? 1 : -1) || (b.value ?? -1) - (a.value ?? -1));
fs.writeFileSync(path.join(__dirname, 'neutral-list.json'), JSON.stringify(rows, null, 1));
for (const r of rows) console.log(r.group, (r.value == null ? '  -  ' : (r.value * 100).toFixed(1).padStart(5)), r.kind.padEnd(4), String(r.deploy).padStart(2) + 's', r.name + (r.starter ? '【初始】' : ''), r.cast != null && r.kind === '魔' ? 'cast ' + r.cast : '', '| 包', r.packs.length);
console.log('starter', cv.starter);
