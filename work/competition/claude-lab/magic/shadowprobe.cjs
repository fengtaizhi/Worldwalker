// 树影 timing probe (2026-11-29): when shadow cards resolve or trigger, whose turn is it, and do their targets exist?
// Deck: starter + all 树影 fixed packs. Hooks resolve() for own shadow cards and records, at that moment:
//   own turn?, enemy deploying monsters, enemy deployed monsters; plus counts of enemy deployments banished at turn end
//   and of shadow effects that actually changed an enemy readyAt.
'use strict';
const J = require('../judgecore.cjs');
const { Game, C, W, CARDS } = J;
const packs = require('../../../fixed-packs-shadow-arms.json').filter(p => !p.id.startsWith('arms_'));
const deck = [...C.create(1).deck, ...packs.flatMap(p => p.cards)];
const SHADOW = new Set(Object.keys(CARDS).filter(k => ['chronicle', 'spellchronicle'].includes(CARDS[k].faction)));
const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 3) === 0).slice(0, 3));
}
const row = () => ({ resolves: 0, ownTurn: 0, foeDeploying: 0, foeMonsters: 0 });
const per = {}; let games = 0, wins = 0, foeBanished = 0, foePlays = 0, readyPushes = 0;
for (const s of specs) for (const k of [1, 2]) {
  const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  const resolve = g.resolve, play = g.play, endTurn = g.endTurn;
  g.resolve = function (u) {
    if (u && u.owner === 0 && SHADOW.has(u.key) && u.state === 'deploying') {
      const r = (per[u.key] ||= row());
      r.resolves++;
      if (this.active === 0) r.ownTurn++;
      if (this.p[1].board.some(x => x?.state === 'deploying' && x.kind === 'unit')) r.foeDeploying++;
      if (this.p[1].board.some(x => x && this.isDeployedMonster(x))) r.foeMonsters++;
    }
    return resolve.call(this, u);
  };
  g.play = function (o, id, ...rest) { const r = play.call(this, o, id, ...rest); if (o === 1 && r) foePlays++; return r; };
  g.endTurn = function (...a) {
    const before = this.p[1].board.filter(x => x?.state === 'deploying').length;
    const out = endTurn.apply(this, a);
    if (this.active === 0) foeBanished += before; // enemy turn just ended with these still deploying
    return out;
  };
  let lastReady = new Map();
  for (let t = 0; t < 6400 && !g.ended; t++) {
    g.tick(.05);
    for (const x of g.p[1].board) if (x?.state === 'deploying') {
      const prev = lastReady.get(x.id);
      if (prev !== undefined && x.readyAt > prev + 0.5) readyPushes++;
      lastReady.set(x.id, x.readyAt);
    }
  }
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  games++; if (hp > 0 && (e === 0 || hp > e)) wins++;
}
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '-';
console.log('games', games, 'win', pct(wins, games), '| enemy plays/game', (foePlays / games).toFixed(1), 'enemy deployments still pending at their turn end/game', (foeBanished / games).toFixed(2), 'enemy readyAt pushes/game', (readyPushes / games).toFixed(2));
for (const [k, r] of Object.entries(per).sort((a, b) => b[1].resolves - a[1].resolves))
  console.log('  ', CARDS[k].short.padEnd(7), 'resolves', String(r.resolves).padStart(4), 'own turn', pct(r.ownTurn, r.resolves).padStart(4), '| foe deploying', pct(r.foeDeploying, r.resolves).padStart(4), 'foe monsters', pct(r.foeMonsters, r.resolves).padStart(4));
