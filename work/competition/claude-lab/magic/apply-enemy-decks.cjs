// Write the 2026-11-29 enemy deck tuning into work/adventure/enemies.js (chapter one, openings) and
// work/ch2-enemies-recommended.json (chapter two). Sources: magic/deck-picks.json (CAP=10 scan) and magic/ember-picks.json,
// with the Ember choices listed in EMBER below. Prints old → new counts per deck.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const ROOT = path.resolve(__dirname, '../../../..');
const deckPicks = require('./deck-picks.json'), emberPicks = require('./ember-picks.json');
const emberVariant = (() => { // re-create the ember-scan variant for a chosen (h, k)
  const src = fs.readFileSync(path.join(__dirname, 'ember-scan.cjs'), 'utf8');
  return null || src; })();
// Ember decisions (h = copies of 失控余火, k = generic adjustment), see the work log.
const EMBER = { '1|battle|失控仪轨': [0, -2], '1|battle|灰烬搜寻者': [0, -2], '2|c2-optional-ember-buyers': [0, 0], '1|elite|焚身守仪者': [0, 0], '1|boss|余烬主祭': [1, 0] };
const scan = JSON.parse(fs.readFileSync(path.join(__dirname, 'ember-scan-out.json'), 'utf8'));
const final = {};
for (const [key, p] of Object.entries(deckPicks)) final[key] = { ...p, source: `通用规则 k${p.k}` };
for (const [key, [h, k]] of Object.entries(EMBER)) {
  const v = JSON.parse(fs.readFileSync(path.join(__dirname, 'ember-variants.json'), 'utf8')).find(x => x.group === key && x.h === h && x.k === k);
  const r = scan.find(x => x.group === key && x.h === h && x.k === k);
  if (!v || !r) throw Error('missing ember variant ' + key);
  final[key] = { ...deckPicks[key], deck: v.deck, k, pick: { win: r.win, cost: r.cost }, source: `失控余火 ${h} 张，k${k}` };
}
// 残炉执仪官 stays as it is (k0 in both scans); 废仪名册的余响 keeps the generic pick (k-1).
const size = d => Object.values(d).reduce((a, b) => a + b, 0);
// A deck counts as changed when its counts differ from the harvested base (k alone misses Ember h-only changes).
const same = (a, b) => JSON.stringify(Object.entries(a).filter(([, n]) => n).sort()) === JSON.stringify(Object.entries(b).filter(([, n]) => n).sort());
for (const p of Object.values(final)) p.changed = !same(p.deck, p.base);
const fmt = d => '{' + Object.entries(d).filter(([, n]) => n > 0).map(([k, n]) => `${k}:${n}`).join(',') + '}';
// ---- chapter one: enemies.js ----
const file1 = path.join(ROOT, 'work/adventure/enemies.js');
let src = fs.readFileSync(file1, 'utf8');
const log = [];
for (const [key, p] of Object.entries(final)) {
  if (p.chapter !== 1 || !p.changed) continue;
  if (size(p.deck) !== 30) throw Error('size ' + key + ' ' + size(p.deck));
  if (p.name.startsWith('开局:')) {
    const fac = p.name.slice(3);
    const re = new RegExp(`(\\n ${fac}:\\['[^']+','[^']+',)\\{[^}]*\\}(\\])`);
    if (!re.test(src)) throw Error('opening not found ' + fac);
    src = src.replace(re, (_, a, b) => a + fmt(p.deck) + b);
  } else {
    const re = new RegExp(`(\\['${p.name}','[^']+','[^']+',)\\{[^}]*\\}(\\])`);
    if (!re.test(src)) throw Error('profile not found ' + p.name);
    src = src.replace(re, (_, a, b) => a + fmt(p.deck) + b);
  }
  log.push(`${key}  ${p.source}  胜${Math.round(100 * p.pick.win)}% 损${p.pick.cost.toFixed(1)}  → ${fmt(p.deck)}`);
}
src = src.replace('// Every list is an explicit 30-card construction; adding a card to the catalogue never changes it.',
  '// Every list is an explicit 30-card construction; adding a card to the catalogue never changes it.\n// 2026-11-29: decks tuned to expected-HP-loss targets against a grown player deck (work/competition/claude-lab/magic/,\n// deck-scan.cjs + ember-scan.cjs + apply-enemy-decks.cjs; targets and results in the 2026-11-29 work log).');
fs.writeFileSync(file1, src);
// ---- chapter two: ch2-enemies-recommended.json ----
const file2 = path.join(ROOT, 'work/ch2-enemies-recommended.json');
const ch2 = JSON.parse(fs.readFileSync(file2, 'utf8').replace(/^﻿/, ''));
for (const [key, p] of Object.entries(final)) {
  if (p.chapter !== 2 || !p.changed) continue;
  const id = p.encounter === 'c2-N04' ? 'ch2-shadow-probe' : p.encounter;
  const d = ch2.find(x => x.id === id);
  if (!d) throw Error('ch2 deck not found ' + id);
  if (size(p.deck) !== 30) throw Error('size ' + key);
  d.counts = Object.fromEntries(Object.entries(p.deck).filter(([, n]) => n > 0));
  d.note = (d.note ? d.note + ' ' : '') + `2026-11-29 按期望损血目标调整（${p.source}）。`;
  log.push(`${key}  ${p.source}  胜${Math.round(100 * p.pick.win)}% 损${p.pick.cost.toFixed(1)}  → ${fmt(p.deck)}`);
}
fs.writeFileSync(file2, JSON.stringify(ch2, null, 2) + '\n');
fs.writeFileSync(path.join(__dirname, 'enemy-final.json'), JSON.stringify(final, null, 1));
console.log(log.join('\n'));
