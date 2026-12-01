// Playtest summary: aggregates exported battle records and run saves from human play.
//   node work/playtest-summary/summarize.cjs <folder> [--html <dev build>]
// Reads every *.json in the folder:
//   - battle record bundles ("worldwalker-battle-records/1", exported from 战斗记录)
//   - run saves (exported journey JSON with settings/deck/collection/visited)
// Writes <folder>/summary.md and <folder>/summary.json.
//
// What the battle records contain: card arrivals, effect activations, searches, trigger ordering, tactical-pause
// batches, enemy AI reasons, and a full board/hand/deck snapshot at the start of each turn. They do not contain
// attack declarations, effect targets or damage amounts, so those are not summarised.
'use strict';
const fs = require('node:fs');
const path = require('node:path');

const args = process.argv.slice(2);
const dir = path.resolve(args[0] || '.');
const htmlArg = args.indexOf('--html');

// Card names: history lines use the Chinese short names; map them back to keys with the build's card table.
let nameToKey = {}, keyToName = {};
try {
  if (htmlArg >= 0) process.env.WW_HTML = args[htmlArg + 1];
  else if (!process.env.WW_HTML) process.env.WW_HTML = 'outputs/行走异度-电脑开发版-长战役.html';
  const J = require('../competition/claude-lab/judgecore.cjs');
  for (const [k, d] of Object.entries(J.CARDS)) { keyToName[k] = d.short || d.name; nameToKey[d.short || d.name] = k; if (d.name) nameToKey[d.name] = k; }
} catch (e) { console.warn('card table not loaded (names stay as written):', e.message); }
const nm = k => keyToName[k] || k;
const keyOf = name => nameToKey[name] || name;

const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && !f.startsWith('summary'));
const battles = [], runs = [];
for (const f of files) {
  let d; try { d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')); } catch { continue; }
  if (d.format === 'worldwalker-battle-records/1') for (const r of d.records) battles.push({ file: f, r });
  else if (d.format === 'worldwalker-battle-record/1') battles.push({ file: f, r: d });
  else if (Array.isArray(d.deck) && Array.isArray(d.visited) && d.settings) runs.push({ file: f, r: d });
}
// The same battle can appear in several exports; keep one copy per record id.
const seen = new Set();
const unique = battles.filter(({ r }) => !seen.has(r.id) && seen.add(r.id));

const count = (m, k, n = 1) => { m[k] = (m[k] || 0) + n; };
const perCard = {}; // key -> { arrivals, activations, searchedIn, battlesInDeck }
const card = k => (perCard[k] ??= { arrivals: 0, activations: 0, searchedIn: 0, battlesInDeck: 0, copiesInDeck: 0 });
const battleRows = [];
for (const { file, r } of unique) {
  const start = r.snapshots?.find(s => s.reason === 'start') || r.snapshots?.[0];
  const end = r.snapshots?.find(s => s.reason === 'end') || r.current;
  const me = start?.players?.[0];
  const myDeck = me ? [...(me.deck || []), ...(me.hand || []).map(x => x.key), ...(me.board || []).filter(Boolean).map(x => x.key)] : [];
  const deckCount = {}; for (const k of myDeck) count(deckCount, k);
  for (const [k, n] of Object.entries(deckCount)) { card(k).battlesInDeck++; card(k).copiesInDeck += n; }
  let arrivals = 0, activations = 0, pauses = 0, pausedOps = 0, searches = 0;
  for (const { text } of r.history || []) {
    let m;
    if ((m = text.match(/^我方入场「(.+?)」/))) { card(keyOf(m[1])).arrivals++; arrivals++; }
    else if ((m = text.match(/^我方发动「(.+?)」/))) { card(keyOf(m[1])).activations++; activations++; }
    else if ((m = text.match(/^我方「.+?」检索成功：「(.+?)」加入手牌/))) { card(keyOf(m[1])).searchedIn++; searches++; }
    else if ((m = text.match(/^战术暂停恢复：执行 (\d+) 项预操作/))) { pauses++; pausedOps += Number(m[1]); }
  }
  // Structured actions (records from 2026-12-01 on): attacks, targets and damage.
  const acts = Array.isArray(r.actions) ? r.actions : null;
  let attacks = null, attacksAtHero = null, heroDamageDealt = null, heroDamageTaken = null, enemyAttacks = null;
  if (acts) {
    attacks = 0; attacksAtHero = 0; heroDamageDealt = 0; heroDamageTaken = 0; enemyAttacks = 0;
    for (const a of acts) {
      if (a[2] === 'A' && a[1] === 0) { attacks++; card(a[3]).attacks = (card(a[3]).attacks || 0) + 1; if (String(a[5]).startsWith('hero')) attacksAtHero++; }
      if (a[2] === 'A' && a[1] === 1) enemyAttacks++;
      if (a[2] === 'D' && a[3] === 'hero') { if (a[1] === 1) heroDamageDealt += a[5]; else heroDamageTaken += a[5]; }
    }
  }
  const hp = r.result?.hp || end?.players?.map(p => p.hp) || [];
  battleRows.push({
    file, id: r.id, node: r.campaignId, startedAt: r.startedAt, seconds: r.result?.endedAt, turns: r.result?.turn,
    win: hp.length === 2 ? hp[0] > 0 && (hp[1] <= 0 || hp[0] > hp[1]) : null, hp: hp[0], enemyHp: hp[1],
    startHp: me?.hp, maxHp: me?.maxHp, deckSize: myDeck.length,
    myDeckLeft: end?.players?.[0]?.deck?.length, enemyDeckLeft: end?.players?.[1]?.deck?.length,
    arrivals, activations, searches, pauses, pausedOps, relics: r.relics || [], runSeed: r.runSeed ?? null,
    attacks, attacksAtHero, enemyAttacks, heroDamageDealt, heroDamageTaken
  });
}
battleRows.sort((a, b) => String(a.startedAt).localeCompare(String(b.startedAt)));

const runRows = runs.map(({ file, r }) => {
  const deck = {}, coll = {};
  for (const k of r.deck) count(deck, k);
  for (const k of r.collection || []) count(coll, k);
  const N = Object.fromEntries((r.nodes || []).map(n => [n.id, n]));
  const types = {}; for (const id of r.visited) count(types, N[id]?.type || '?');
  return { file, seed: r.seed, chapter: r.chapter || 1, phase: r.phase, hp: r.hp, maxHp: r.maxHp, gold: r.gold, deckSize: r.deck.length,
    collectionSize: (r.collection || []).length, relics: r.relics || [], visitedTypes: types, deck, collection: coll };
});

// Markdown.
const pct = (a, b) => b ? (a / b * 100).toFixed(0) + '%' : '-';
let md = `# 试玩记录汇总\n\n- 生成时间：${new Date().toISOString()}\n- 文件夹：${dir}\n- 战斗 ${battleRows.length} 场（去重后），整局存档 ${runRows.length} 份\n\n`;
md += `## 战斗\n\n| 开始时间 | 节点 | 结果 | 时长 | 回合 | 开战→战后血量 | 敌方剩余血量 | 我方卡组 | 结束时我方/敌方牌库剩余 | 出牌 | 发动 | 检索 | 战术暂停（预操作） |\n|---|---|---|---|---|---|---|---|---|---|---|---|---|\n`;
for (const b of battleRows) md += `| ${String(b.startedAt).slice(0, 16).replace('T', ' ')} | ${b.node} | ${b.win ? '胜' : '负'} | ${Math.round(b.seconds)}s | ${b.turns} | ${b.startHp}→${b.hp} | ${b.enemyHp} | ${b.deckSize} | ${b.myDeckLeft} / ${b.enemyDeckLeft} | ${b.arrivals} | ${b.activations} | ${b.searches} | ${b.pauses}（${b.pausedOps}） |\n`;
const won = battleRows.filter(b => b.win);
const withActs = battleRows.filter(b => b.attacks !== null);
if (withActs.length) {
  md += `\n### 攻击与伤害（有操作记录的 ${withActs.length} 场）\n\n| 开始时间 | 节点 | 我方攻击 | 其中打角色 | 敌方攻击 | 对敌方角色伤害 | 我方角色受到伤害 |\n|---|---|---|---|---|---|---|\n`;
  for (const b of withActs) md += `| ${String(b.startedAt).slice(0, 16).replace('T', ' ')} | ${b.node} | ${b.attacks} | ${b.attacksAtHero} | ${b.enemyAttacks} | ${b.heroDamageDealt} | ${b.heroDamageTaken} |\n`;
}
md += `\n胜 ${won.length}/${battleRows.length}；平均时长 ${(battleRows.reduce((a, b) => a + (b.seconds || 0), 0) / Math.max(1, battleRows.length)).toFixed(0)} 秒；敌方牌库耗空 ${battleRows.filter(b => b.enemyDeckLeft === 0).length} 场。\n`;
md += `\n## 卡牌使用（我方）\n\n按「入场次数」排序。入场率 = 入场次数 ÷ 带入战斗的总张数，可以看出带了却很少打出的牌。\n\n| 卡牌 | 代号 | 带入场次 | 带入总张数 | 入场 | 入场率 | 发动 | 被检索 | 攻击次数 |\n|---|---|---|---|---|---|---|---|---|\n`;
for (const [k, c] of Object.entries(perCard).sort((a, b) => b[1].arrivals - a[1].arrivals || b[1].copiesInDeck - a[1].copiesInDeck))
  md += `| ${nm(k)} | ${k} | ${c.battlesInDeck} | ${c.copiesInDeck} | ${c.arrivals} | ${pct(c.arrivals, c.copiesInDeck)} | ${c.activations} | ${c.searchedIn} | ${withActs.length ? (c.attacks || 0) : '-'} |\n`;
for (const r of runRows) {
  md += `\n## 整局存档：${r.file}\n\n- 种子 ${r.seed}，第 ${r.chapter} 章，阶段 ${r.phase}，血量 ${r.hp}/${r.maxHp}，结晶 ${r.gold}，遗物 ${r.relics.length} 件\n- 走过的节点：${Object.entries(r.visitedTypes).map(([t, n]) => t + ' ' + n).join('，')}\n- 卡组 ${r.deckSize} 张：${Object.entries(r.deck).sort((a, b) => b[1] - a[1]).map(([k, n]) => nm(k) + '×' + n).join('、')}\n- 收藏（没放进卡组）${r.collectionSize} 张：${Object.entries(r.collection).sort((a, b) => b[1] - a[1]).map(([k, n]) => nm(k) + '×' + n).join('、')}\n`;
}
md += `\n## 记录的局限\n\n2026-12-01 之前导出的战斗记录没有结构化操作日志，这些场次不统计攻击和伤害。伤害记录里没有伤害来源，只有承受方和数值。\n`;
fs.writeFileSync(path.join(dir, 'summary.md'), md);
fs.writeFileSync(path.join(dir, 'summary.json'), JSON.stringify({ battles: battleRows, cards: perCard, runs: runRows }, null, 1));
console.log('battles', battleRows.length, 'runs', runRows.length, '->', path.join(dir, 'summary.md'));
