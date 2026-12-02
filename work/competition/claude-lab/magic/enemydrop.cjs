// Starter-deck win rate per enemy deck (chapter, node type, enemy name), every battle/elite/boss node of both chapters,
// seeds 1..20, two battle seeds per node. Engine AI on both sides, the cardvalue match rules. (2026-11-29)
//   WW_HTML=<build> node magic/enemydrop.cjs <out.json>
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const SEEDS = 20;
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { Game, C, W } = J;
  const seed = Number(process.argv[3]);
  const deck = C.create(1).deck;
  const run = C.create(seed);
  const nodes = [];
  const take = (r, chapter) => { for (const n of r.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type) && (n.chapter || 1) === chapter)) nodes.push([r, n, chapter]); };
  take(run, 1);
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) take(rc, 2);
  const out = [];
  for (const [r, n, chapter] of nodes) {
    const c = JSON.parse(JSON.stringify(r)); c.current = n.id; c.phase = 'battle';
    let s; try { s = C.battleSpec(c); } catch { continue; }
    let w = 0, hpLeft = 0;
    for (const k of [1, 2]) {
      const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
      g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
      for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
      const [hp, e] = g.p.map(p => Math.max(0, p.hp));
      if (hp > 0 && (e === 0 || hp > e)) w++;
      hpLeft += hp;
    }
    const counts = {}; for (const key of s.enemyDeck) counts[key] = (counts[key] || 0) + 1;
    out.push({ chapter, type: n.type, name: n.name, faction: n.faction, enemyHp: s.enemyHp, wins: w, games: 2, hpLeft, counts });
  }
  console.log(JSON.stringify(out));
} else {
  const rows = []; let left = SEEDS;
  for (let seed = 1; seed <= SEEDS; seed++) {
    const child = spawn(process.execPath, [__filename, 'worker', String(seed)], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('[')) rows.push(...JSON.parse(l));
      if (--left) return;
      const groups = {};
      for (const r of rows) {
        const k = `${r.chapter}|${r.type}|${r.name}`;
        const g = (groups[k] ??= { chapter: r.chapter, type: r.type, name: r.name, faction: r.faction, enemyHp: r.enemyHp, wins: 0, games: 0, hpLeft: 0, counts: r.counts });
        g.wins += r.wins; g.games += r.games; g.hpLeft += r.hpLeft;
      }
      const list = Object.values(groups).map(g => ({ ...g, rate: g.wins / g.games, avgHp: g.hpLeft / g.games }));
      fs.writeFileSync(path.resolve(process.argv[2]), JSON.stringify({ build: process.env.WW_HTML, rows: list }, null, 1));
      const tot = list.reduce((a, g) => [a[0] + g.wins, a[1] + g.games], [0, 0]);
      console.log('enemy decks', list.length, 'games', tot[1], 'overall win', (100 * tot[0] / tot[1]).toFixed(1) + '%');
    });
  }
}
