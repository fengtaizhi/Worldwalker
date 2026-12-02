// Ambush (伏期) probe: how often ambushes are queued / triggered, and how many enemy deployments time out at the end
// of the enemy's turn, in starter + all 树影 packs. Run with WW_SRC_PATCH pointing at a shadow patch.
'use strict';
const J = require('../judgecore.cjs');
const { Game, C, W } = J;
const ps = require('../../../fixed-packs-shadow-arms.json').filter(p => !p.id.startsWith('arms_'));
const deck = [...C.create(1).deck, ...ps.flatMap(p => p.cards)];
const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
}
let games = 0, queued = 0, fired = 0, foeTimeouts = 0, wins = 0;
for (const s of specs) for (const k of [1, 2]) {
  const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  const log = g.log, endTurn = g.endTurn;
  g.log = function (m, ...rest) {
    if (typeof m === 'string') { if (m.includes('：伏期 ')) queued++; if (m.startsWith('伏期触发')) fired++; }
    return log.call(this, m, ...rest);
  };
  g.endTurn = function (...a) {
    const pending = this.active === 1 ? this.p[1].board.filter(x => x?.kind === 'unit' && x.state === 'deploying' && x.redeployProtectedTurn !== this.turn).length : 0;
    foeTimeouts += pending;
    return endTurn.apply(this, a);
  };
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  games++; if (hp > 0 && (e === 0 || hp > e)) wins++;
}
console.log('games', games, 'win', (100 * wins / games).toFixed(1) + '%', '| ambush log lines/game', (queued / games).toFixed(2), 'triggered/game', (fired / games).toFixed(2), '| enemy monsters still deploying at its turn end/game', (foeTimeouts / games).toFixed(2));
