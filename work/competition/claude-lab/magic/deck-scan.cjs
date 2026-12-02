// Deck-strength scan per enemy group (2026-11-29). HP proved a weak knob (board control decides fights), so each enemy
// gets variants k = -8..+8: k<0 removes |k| "threat" cards (faction rule) for neutral filler; k>0 replaces the weakest
// cards with the faction's strongest unit. Then pick the k whose expected HP loss is closest to the target.
//   node magic/deck-scan.cjs make <harvest.json> <variants.json>
//   node magic/deck-scan.cjs pick <harvest.json> <tune-out.json>      -> magic/deck-picks.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const [mode, harvestFile, file] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(path.resolve(harvestFile), 'utf8')).rows;
const value = Object.fromEntries(require('./cardvalues-bbdad93c.json').rows.map(r => [r.key, r.delta]));
const FAC1 = { 灰烬搜寻者: 'time', 余火集会: 'time', 失控仪轨: 'time', 焚身守仪者: 'time', 残炉执仪官: 'time', 余烬主祭: 'time',
  雪线巡逻队: 'beat', 驻防哨卡: 'beat', 流动补给队: 'beat', 灰垒指挥官: 'beat', 雪线重装队: 'beat', 封锁区统领: 'beat' };
// Threats are removed first (in this order, one copy at a time, cycling); boosts are the units added when strengthening.
const RULES = {
  beat: { threats: ['vanguard', 'quartermaster', 'bulwark', 'medic', 'breaker', 'veteran', 'rearguard', 'relayrider'], boost: ['quartermaster', 'bulwark', 'vanguard'] },
  time: { threats: ['guard', 'hell', 'soulkiln', 'furnace', 'demon', 'imp', 'cinderkeeper', 'ashharvester', 'sacrifice'], boost: ['ashharvester', 'imp', 'cinderkeeper'] },
  spellcontrol: { threats: ['siegewalker', 'arbiter', 'fracture', 'recorder', 'rewinder', 'patrol'], boost: ['arbiter', 'recorder', 'patrol'] },
  tide: { threats: ['tidecolossus', 'fulltidecall', 'sunkentider', 'ebbwarden'], boost: ['tidecolossus', 'sunkentider', 'fulltidecall'] },
  orbit: { threats: ['longcyclecolossus', 'armillary', 'ephemeriskeeper', 'perihelionsentry'], boost: ['longcyclecolossus', 'armillary', 'ephemeriskeeper'] },
  warband: { threats: ['brokencragguard', 'bloodtax', 'bloodkindlevanguard'], boost: ['brokencragguard', 'bloodtax'] },
};
const FILLER = ['lantern', 'wayfarer'];
const groups = {};
for (const r of rows) {
  const key = r.chapter === 2 ? `2|${r.encounter}` : `1|${r.type}|${r.name}`;
  const fac = r.chapter === 2 ? r.faction : (r.name.startsWith('开局:') ? r.name.slice(3) : FAC1[r.name] || 'spellcontrol');
  const g = (groups[key] ??= { chapter: r.chapter, type: r.type, name: r.name, encounter: r.chapter === 2 ? r.encounter : undefined, faction: fac, decks: {} });
  const d = {}; for (const k of r.spec.enemyDeck) d[k] = (d[k] || 0) + 1;
  const sig = JSON.stringify(Object.entries(d).sort());
  g.decks[sig] = (g.decks[sig] || 0) + 1;
}
for (const g of Object.values(groups)) g.base = Object.fromEntries(JSON.parse(Object.entries(g.decks).sort((a, b) => b[1] - a[1])[0][0]));
function variant(g, k) {
  const d = { ...g.base }, rule = RULES[g.faction] || RULES.spellcontrol;
  const dec = key => { d[key]--; if (!d[key]) delete d[key]; };
  for (let i = 0; i < Math.abs(k); i++) {
    if (k < 0) {
      const t = rule.threats.map(x => [x, d[x] || 0]).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1] || rule.threats.indexOf(a[0]) - rule.threats.indexOf(b[0]))[0];
      if (!t) break;
      dec(t[0]); const f = FILLER[i % 2]; d[f] = (d[f] || 0) + 1;
    } else {
      const weak = Object.keys(d).filter(x => !rule.boost.includes(x)).sort((a, b) => (FILLER.includes(b) - FILLER.includes(a)) || (value[a] ?? 0) - (value[b] ?? 0))[0];
      if (!weak) break;
      dec(weak); const b = rule.boost[i % rule.boost.length]; d[b] = (d[b] || 0) + 1;
    }
  }
  return d;
}
const target = g => (g.name.startsWith('开局:') ? null : ({ battle: 8, elite: 12, boss: 16 })[g.type] + (g.faction === 'time' ? 2 : 0));
const KS = [-14, -12, -10, -8, -7, -6, -5, -4, -3, -2, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 12, 14];
if (mode === 'make') {
  const variants = [];
  for (const [key, g] of Object.entries(groups)) for (const k of (g.name.startsWith('开局:') ? [-16, -14, -12, -10, -8, -7, -6, -5, -4, -2, 0] : KS))
    variants.push({ label: `${key}|k${k}`, chapter: g.chapter, type: g.type, name: g.name, encounter: g.encounter, deck: variant(g, k), k, group: key });
  fs.writeFileSync(path.resolve(file), JSON.stringify(variants));
  console.log(Object.keys(groups).length, 'groups', variants.length, 'variants');
} else {
  const res = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const by = {}; for (const r of res) (by[r.group] ??= []).push(r);
  const picks = {};
  for (const [key, g] of Object.entries(groups).sort()) {
    const cap = g.name.startsWith('开局:') ? 12 : Number(process.env.CAP || 99);
    const list = (by[key] || []).filter(x => Math.abs(x.k) <= cap).sort((a, b) => a.k - b.k);
    const now = list.find(x => x.k === 0);
    const t = target(g);
    const best = t == null ? (list.filter(x => x.win >= 0.8).sort((a, b) => b.k - a.k)[0] || list[0])
      : [...list].sort((a, b) => Math.abs(a.cost - t) - Math.abs(b.cost - t) || Math.abs(a.k) - Math.abs(b.k))[0];
    picks[key] = { group: key, chapter: g.chapter, type: g.type, name: g.name, encounter: g.encounter, faction: g.faction, target: t, k: best.k, base: g.base, deck: variant(g, best.k), now: { win: now.win, cost: now.cost }, pick: { win: best.win, cost: best.cost } };
    console.log(`${key.padEnd(40)} ${g.faction.padEnd(12)} 目标${t == null ? '胜≥80%' : '损' + t} | 现 胜${String(Math.round(100 * now.win)).padStart(3)}% 损${now.cost.toFixed(1).padStart(5)} → k${String(best.k).padStart(3)} 胜${String(Math.round(100 * best.win)).padStart(3)}% 损${best.cost.toFixed(1).padStart(5)}  [${list.map(x => x.k + ':' + x.cost.toFixed(0)).join(' ')}]`);
  }
  fs.writeFileSync(path.resolve(path.dirname(file), 'deck-picks.json'), JSON.stringify(picks, null, 1));
}
