// Snowline buff rollback (2026-11-29). The 11-28 buff was measured card by card; Snowline's rotation (bounce and
// redeploy, healing) reuses the same bodies, so the stat gains compound in the full faction. For a retained share r of
// the buff, write a WW_SRC_PATCH (patch-snow-r<NN>.json) and tune variants that put the ORIGINAL Snowline enemy decks
// (before today's tuning) back into the harvested battles.
//   node magic/snow-rollback.cjs
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const BUFF = require('../../../desktop-dev/full-buff-20261128.json').cards, ORIG = require('../full-buff-original.json').cards;
const SNOW = ['vanguard', 'bulwark', 'medic', 'veteran', 'quartermaster', 'rearguard', 'relayrider', 'slopesurveyor', 'snowlinecourier'];
const stats = r => Object.fromEntries(SNOW.map(k => {
  const o = ORIG[k], b = { ...o, ...BUFF[k] };
  const mix = f => Math.round(o[f] + r * (b[f] - o[f]));
  return [k, { atk: mix('atk'), hp: mix('hp'), deploy: mix('deploy') }];
}));
const anchor = "for(const row of SCHEMA){if(row[0]==='turnSeconds')row[2]=30;";
for (const r of [0.75, 0.5, 0.25, 0]) {
  const s = stats(r);
  const code = `for(const [k,v] of Object.entries(${JSON.stringify(s)}))if(CARDS[k])Object.assign(CARDS[k],v);\n`;
  fs.writeFileSync(path.join(__dirname, `patch-snow-r${String(r * 100).padStart(3, '0')}.json`), JSON.stringify([[anchor, code + anchor]]));
  console.log('r', r, Object.entries(s).map(([k, v]) => `${k} ${v.atk}/${v.hp} ${v.deploy}s`).join(' | '));
}
// Original Snowline enemy decks.
const orig1 = require('./enemies.before-20261129.js').profiles.beat;
const ch2 = JSON.parse(fs.readFileSync(path.join(__dirname, 'ch2-enemies-recommended.before-20261129.json'), 'utf8'));
const variants = [];
for (const [name, , , counts] of orig1) {
  const type = ['灰垒指挥官', '雪线重装队'].includes(name) ? 'elite' : name === '封锁区统领' ? 'boss' : 'battle';
  variants.push({ label: `1|${type}|${name}`, chapter: 1, type, name, deck: counts, group: `1|${type}|${name}` });
}
variants.push({ label: '1|battle|开局:beat', chapter: 1, type: 'battle', name: '开局:beat', group: '1|battle|开局:beat',
  deck: { relayrider: 4, vanguard: 3, medic: 4, quartermaster: 3, rearguard: 2, bulwark: 2, relief: 2, snowdispatch: 3, lantern: 4, wayfarer: 3 } });
for (const id of ['c2-N02', 'c2-N06', 'c2-N09']) variants.push({ label: `2|${id}`, chapter: 2, encounter: id, deck: ch2.find(d => d.id === id).counts, group: `2|${id}` });
for (const v of variants) { const n = Object.values(v.deck).reduce((a, b) => a + b, 0); if (n !== 30) throw Error(v.label + ' ' + n); }
fs.writeFileSync(path.join(__dirname, 'snow-orig-variants.json'), JSON.stringify(variants));
console.log(variants.length, 'original Snowline decks');
