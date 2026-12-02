// Ember enemies (2026-11-29): 失控余火 (hell) is the source of almost all of their HP damage. Scan its copy count
// h (extra copies become 归灰收割者 to stay Ember) and a small ±k of the generic rule (hell excluded from threats).
//   node magic/ember-scan.cjs make <harvest.json> <variants.json>  |  pick <harvest.json> <tune-out.json>
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const [mode, harvestFile, file] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(path.resolve(harvestFile), 'utf8')).rows;
const value = Object.fromEntries(require('./cardvalues-bbdad93c.json').rows.map(r => [r.key, r.delta]));
const EMBER1 = ['灰烬搜寻者', '余火集会', '失控仪轨', '焚身守仪者', '残炉执仪官', '余烬主祭', '开局:time'];
const groups = {};
for (const r of rows) {
  const ember = r.chapter === 2 ? r.faction === 'time' : EMBER1.includes(r.name);
  if (!ember) continue;
  const key = r.chapter === 2 ? `2|${r.encounter}` : `1|${r.type}|${r.name}`;
  const g = (groups[key] ??= { chapter: r.chapter, type: r.type, name: r.name, encounter: r.chapter === 2 ? r.encounter : undefined, decks: {} });
  const d = {}; for (const k of r.spec.enemyDeck) d[k] = (d[k] || 0) + 1;
  const sig = JSON.stringify(Object.entries(d).sort()); g.decks[sig] = (g.decks[sig] || 0) + 1;
}
for (const g of Object.values(groups)) g.base = Object.fromEntries(JSON.parse(Object.entries(g.decks).sort((a, b) => b[1] - a[1])[0][0]));
const THREATS = ['guard', 'soulkiln', 'furnace', 'demon', 'imp', 'cinderkeeper', 'sacrifice'], BOOST = ['ashharvester', 'imp', 'cinderkeeper'], FILLER = ['lantern', 'wayfarer'];
function variant(g, h, k) {
  const d = { ...g.base };
  const cur = d.hell || 0;
  if (h < cur) { d.ashharvester = (d.ashharvester || 0) + (cur - h); }
  if (h > cur) { const w = Object.keys(d).filter(x => x !== 'hell').sort((a, b) => (value[a] ?? 0) - (value[b] ?? 0)); for (let i = 0; i < h - cur; i++) { const x = w[i % w.length]; d[x]--; if (!d[x]) delete d[x]; } }
  if (h) d.hell = h; else delete d.hell;
  const dec = x => { d[x]--; if (!d[x]) delete d[x]; };
  for (let i = 0; i < Math.abs(k); i++) {
    if (k < 0) { const t = THREATS.map(x => [x, d[x] || 0]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])[0]; if (!t) break; dec(t[0]); const f = FILLER[i % 2]; d[f] = (d[f] || 0) + 1; }
    else { const weak = Object.keys(d).filter(x => !BOOST.includes(x) && x !== 'hell').sort((a, b) => (FILLER.includes(b) - FILLER.includes(a)) || (value[a] ?? 0) - (value[b] ?? 0))[0]; if (!weak) break; dec(weak); const b = BOOST[i % 3]; d[b] = (d[b] || 0) + 1; }
  }
  return d;
}
const target = g => g.name.startsWith('开局:') ? null : ({ battle: 10, elite: 14, boss: 18 })[g.type];
if (mode === 'make') {
  const variants = [];
  for (const [key, g] of Object.entries(groups)) {
    const hs = [...new Set([0, 1, 2, g.base.hell || 0])];
    for (const h of hs) for (const k of [-6, -4, -2, 0, 2, 4]) variants.push({ label: `${key}|h${h}k${k}`, chapter: g.chapter, type: g.type, name: g.name, encounter: g.encounter, deck: variant(g, h, k), h, k, group: key });
  }
  fs.writeFileSync(path.resolve(file), JSON.stringify(variants));
  console.log(Object.keys(groups).length, 'ember groups', variants.length, 'variants');
} else {
  const res = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const by = {}; for (const r of res) (by[r.group] ??= []).push(r);
  const picks = {};
  for (const [key, g] of Object.entries(groups)) {
    const list = by[key] || [], t = target(g);
    // Keep at least one 失控余火 where the deck had it (flavor); prefer the smallest change among near-equal fits.
    const ok = list.filter(x => !(g.base.hell && x.h === 0));
    const best = t == null ? ok.filter(x => x.win >= 0.8).sort((a, b) => b.h - a.h || b.k - a.k)[0] || ok.sort((a, b) => b.win - a.win)[0]
      : ok.sort((a, b) => (Math.abs(a.cost - t) - Math.abs(b.cost - t)) || (Math.abs(a.k) - Math.abs(b.k)))[0];
    picks[key] = { group: key, chapter: g.chapter, type: g.type, name: g.name, encounter: g.encounter, target: t, h: best.h, k: best.k, deck: variant(g, best.h, best.k), pick: { win: best.win, cost: best.cost } };
    console.log(`${key.padEnd(36)} 失控余火${g.base.hell || 0}张 目标${t == null ? '胜≥80%' : '损' + t} → h${best.h} k${best.k} 胜${Math.round(100 * best.win)}% 损${best.cost.toFixed(1)}   [${list.sort((a, b) => a.h - b.h || a.k - b.k).map(x => `h${x.h}k${x.k}:${x.cost.toFixed(0)}`).join(' ')}]`);
  }
  fs.writeFileSync(path.resolve(path.dirname(file), 'ember-picks.json'), JSON.stringify(picks, null, 1));
}
