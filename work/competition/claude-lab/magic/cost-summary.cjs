// Expected HP loss (lost game = full HP) per chapter / enemy faction / node type, plus win rate.
//   node magic/cost-summary.cjs <label=run.json> ... [--enemies]   (--enemies: per enemy deck as well)
'use strict';
const path = require('node:path');
const args = process.argv.slice(2), perEnemy = args.includes('--enemies');
const runs = args.filter(a => a.includes('=')).map(a => { const [label, f] = a.split('='); return [label, require(path.resolve(f)).rows]; });
const FAC1 = { 灰烬搜寻者: '烬契', 余火集会: '烬契', 失控仪轨: '烬契', 焚身守仪者: '烬契', 残炉执仪官: '烬契', 余烬主祭: '烬契',
  雪线巡逻队: '雪线', 驻防哨卡: '雪线', 流动补给队: '雪线', 灰垒指挥官: '雪线', 雪线重装队: '雪线', 封锁区统领: '雪线' };
const facName = { time: '烬契', beat: '雪线', spellcontrol: '树影' };
const faction = r => r.name.startsWith('开局:') ? facName[r.name.slice(3)] : r.chapter === 1 ? (FAC1[r.name] || '树影') : (facName[r.faction] || r.faction);
const TYPE = { battle: '普通', elite: '精英', boss: '首领' };
function table(keyOf, title) {
  const keys = new Set(), aggs = runs.map(([, rows]) => {
    const m = {};
    for (const r of rows) { const k = keyOf(r); if (!k) continue; keys.add(k); const g = (m[k] ??= { w: 0, n: 0, c: 0 }); g.w += r.wins; g.n += r.games; g.c += r.cost; }
    return m;
  });
  console.log('\n' + title.padEnd(30) + runs.map(([l]) => l.padStart(20)).join(''));
  for (const k of [...keys].sort()) console.log(k.padEnd(30) + aggs.map(a => a[k] ? `${String(Math.round(100 * a[k].w / a[k].n)).padStart(4)}% 损${(a[k].c / a[k].n).toFixed(1).padStart(5)}` .padStart(20) : '-'.padStart(20)).join(''));
}
table(r => r.name.startsWith('开局:') ? `${r.chapter}章 开局 ${faction(r)}` : `${r.chapter}章 ${TYPE[r.type] || r.type} ${faction(r)}`, '胜率 / 期望损血（输=满血）');
if (perEnemy) table(r => `${r.chapter}章 ${TYPE[r.type] || r.type} ${r.name}`, '按敌人');
