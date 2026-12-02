// Does the engine AI pilot Emberpact combos in a real Emberpact deck? (2026-11-29)
// Deck: starter + packs 无人收取的请柬 + 名册末行 + 熄灯后仍有人同诵 (the 21-point 失仪 line lives in these).
// Reports per-spell casts per game, effect damage to the enemy hero per turn (g.damage on the hero, not attacks),
// how often a single turn reaches 9 / 12 / 21, and the win rate, on the cardvalue gauntlet (184 enemies x 2).
//   WW_HTML=<build> node magic/embercheck.cjs [worker a b]
'use strict';
const path = require('node:path');
const { spawn } = require('node:child_process');
const J = require('../judgecore.cjs');
const { Game, C, W, CARDS } = J;
const packs = require('../../../fixed-packs-ember.json');
const PACKS = ['ember-envelope-to-nobody', 'ember-a-name-at-the-end', 'ember-chorus-remains'];
const deck = [...C.create(1).deck, ...PACKS.flatMap(id => packs.find(p => p.id === id).cards)];
const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
}
const jobs = specs.flatMap(s => [1, 2].map(k => [s, k]));
if (process.argv[2] === 'worker') {
  const out = { games: 0, wins: 0, casts: {}, drawn: {}, turnBurn: [], firstTurnBurn: [] };
  for (const [s, k] of jobs.slice(+process.argv[3], +process.argv[4])) {
    const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    const play = g.play, damage = g.damage, burn = {};
    let myTurns = 0;
    g.play = function (o, id, ...rest) {
      const card = o === 0 && this.p[0].hand.find(h => h.id === id);
      const r = play.call(this, o, id, ...rest);
      if (card && CARDS[card.key].kind !== 'unit' && !this.p[0].hand.some(h => h.id === id)) out.casts[card.key] = (out.casts[card.key] || 0) + 1;
      return r;
    };
    g.damage = function (t, n, ...rest) {
      const before = t === this.p[1] ? this.p[1].hp : null;
      const r = damage.call(this, t, n, ...rest);
      if (before !== null) burn[this.turn] = (burn[this.turn] || 0) + Math.max(0, before - this.p[1].hp);
      return r;
    };
    const seen = new Set();
    let firstMine = null;
    for (let t = 0; t < 6400 && !g.ended; t++) {
      g.tick(.05);
      if (g.active === 0 && firstMine === null) firstMine = g.turn;
      for (const h of g.p[0].hand) if (!seen.has(h.id)) { seen.add(h.id); if (CARDS[h.key].kind !== 'unit') out.drawn[h.key] = (out.drawn[h.key] || 0) + 1; }
    }
    const [hp, e] = g.p.map(p => Math.max(0, p.hp));
    out.games++; if (hp > 0 && (e === 0 || hp > e)) out.wins++;
    out.turnBurn.push(Math.max(0, ...Object.values(burn)));
    out.firstTurnBurn.push(burn[firstMine] || 0);
  }
  console.log(JSON.stringify(out));
} else {
  const W_ = 24, per = Math.ceil(jobs.length / W_), parts = []; let left = 0;
  for (let a = 0; a < jobs.length; a += per) {
    left++;
    const child = spawn(process.execPath, [__filename, 'worker', String(a), String(Math.min(jobs.length, a + per))], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) parts.push(JSON.parse(l));
      if (--left) return;
      const sum = { games: 0, wins: 0, casts: {}, drawn: {}, turnBurn: [], firstTurnBurn: [] };
      for (const p of parts) {
        sum.games += p.games; sum.wins += p.wins; sum.turnBurn.push(...p.turnBurn); sum.firstTurnBurn.push(...p.firstTurnBurn);
        for (const f of ['casts', 'drawn']) for (const [k, v] of Object.entries(p[f])) sum[f][k] = (sum[f][k] || 0) + v;
      }
      const n = sum.games, share = x => (100 * sum.turnBurn.filter(b => b >= x).length / n).toFixed(1) + '%';
      console.log('deck', deck.length, 'cards; games', n, 'win', (100 * sum.wins / n).toFixed(1) + '%');
      console.log('best effect-damage turn per game: avg', (sum.turnBurn.reduce((a, b) => a + b, 0) / n).toFixed(1), 'max', Math.max(...sum.turnBurn), '| >=9', share(9), '>=12', share(12), '>=21', share(21));
      console.log('first own turn effect damage: avg', (sum.firstTurnBurn.reduce((a, b) => a + b, 0) / n).toFixed(1), 'max', Math.max(...sum.firstTurnBurn));
      const keys = [...new Set([...Object.keys(sum.drawn), ...Object.keys(sum.casts)])].filter(k => CARDS[k].faction !== 'mesh');
      for (const k of keys.sort((a, b) => (sum.casts[b] || 0) / (sum.drawn[b] || 1) - (sum.casts[a] || 0) / (sum.drawn[a] || 1)))
        console.log('  ', CARDS[k].short.padEnd(9), 'drawn', String(sum.drawn[k] || 0).padStart(4), 'cast', String(sum.casts[k] || 0).padStart(4), 'rate', ((sum.casts[k] || 0) / Math.max(1, sum.drawn[k] || 0)).toFixed(2));
    });
  }
}
