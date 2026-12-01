// Builds the DeepSeek brief for the chapter-two "counter-building" proposal (2026-12-01).
//   WW_HTML=<build> node ds-counterbuild-brief.cjs <run-save.json> > brief.md
'use strict';
const fs = require('node:fs');
const J = require('./judgecore.cjs');
const { C, W, CARDS } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const F = { '(none)': '烬契', garrison: '雪线', chronicle: '树影', spellchronicle: '树影·魔法', neutral: '中立', weave: '魔网', arms: '武装', warband: '赤脉战团', orbit: '星轨', tide: '潮位' };
const fac = d => F[d.faction || '(none)'] || d.faction;
const line = k => { const d = CARDS[k]; if (!d) return `- ${k}: (unknown)`; return `- ${k}｜${d.short || d.name}｜${fac(d)}｜${d.kind === 'unit' ? '怪物 ' + d.atk + '/' + d.hp : '魔法'}｜部署${d.deploy}s${d.unique ? '｜唯一' : ''}｜${(d.text || '').replace(/\s+/g, ' ')}`; };
const counts = a => { const m = {}; for (const k of a) m[k] = (m[k] || 0) + 1; return m; };
const fmt = m => Object.entries(m).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${CARDS[k]?.short || k}(${k})×${n}`).join('、');

// Chapter-two encounters: every battle/elite/boss node of a chapter-two map, unique by encounter.
const encounters = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const run = C.create(seed); run.phase = 'won';
  if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (encounters.has(id)) continue;
    const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle';
    try { const s = C.battleSpec(rc); encounters.set(id, { id, name: n.name, type: n.type, faction: F[n.faction] || n.faction, hp: s.enemyHp, deck: s.enemyDeck || [], story: n.story }); } catch {}
  }
}
const deckKeys = new Set(save.deck), pool = new Set();
for (const e of encounters.values()) for (const k of e.deck) pool.add(k);
let out = `# 资料：第二章「针对性构筑」设计\n\n## 所有者的目标体验\n遇到敌人 → 查看对面构筑 → 回头翻收藏想办法 → 针对性调整卡组。\n\n## 现状数据（所有者实玩，玩家版，开局 50 血）\n- 所有者用 60 张满编卡组打通两章。第二章 10 场战斗合计只掉 2 血，平均约 83 秒、3 回合结束；第二章领了 10 次奖励，星轨/潮位牌全进收藏，没有一张编入卡组。\n- 所有者的打法：雪线循环检索（踏雪斥候入场检索换防号角，号角回手斥候并调度雪线怪物，斥候回手再检索，盾卫回手检索魔法）+ 烬契墓地（发至空席的请柬精准送墓两张，献焰剑士入墓检索任意魔法、续脉医者入墓检索怪物）+ 初生结点×6 铺场。烬契效果伤害爆发高（单回合 20~40 点）。\n- 现有工具：地图上可「查看敌方构筑」；织点免费编组；地图上花 2 碎片远程编组（跳过织点得 1 碎片）；首领战前「首领战备」可编组。卡组 30~60 张，卡组满时奖励溢出进收藏。\n\n## 所有者的最终卡组（60 张）\n${fmt(counts(save.deck))}\n\n## 所有者收藏里没用的牌（${save.collection.length} 张）\n${fmt(counts(save.collection))}\n\n## 第二章遭遇（${encounters.size} 个，敌方 30 张构筑）\n`;
for (const e of encounters.values()) out += `\n### ${e.id}｜${e.name}｜${e.type}｜${e.faction}｜敌方血量 ${e.hp}\n${(e.story || '').slice(0, 80)}\n构筑：${fmt(counts(e.deck))}\n`;
out += `\n## 卡牌表（相关的全部牌：所有者卡组、收藏、第二章敌人构筑）\n格式：代号｜名称｜阵营｜类型 身材｜部署｜牌面\n`;
const all = [...new Set([...save.deck, ...save.collection, ...pool])].filter(k => CARDS[k]).sort((a, b) => fac(CARDS[a]).localeCompare(fac(CARDS[b])));
for (const k of all) out += line(k) + '\n';
out += `\n## 全卡池里其余的牌（只列代号、名称、阵营、类型）\n` + Object.keys(CARDS).filter(k => !all.includes(k)).map(k => `${k}｜${CARDS[k].short || CARDS[k].name}｜${fac(CARDS[k])}｜${CARDS[k].kind === 'unit' ? '怪物' : '魔法'}`).join('；') + '\n';
process.stdout.write(out);
