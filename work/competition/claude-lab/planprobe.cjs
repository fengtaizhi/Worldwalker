// Samples the engine AI's aiPlan score for each spell during real games (starter + 4 copies),
// to see whether never-cast spells are scored as not worth playing.
'use strict';
const J = require('./judgecore.cjs');
const { Game, C } = J;
const STARTER = C.create(1).deck;
const keys = process.argv[2].split(',');
const run = C.create(2);
const rc = JSON.parse(JSON.stringify(run)); rc.current = run.nodes.find(n => n.type === 'battle').id; rc.phase = 'battle';
const spec = C.battleSpec(rc);
for (const key of keys) {
  const g = C.enemies.setup(Game, { ...spec, deck: [...STARTER, ...Array(4).fill(key)], seed: 7, hp: spec.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  const scores = [];
  for (let t = 0; t < 4000 && !g.ended; t++) {
    g.tick(.05);
    if (t % 40 === 0 && g.active === 0 && g.p[0].hand.some(h => h.key === key)) {
      try { const p = g.aiPlan(0, key); scores.push(p ? Math.round(p.score * 10) / 10 : p); } catch (e) { scores.push('ERR ' + e.message.slice(0, 60)); }
    }
  }
  console.log(key, C ? '' : '', JSON.stringify(scores.slice(0, 14)));
}
