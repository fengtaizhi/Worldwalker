// Chapter-two enemy power ladder (2026-12-02). For each encounter: replace the k weakest cards (k = 4, 8, 12) with the
// strongest cards of the encounter's own faction (by measured card value, max 4 copies, unique cards max 1), with and
// without enemy HP x1.3. Owner's cleared deck, engine AI both sides, one process. Picks the smallest change that brings
// the owner deck's win rate to <= 75%, else the hardest candidate. Writes ch2power.json.
//   WW_HTML=<build> node ch2power.cjs <run-save.json> [games=24]
'use strict';
const fs = require('node:fs'), path = require('node:path');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const games = Number(process.argv[3] || 24);
const value = Object.fromEntries(require('./cardvalues-buff1.json').rows.map(r => [r.key, r.delta]));
const rec = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../ch2-enemies-recommended.json'), 'utf8'));
const FAMILY = { spellchronicle: 'chronicle', arms: 'warband' };
const fam = k => { const f = CARDS[k]?.faction || 'ember'; return FAMILY[f] || f; };
const expand = counts => Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k));
const countsOf = deck => { const m = {}; for (const k of deck) m[k] = (m[k] || 0) + 1; return m; };
const specs = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
  const run = C.create(seed); run.phase = 'won'; if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (!specs.has(id)) { const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle'; try { specs.set(id, C.battleSpec(rc)); } catch {} }
  }
}
function evaluate(spec, counts, hp) {
  let w = 0, lost = 0;
  const enemyDeck = expand(counts);
  for (let i = 1; i <= games; i++) {
    const g = C.enemies.setup(Game, { ...spec, enemyDeck, enemyHp: hp, deck: save.deck, seed: i * 7919, hp: 50, maxHp: 50 }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    const [h, e] = g.p.map(p => Math.max(0, p.hp));
    if (h > 0 && (e === 0 || h > e)) w++;
    lost += 50 - h;
  }
  return { win: w / games, hpLost: lost / games };
}
function strengthen(cur, k) {
  const deck = expand(cur);
  const main = Object.entries(countsOf(deck.map(fam).filter(f => f !== 'neutral'))).sort((a, b) => b[1] - a[1])[0][0];
  // Strong own-faction cards (measured, positive value), best first.
  const pool = Object.keys(CARDS).filter(x => fam(x) === main && (value[x] ?? -1) > 0.02).sort((a, b) => value[b] - value[a]);
  const order = deck.map((x, i) => ({ x, i, v: value[x] ?? 0 })).sort((a, b) => a.v - b.v);
  const c = countsOf(deck);
  let done = 0;
  for (const { x } of order) {
    if (done >= k) break;
    const pick = pool.find(p => (c[p] || 0) < (CARDS[p].unique ? 1 : 4) && (value[p] ?? 0) > (value[x] ?? 0));
    if (!pick) break;
    c[x]--; if (!c[x]) delete c[x];
    c[pick] = (c[pick] || 0) + 1;
    done++;
  }
  return { counts: c, swapped: done, faction: main };
}
const out = [];
for (const enc of rec) {
  const spec = specs.get(enc.id);
  if (!spec) { console.log(enc.id, 'no spec (not on sampled maps)'); out.push({ id: enc.id, skipped: true }); continue; }
  const base = evaluate(spec, enc.counts, enc.hp);
  const tried = [{ k: 0, hpx: 1, ...base, counts: enc.counts, hp: enc.hp }];
  let chosen = null;
  for (const k of [4, 8, 12]) {
    const s = strengthen(enc.counts, k);
    for (const hpx of [1, 1.3]) {
      const hp = Math.round(enc.hp * hpx);
      const r = evaluate(spec, s.counts, hp);
      const t = { k: s.swapped, hpx, hp, ...r, counts: s.counts };
      tried.push(t);
      if (!chosen && r.win <= 0.75) chosen = t;
    }
    if (chosen) break;
  }
  if (!chosen) chosen = tried.slice(1).sort((a, b) => a.win - b.win || b.hpLost - a.hpLost)[0];
  out.push({ id: enc.id, name: enc.name, base, chosen, tried });
  console.log(enc.id, enc.name, `现在 ${(base.win * 100).toFixed(0)}%/${base.hpLost.toFixed(0)}`, '→', `换${chosen.k}张 血×${chosen.hpx} ${(chosen.win * 100).toFixed(0)}%/${chosen.hpLost.toFixed(0)}`, '| tried', tried.map(t => `${t.k}/${t.hpx}:${(t.win * 100).toFixed(0)}`).join(' '));
}
fs.writeFileSync(path.join(__dirname, 'ch2power.json'), JSON.stringify({ html: J.env.htmlHash, games, rows: out }, null, 1));
