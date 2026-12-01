// Owner's cleared deck vs current and proposed chapter-two enemy decks (engine AI both sides, 50 HP, one process).
//   WW_HTML=<build> node ds-counterbuild-sim.cjs <run-save.json> <draft.md> [games=24]
'use strict';
const fs = require('node:fs');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const md = fs.readFileSync(process.argv[3], 'utf8');
const games = Number(process.argv[4] || 24);
const proposed = Object.fromEntries([...md.matchAll(/```json\s*([\s\S]*?)```/g)].map(m => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(b => b?.deck).map(b => [b.id, Object.entries(b.deck).flatMap(([k, n]) => Array(n).fill(k))]));
const enc = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const run = C.create(seed); run.phase = 'won'; if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (!enc.has(id)) { const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle'; try { enc.set(id, { name: n.name, spec: C.battleSpec(rc) }); } catch {} }
  }
}
function play(spec, enemyDeck, seed) {
  const g = C.enemies.setup(Game, { ...spec, enemyDeck, deck: save.deck, seed, hp: 50, maxHp: 50 }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  return { win: hp > 0 && (e === 0 || hp > e), lost: 50 - hp, sec: g.now };
}
const rows = [];
for (const [id, { name, spec }] of enc) {
  const res = {};
  for (const [label, deck] of [['current', spec.enemyDeck], ['proposed', proposed[id]]]) {
    if (!deck) continue;
    const xs = Array.from({ length: games }, (_, i) => play(spec, deck, (i + 1) * 7919));
    res[label] = { win: xs.filter(x => x.win).length / games, hpLost: xs.reduce((a, x) => a + x.lost, 0) / games, sec: xs.reduce((a, x) => a + x.sec, 0) / games, size: deck.length };
  }
  rows.push({ id, name, ...res });
  const f = r => r ? `${(r.win * 100).toFixed(0)}% 掉血${r.hpLost.toFixed(1)} ${r.sec.toFixed(0)}s (${r.size}张)` : '-';
  console.log(`${id} ${name} | 现在 ${f(res.current)} | 提议 ${f(res.proposed)}`);
}
fs.writeFileSync(require('node:path').join(__dirname, 'ds-counterbuild-sim.json'), JSON.stringify({ html: J.env.htmlHash, games, rows }, null, 1));
