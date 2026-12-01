// Deck size and attrition: the owner's 60-card chapter-one deck against trimmed 30-card versions.
// Engine AI on both sides, same gauntlet as cardvalue.cjs (12 seeds: 6 chapter-one + 10 chapter-two enemies), 2 games each.
// One process, serial (WW-003 rule). Records win, length, both decks' remaining cards and when the enemy deck ran out.
//   WW_HTML=<build> node deckattrition.cjs <run-save.json>
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const full = save.deck.slice();
const cv = Object.fromEntries(require('./cardvalues-buff1.json').rows.map(r => [r.key, r.delta]));
const STARTER_VALUE = { knot: 0.0394, spark: -0.005, filament: -0.0005, shell: 0.0115, pulse: -0.0195, mend: -0.0095, meshling: -0.024, weaveanchor: -0.0023, weaveloom: -0.0095, weaveseed: 0.0013 };
const value = k => cv[k] ?? STARTER_VALUE[k] ?? 0;
const top30 = full.map((k, i) => ({ k, i, v: value(k) })).sort((a, b) => b.v - a.v || a.i - b.i).slice(0, 30).map(x => x.k);
let s = 99991; const rand = () => (s = (s * 1103515245 + 12345) >>> 0) / 4294967296;
const sample30 = () => full.map(k => ({ k, r: rand() })).sort((a, b) => a.r - b.r).slice(0, 30).map(x => x.k);
const decks = { full60: full, top30, random30a: sample30(), random30b: sample30() };

const specs = [];
for (let seed = 1; seed <= 12; seed++) {
  const run = C.create(seed);
  const pick = (r, list, ch) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push({ ch, type: n.type, spec: C.battleSpec(rc) }); } catch {} } };
  pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6), 1);
  const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
  if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10), 2);
}

function play(spec, deck, seed) {
  const g = C.enemies.setup(Game, { ...spec, deck, seed, hp: spec.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  let enemyEmptyAt = null, meEmptyAt = null;
  for (let t = 0; t < 6400 && !g.ended; t++) {
    g.tick(.05);
    if (enemyEmptyAt === null && g.p[1].deck.length === 0) enemyEmptyAt = g.now;
    if (meEmptyAt === null && g.p[0].deck.length === 0) meEmptyAt = g.now;
  }
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  return { win: hp > 0 && (e === 0 || hp > e), seconds: g.now, turns: g.turn, myDeckLeft: g.p[0].deck.length, enemyDeckLeft: g.p[1].deck.length,
    enemyEmptyAt, meEmptyAt, ended: g.ended, hp, enemyHp: e };
}

const t0 = Date.now(), out = { html: J.env.htmlHash, save: path.basename(process.argv[2]), decks, games: specs.length * 2, results: {} };
for (const [name, deck] of Object.entries(decks)) {
  const rows = [];
  for (const { ch, type, spec } of specs) for (const k of [1, 2]) rows.push({ ch, type, ...play(spec, deck, ((spec.seed || 1) * 2654435761 + k * 97) >>> 0) });
  out.results[name] = rows;
  const sum = xs => {
    const n = xs.length, w = xs.filter(r => r.win).length;
    const longGames = xs.filter(r => r.seconds >= 150);
    return `n${n} win ${(w / n * 100).toFixed(1)}% | avg ${(xs.reduce((a, r) => a + r.seconds, 0) / n).toFixed(0)}s | enemy emptied ${xs.filter(r => r.enemyEmptyAt !== null).length} | me emptied ${xs.filter(r => r.meEmptyAt !== null).length} | games>=150s ${longGames.length} win ${longGames.length ? (longGames.filter(r => r.win).length / longGames.length * 100).toFixed(0) : '-'}%`;
  };
  console.log(name.padEnd(10), 'all', sum(rows), '|| ch1', sum(rows.filter(r => r.ch === 1)), '|| ch2', sum(rows.filter(r => r.ch === 2)), Math.round((Date.now() - t0) / 1000) + 's');
}
fs.writeFileSync(path.join(__dirname, 'deckattrition.json'), JSON.stringify(out, null, 1));
console.log('html', J.env.htmlHash.slice(0, 12), 'top30', JSON.stringify(top30));
