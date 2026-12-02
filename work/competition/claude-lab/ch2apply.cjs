// Applies the chosen chapter-two power-ladder candidates (2026-12-02) after a 60-game re-check against the current decks.
//   WW_HTML=<build> node ch2apply.cjs <run-save.json> [--write]
// Without --write it only re-checks. With --write it backs up work/ch2-enemies-recommended.json once and updates the
// adopted encounters (counts, hp, note), keeping only candidates that stay clearly harder in the re-check (>= 8 pp).
'use strict';
const fs = require('node:fs'), path = require('node:path');
const J = require('./judgecore.cjs');
const { Game, C, W } = J;
const save = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const write = process.argv.includes('--write');
const recPath = path.resolve(__dirname, '../../ch2-enemies-recommended.json');
const rec = JSON.parse(fs.readFileSync(recPath, 'utf8'));
const power = require('./ch2power.json').rows;
// id -> [k, hp multiplier] picked from ch2power.log (clear gains only).
const PICK = { 'c2-optional-ember-buyers': [8, 1.3], 'ch2-shadow-blackbox': [4, 1.3], 'c2-optional-gray-crate': [8, 1.3],
  'c2-orbit-survey': [4, 1.3], 'c2-orbit-conjunction': [4, 1.3], 'c2-tide-ebbwatch': [8, 1.3] };
const expand = counts => Object.entries(counts).flatMap(([k, n]) => Array(n).fill(k));
const specs = new Map();
for (const seed of [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
  const run = C.create(seed); run.phase = 'won'; if (!W.start(C, run)) continue;
  for (const n of run.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type))) {
    const id = n.encounterId || n.id;
    if (!specs.has(id)) { const rc = JSON.parse(JSON.stringify(run)); rc.current = n.id; rc.phase = 'battle'; try { specs.set(id, C.battleSpec(rc)); } catch {} }
  }
}
const evaluate = (spec, counts, hp, games = 60) => {
  let w = 0, lost = 0;
  for (let i = 1; i <= games; i++) {
    const g = C.enemies.setup(Game, { ...spec, enemyDeck: expand(counts), enemyHp: hp, deck: save.deck, seed: i * 104729, hp: 50, maxHp: 50 }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    const [h, e] = g.p.map(p => Math.max(0, p.hp));
    if (h > 0 && (e === 0 || h > e)) w++;
    lost += 50 - h;
  }
  return { win: w / games, hpLost: lost / games };
};
const changes = [];
for (const [id, [k, hpx]] of Object.entries(PICK)) {
  const enc = rec.find(e => e.id === id), row = power.find(r => r.id === id);
  const cand = row.tried.find(t => t.k === k && t.hpx === hpx);
  const before = evaluate(specs.get(id), enc.counts, enc.hp), after = evaluate(specs.get(id), cand.counts, cand.hp);
  const keep = before.win - after.win >= 0.08;
  console.log(id, enc.name, `现在 ${(before.win * 100).toFixed(0)}%/${before.hpLost.toFixed(1)} → ${(after.win * 100).toFixed(0)}%/${after.hpLost.toFixed(1)}`, keep ? 'ADOPT' : 'skip');
  if (keep) changes.push({ id, enc, cand, before, after });
}
if (write && changes.length) {
  const backup = recPath.replace(/\.json$/, '.before-20261202.json');
  if (!fs.existsSync(backup)) fs.copyFileSync(recPath, backup);
  for (const { enc, cand, before, after } of changes) {
    const removed = Object.entries(enc.counts).map(([k, n]) => [k, n - (cand.counts[k] || 0)]).filter(([, d]) => d > 0);
    const added = Object.entries(cand.counts).map(([k, n]) => [k, n - (enc.counts[k] || 0)]).filter(([, d]) => d > 0);
    enc.counts = cand.counts; const oldHp = enc.hp; enc.hp = cand.hp;
    enc.note = (enc.note ? enc.note + ' ' : '') + `2026-12-02 Claude 加强：换 ${removed.reduce((a, [, d]) => a + d, 0)} 张（移出 ${removed.map(([k, d]) => k + '×' + d).join('、')}；加入 ${added.map(([k, d]) => k + '×' + d).join('、')}），血量 ${oldHp}→${enc.hp}。所有者通关卡组（引擎 AI）60 局胜率 ${(before.win * 100).toFixed(0)}%→${(after.win * 100).toFixed(0)}%。`;
  }
  fs.writeFileSync(recPath, JSON.stringify(rec, null, 2) + '\n');
  console.log('wrote', recPath, 'backup', path.basename(backup), 'changed', changes.length);
}
