// Starter-card swap experiment: replace every copy of one starter card with the same number of a
// replacement card (default knot) and measure the win-rate change on the cardvalue gauntlet.
'use strict';
const J = require('./judgecore.cjs');
const { Game, C, W } = J;
const STARTER = C.create(1).deck;
const REPL = process.argv[2] || 'knot';
function gauntlet() {
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
  }
  return specs;
}
function play(spec, deck, seed) {
  const g = C.enemies.setup(Game, { ...spec, deck, seed, hp: spec.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  return hp > 0 && (e === 0 || hp > e);
}
const specs = gauntlet();
const rate = deck => { let w = 0, n = 0; for (const s of specs) for (const k of [1, 2]) { n++; if (play(s, deck, ((s.seed || 1) * 2654435761 + k * 97) >>> 0)) w++; } return w / n; };
const base = rate(STARTER);
console.log('starter', base.toFixed(4));
for (const key of [...new Set(STARTER)]) {
  if (key === REPL) continue;
  const deck = STARTER.map(k => k === key ? REPL : k);
  const r = rate(deck);
  console.log(key.padEnd(12), 'x' + STARTER.filter(k => k === key).length, '->', REPL, (r - base >= 0 ? '+' : '') + (r - base).toFixed(4));
}
