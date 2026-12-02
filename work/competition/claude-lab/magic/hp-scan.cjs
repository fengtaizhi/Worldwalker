// Build HP-scan variants for every enemy group in a harvest, and pick the HP closest to the target after tune.cjs.
//   node magic/hp-scan.cjs make <harvest.json> <variants.json>
//   node magic/hp-scan.cjs pick <harvest.json> <tune-out.json>
// Targets (expected HP loss, lost game = full HP): battle 8, elite 12, boss 16; Ember +2 (upper edge of the band);
// openings (chapter-one depth-0 battle vs the starter deck): win rate >= 80%.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const [mode, harvestFile, file] = process.argv.slice(2);
const rows = JSON.parse(fs.readFileSync(path.resolve(harvestFile), 'utf8')).rows;
const FAC1 = { 灰烬搜寻者: 'time', 余火集会: 'time', 失控仪轨: 'time', 焚身守仪者: 'time', 残炉执仪官: 'time', 余烬主祭: 'time',
  雪线巡逻队: 'beat', 驻防哨卡: 'beat', 流动补给队: 'beat', 灰垒指挥官: 'beat', 雪线重装队: 'beat', 封锁区统领: 'beat' };
const groups = {};
for (const r of rows) {
  const ch2 = r.chapter === 2, key = ch2 ? `2|${r.encounter}` : `1|${r.type}|${r.name}`;
  const g = (groups[key] ??= { chapter: r.chapter, type: r.type, name: r.name, encounter: ch2 ? r.encounter : undefined, hp: r.spec.enemyHp, faction: ch2 ? r.faction : (r.name.startsWith('开局:') ? r.name.slice(3) : FAC1[r.name] || 'spellcontrol'), n: 0, names: new Set() });
  g.n++; g.names.add(r.name);
}
const target = g => (g.name.startsWith('开局:') ? null : ({ battle: 8, elite: 12, boss: 16 })[g.type] + (g.faction === 'time' ? 2 : 0));
const MULT = [0.5, 0.6, 0.7, 0.8, 0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];
if (mode === 'make') {
  const variants = [];
  for (const [key, g] of Object.entries(groups)) for (const m of MULT) {
    const hp = Math.max(6, Math.round(g.hp * m));
    variants.push({ label: `${key}|hp${hp}`, chapter: g.chapter, type: g.type, name: g.name, encounter: g.encounter, hp, group: key });
  }
  fs.writeFileSync(path.resolve(file), JSON.stringify(variants));
  console.log(Object.keys(groups).length, 'groups', variants.length, 'variants');
} else {
  const res = JSON.parse(fs.readFileSync(path.resolve(file), 'utf8'));
  const by = {}; for (const r of res) (by[r.group] ??= []).push(r);
  const picks = {};
  for (const [key, g] of Object.entries(groups)) {
    const list = (by[key] || []).sort((a, b) => a.hp - b.hp);
    const now = list.find(x => x.hp === g.hp) || list[Math.floor(list.length / 2)];
    const t = target(g);
    const best = t == null ? (list.filter(x => x.win >= 0.8).sort((a, b) => b.hp - a.hp)[0] || list[0])
      : [...list].sort((a, b) => Math.abs(a.cost - t) - Math.abs(b.cost - t))[0];
    picks[key] = { ...g, names: [...g.names], target: t, nowWin: now.win, nowCost: now.cost, hp: g.hp, pickHp: best.hp, pickWin: best.win, pickCost: best.cost };
    console.log(`${key.padEnd(42)} n${String(g.n).padStart(3)} 目标${t == null ? '胜≥80%' : '损' + t} | 现 hp${String(g.hp).padStart(3)} 胜${String(Math.round(100 * now.win)).padStart(3)}% 损${now.cost.toFixed(1).padStart(5)} → hp${String(best.hp).padStart(3)} 胜${String(Math.round(100 * best.win)).padStart(3)}% 损${best.cost.toFixed(1).padStart(5)}  [${list.map(x => x.hp + ':' + x.cost.toFixed(0)).join(' ')}]`);
  }
  fs.writeFileSync(path.resolve(path.dirname(file), 'hp-picks.json'), JSON.stringify(picks, null, 1));
}
