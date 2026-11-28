// Final of the contest: two decks fight with the real engine, engine AI on both sides.
//   node tools/contest/duel.cjs <a.json> <b.json> [rounds]
// Each json is a runner result ({ai, deck: [...]}) or a plain array of card keys. Every seed is played twice
// with the seats swapped and the starting player alternating, both heroes at 36 HP, no relics.
'use strict';
const fs = require('node:fs');
const B = require('../../rules/battle_zh.js');
const load = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(j) ? { ai: f, deck: j } : j; };
const [a, b] = [load(process.argv[2]), load(process.argv[3])];
const rounds = Number(process.argv[4] || 50);
function game(d0, d1, seed, starter) {
  const g = B.CampaignEnemies.setup(B.Game, { id: 'duel', seed, deck: d0, enemyDeck: d1, hp: 36, maxHp: 36, enemyHp: 36,
    rules: { startingPlayer: starter, turnSeconds: 30, drawInterval: 10 } }, true);
  g.autoRoundPause = false; g.interactiveOrdering = false; g.interactiveTriggers = false; g.running = true;
  for (let i = 0; i < 900 * 20 && !g.ended; i++) g.tick(0.05);
  const h = [g.p[0].hp, g.p[1].hp];
  return h[0] === h[1] ? 0 : h[0] > h[1] ? 1 : -1;
}
const score = { [a.ai]: 0, [b.ai]: 0, draw: 0 };
for (let i = 0; i < rounds; i++) {
  const seed = (0x9e3779b1 * (i + 1)) >>> 0, starter = i % 2;
  const r1 = game(a.deck, b.deck, seed, starter);
  r1 > 0 ? score[a.ai]++ : r1 < 0 ? score[b.ai]++ : score.draw++;
  const r2 = game(b.deck, a.deck, seed, starter);
  r2 > 0 ? score[b.ai]++ : r2 < 0 ? score[a.ai]++ : score.draw++;
}
console.log(JSON.stringify({ games: rounds * 2, score }));
