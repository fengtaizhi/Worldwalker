// How do harvested battles end? Enemy hero to 0, player to 0, an empty deck, or the time limit (HP comparison).
//   WW_HTML=<build> node magic/endprobe.cjs <harvest.json>
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../judgecore.cjs');
const { Game, C, Relics } = J;
const rows = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8')).rows;
const FAC = r => r.chapter === 2 ? r.faction : (r.name.startsWith('开局:') ? r.name.slice(3) : ({ 灰烬搜寻者: 1, 余火集会: 1, 失控仪轨: 1, 焚身守仪者: 1, 残炉执仪官: 1, 余烬主祭: 1 }[r.name] ? 'time' : { 雪线巡逻队: 1, 驻防哨卡: 1, 流动补给队: 1, 灰垒指挥官: 1, 雪线重装队: 1, 封锁区统领: 1 }[r.name] ? 'beat' : 'spellcontrol'));
const stat = {};
for (const r of rows.filter((_, i) => i % 3 === 0)) {
  const s = { ...r.spec, hp: r.spec.maxHp, seed: ((r.spec.seed || 1) * 2654435761 + 97) >>> 0 };
  const g = C.enemies.setup(Game, s, true);
  if (Relics?.attach) Relics.attach(g, s.relics || []);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  let t = 0; for (; t < 6400 && !g.ended; t++) g.tick(.05);
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  const won = hp > 0 && (e === 0 || hp > e);
  const reason = e === 0 ? '敌方角色被打空' : hp === 0 ? '玩家被打空' : !g.ended ? '模拟上限未结束' :
    g.p[1].deck.length === 0 && g.p[1].hand.length === 0 ? '敌方牌库与手牌耗尽' : g.p[1].deck.length === 0 ? '敌方牌库耗尽' : g.p[0].deck.length === 0 ? '玩家牌库耗尽' : '时间到比血量';
  const k = `${r.chapter}章 ${FAC(r)}`;
  const m = (stat[k] ??= { n: 0, reasons: {}, secs: 0, enemyDeckEnd: 0, enemyHpEnd: 0, enemyHpStart: 0 });
  m.n++; m.reasons[reason + (won ? '·胜' : '·负')] = (m.reasons[reason + (won ? '·胜' : '·负')] || 0) + 1;
  m.secs += g.now; m.enemyDeckEnd += g.p[1].deck.length; m.enemyHpEnd += e; m.enemyHpStart += s.enemyHp;
}
for (const [k, m] of Object.entries(stat).sort()) {
  console.log(`${k.padEnd(14)} n${String(m.n).padStart(3)} 平均时长${(m.secs / m.n).toFixed(0)}s 敌方血量 ${(m.enemyHpStart / m.n).toFixed(0)}→${(m.enemyHpEnd / m.n).toFixed(0)} 结束时敌方牌库${(m.enemyDeckEnd / m.n).toFixed(1)}张`);
  console.log('     ' + Object.entries(m.reasons).sort((a, b) => b[1] - a[1]).map(([r, n]) => `${r} ${Math.round(100 * n / m.n)}%`).join(' | '));
}
console.log('rule check: matchSeconds', Game.prototype.constructor && new Game({ bot: false }).c.matchSeconds, 'turnSeconds', new Game({ bot: false }).c.turnSeconds);
