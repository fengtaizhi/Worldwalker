// Chapter-two enemy tuning (2026-12-02): compares candidate decks / HP per encounter against the owner's cleared deck.
//   WW_HTML=<build> node ch2tune.cjs <run-save.json> <ds-draft.md> [games=24]
// Candidates: A current; B DeepSeek proposal; C layered (current core + up to 8 of B's question cards in place of the
// weakest current cards); each also with enemy HP x1.3. Engine AI on both sides, one process. Writes ch2tune.json.
'use strict';
const fs = require('node:fs'), path = require('node:path');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const md = fs.readFileSync(process.argv[3], 'utf8');
const games = Number(process.argv[4] || 24);
const value = Object.fromEntries(require('./cardvalues-buff1.json').rows.map(r => [r.key, r.delta]));
const rec = JSON.parse(fs.readFileSync(path.resolve(__dirname, '../../ch2-enemies-recommended.json'), 'utf8'));
const proposal = Object.fromEntries([...md.matchAll(/```json\s*([\s\S]*?)```/g)].map(m => { try { return JSON.parse(m[1]); } catch { return null; } }).filter(b => b?.deck).map(b => [b.id, b.deck]));
const expand = counts => Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k));
const countsOf = deck => { const m = {}; for (const k of deck) m[k] = (m[k] || 0) + 1; return m; };

function layered(cur, prop) {
  if (!prop) return null;
  const add = Object.entries(prop).map(([k, n]) => [k, n - (cur[k] || 0)]).filter(([, d]) => d > 0).sort((a, b) => b[1] - a[1]);
  const extra = Math.max(0, Object.values(prop).reduce((a, n) => a + n, 0) - 30);
  const deck = expand(cur);
  const qs = add.flatMap(([k, d]) => Array(d).fill(k));
  const swaps = Math.min(8, qs.length);
  // Remove the weakest non-question cards, then insert question cards (and grow toward the proposal's size).
  const removable = deck.map((k, i) => ({ k, i, v: value[k] ?? 0 })).filter(x => !prop[x.k] || (cur[x.k] || 0) > prop[x.k]).sort((a, b) => a.v - b.v).slice(0, swaps).map(x => x.i);
  const kept = deck.filter((_, i) => !removable.includes(i));
  const out = [...kept, ...qs.slice(0, swaps + Math.min(extra, qs.length - swaps))];
  const c = countsOf(out);
  for (const k of Object.keys(c)) if (c[k] > 4) c[k] = 4;
  return c;
}

// Battle specs per encounter (nodes from chapter-two maps; the encounter's deck and HP are overridden below).
const specs = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
  const run = C.create(seed); run.phase = 'won'; if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (!specs.has(id)) { const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle'; try { specs.set(id, C.battleSpec(rc)); } catch {} }
  }
}
function evaluate(spec, counts, hp) {
  let w = 0, lost = 0, sec = 0;
  const enemyDeck = expand(counts);
  for (let i = 1; i <= games; i++) {
    const g = C.enemies.setup(Game, { ...spec, enemyDeck, enemyHp: hp, deck: save.deck, seed: i * 7919, hp: 50, maxHp: 50 }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    const [h, e] = g.p.map(p => Math.max(0, p.hp));
    if (h > 0 && (e === 0 || h > e)) w++;
    lost += 50 - h; sec += g.now;
  }
  return { win: w / games, hpLost: lost / games, sec: sec / games };
}
const out = [];
for (const enc of rec) {
  const spec = specs.get(enc.id);
  if (!spec) { console.log(enc.id, 'no spec'); continue; }
  const cands = { A: enc.counts, B: proposal[enc.id] || null, C: layered(enc.counts, proposal[enc.id]) };
  const row = { id: enc.id, name: enc.name, hp: enc.hp, results: {} };
  for (const [label, counts] of Object.entries(cands)) {
    if (!counts) continue;
    for (const [hl, hp] of [['', enc.hp], ['+hp', Math.round(enc.hp * 1.3)]]) {
      const r = evaluate(spec, counts, hp);
      row.results[label + hl] = { ...r, hp, size: Object.values(counts).reduce((a, n) => a + n, 0), counts };
    }
  }
  out.push(row);
  console.log(enc.id, enc.name, Object.entries(row.results).map(([k, r]) => `${k}:${(r.win * 100).toFixed(0)}%/${r.hpLost.toFixed(0)}`).join(' '));
}
fs.writeFileSync(path.join(__dirname, 'ch2tune.json'), JSON.stringify({ html: J.env.htmlHash, games, rows: out }, null, 1));
