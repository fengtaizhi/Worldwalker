// When does the enemy AI place cards in its own turn, and how much slack is left before its turn ends? (2026-11-29)
// Also: do monsters attack during the opponent's turn? Counts attacks by side and active player.
'use strict';
const J = require('../judgecore.cjs');
const { Game, C, W, CARDS } = J;
const deck = C.create(1).deck;
const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
}
const placedAt = [], slack = [], attacks = { ownTurn: [0, 0], foeTurn: [0, 0] };
let turnLen = null;
for (const s of specs) {
  const g = C.enemies.setup(Game, { ...s, deck, seed: (s.seed || 1) * 2654435761 >>> 0, hp: s.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  const play = g.play, attack = g.attack;
  g.play = function (o, id, ...rest) {
    const card = this.p[o].hand.find(h => h.id === id);
    const r = play.call(this, o, id, ...rest);
    const u = this.p[o].board.find(x => x?.id === id);
    if (r && o === 1 && u && card?.kind === 'unit') {
      turnLen ??= this.c.turnSeconds || null;
      placedAt.push(this.turnEndsAt - this.now);
      slack.push(this.turnEndsAt - u.readyAt);
    }
    return r;
  };
  g.attack = function (o, id, target) {
    const r = attack.call(this, o, id, target);
    if (r) attacks[this.active === o ? 'ownTurn' : 'foeTurn'][o]++;
    return r;
  };
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
}
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))].toFixed(1); };
console.log('enemy monster placements', placedAt.length);
console.log('  seconds left in its turn when placed: p10', q(placedAt, .1), 'median', q(placedAt, .5), 'p90', q(placedAt, .9));
console.log('  slack between arrival and its turn end: p10', q(slack, .1), 'median', q(slack, .5), 'p90', q(slack, .9));
console.log('  share with slack < 3s', (100 * slack.filter(x => x < 3).length / slack.length).toFixed(0) + '%', '< 5s', (100 * slack.filter(x => x < 5).length / slack.length).toFixed(0) + '%');
console.log('attacks by player 0 / 1 on own turn', attacks.ownTurn.join(' / '), '| on opponent turn', attacks.foeTurn.join(' / '));
