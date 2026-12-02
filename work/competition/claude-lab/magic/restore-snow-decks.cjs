// After the Snowline buff rollback, put the ORIGINAL Snowline enemy decks back (chapter-one beat profiles in enemies.js,
// c2-N02 / c2-N06 / c2-N09 in ch2-enemies-recommended.json). Openings are handled separately (scout rule).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../../../..');
const fmt = d => '{' + Object.entries(d).map(([k, n]) => `${k}:${n}`).join(',') + '}';
const orig = require('./enemies.before-20261129.js').profiles.beat;
const file1 = path.join(ROOT, 'work/adventure/enemies.js');
let src = fs.readFileSync(file1, 'utf8');
for (const [name, , , counts] of orig) {
  const re = new RegExp(`(\\['${name}','[^']+','[^']+',)\\{[^}]*\\}(\\])`);
  if (!re.test(src)) throw Error('profile not found ' + name);
  src = src.replace(re, (_, a, b) => a + fmt(counts) + b);
  console.log('ch1', name, fmt(counts));
}
src = src.replace(/ \/\/ 2026-11-29: after the 11-28 monster buff these decks were walls[^\n]*\n \/\/ Interim tuning:[^\n]*\n \/\/ This dilutes[^\n]*\n/,
  ' // 2026-11-29: original decks kept. The 11-28 buff made them walls (rotation reuses bodies, so per-card buffs compounded);\n // the Snowline unit buff was rolled back to 25% instead (work/desktop-dev/full-buff-20261128.json).\n');
fs.writeFileSync(file1, src);
const file2 = path.join(ROOT, 'work/ch2-enemies-recommended.json');
const now = JSON.parse(fs.readFileSync(file2, 'utf8').replace(/^﻿/, ''));
const before = JSON.parse(fs.readFileSync(path.join(__dirname, 'ch2-enemies-recommended.before-20261129.json'), 'utf8').replace(/^﻿/, ''));
for (const id of ['c2-N02', 'c2-N06', 'c2-N09']) {
  const d = now.find(x => x.id === id), o = before.find(x => x.id === id);
  d.counts = o.counts; d.note = o.note;
  console.log('ch2', id, fmt(d.counts));
}
fs.writeFileSync(file2, JSON.stringify(now, null, 2) + '\n');
