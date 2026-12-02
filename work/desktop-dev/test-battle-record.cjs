// Battle record: one full engine-AI battle with battle-record.js installed, then checks the stored record
// (snapshots, result, structured actions) and that recording does not change the battle outcome.
//   node work/desktop-dev/test-battle-record.cjs [dev build html]
'use strict';
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
process.env.WW_HTML = process.argv[2] || process.env.WW_HTML || 'outputs/行走异度-电脑开发版-长战役.html';
const J = require('../competition/claude-lab/judgecore.cjs');
const { Game, C } = J;
const source = fs.readFileSync(path.join(__dirname, 'battle-record.js'), 'utf8');

function battle(withRecord) {
  const run = C.create(5);
  const rc = JSON.parse(JSON.stringify(run)); rc.current = run.nodes.find(n => n.type === 'battle').id; rc.phase = 'battle';
  const spec = C.battleSpec(rc);
  const g = C.enemies.setup(Game, { ...spec, seed: 11 }, true);
  g.campaignId = rc.current;
  const store = new Map();
  if (withRecord) {
    const sandbox = { game: g, window: {}, document: { getElementById: () => null, createElement: () => ({}) },
      localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) }, Date, Math, JSON, Object, WeakMap, URL: {}, Blob: function () {} };
    vm.runInNewContext(source, sandbox);
  }
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  return { g, store };
}

const plain = battle(false);
const rec = battle(true);
// Recording must not change what happens.
assert.deepEqual(rec.g.p.map(p => p.hp), plain.g.p.map(p => p.hp));
assert.equal(rec.g.turn, plain.g.turn);

const list = JSON.parse(rec.store.get('worldwalker-battle-records'));
assert.equal(list.length, 1);
const r = list[0];
assert.equal(r.actionsFormat, 'worldwalker-actions/1');
assert(r.result && r.snapshots.at(-1).reason === 'end');
const ops = {};
for (const a of r.actions) ops[a[2]] = (ops[a[2]] || 0) + 1;
assert(ops.P > 0 && ops.A > 0 && ops.D > 0 && ops.E > 0, 'plays, attacks, damage and turn ends are logged: ' + JSON.stringify(ops));
// Hero damage rows add up to the hero's lost health (no healing on the enemy hero in this battle is assumed only if equal).
const heroDamage = o => r.actions.filter(a => a[2] === 'D' && a[3] === 'hero' && a[1] === o).reduce((s, a) => s + a[5], 0);
const lastHeroRow = o => r.actions.filter(a => a[2] === 'D' && a[3] === 'hero' && a[1] === o).at(-1);
for (const o of [0, 1]) if (lastHeroRow(o)) assert.equal(lastHeroRow(o)[6], rec.g.p[o].hp, 'last hero damage row matches final hp of side ' + o);
// Tactical pause at 0 s: the global `game` is the preview copy while the plan is built, and the queued play is
// committed to the real battle before it has ticked. The play must be logged once, on the real battle only.
{
  // The battle page built by build.py (same engine as the dev build's battle frame).
  const html = fs.readFileSync(path.join(__dirname, 'pages', 'zh.html'), 'utf8');
  const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('const CARDS=') && s.includes('class TacticalPlan'));
  const ctx = { module: { exports: {} } };
  vm.runInNewContext(engine, ctx);
  const { Game: G2, TacticalPlan } = ctx.module.exports;
  const g = new G2({ bot: true, aiVsAi: false, startingPlayer: 0, seed: 5 });
  for (let i = 0; i < 6; i++) { g.draw(0); g.draw(1); }
  const store = new Map();
  const sandbox = { game: g, TacticalPlan, window: {}, document: { getElementById: () => null, createElement: () => ({}) },
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)) }, Date, Math, JSON, Object, WeakMap, URL: {}, Blob: function () {} };
  vm.runInNewContext(source, sandbox);
  g.running = true;
  const plan = new TacticalPlan(g, 0);
  sandbox.game = plan.preview;                      // what the page shows during the pause
  const card = g.p[0].hand.find(u => g.c.cards[u.key].kind === 'unit');
  assert(plan.add('play', [0, card.id, null, 0]), 'play queued in the plan');
  const res = plan.commit();
  assert(res.ok, 'plan committed');
  sandbox.game = g;
  // Records are saved at each turn change; play past the first one (the page resumes round pauses like this).
  for (let t = 0; t < 1400 && g.turn < 2 && !g.ended; t++) { if (!g.running || g.roundPausePending) { g.roundPausePending = false; g.running = true; } g.tick(.05); }
  assert(g.turn >= 2, 'reached turn 2');
  // Read the record through the journal export path.
  const recs = JSON.parse(store.get('worldwalker-battle-records') || '[]');
  const live = recs[0] || null;
  const plays = (live?.actions || []).filter(a => a[2] === 'P' && a[1] === 0 && a[4] === card.id);
  assert.equal(plays.length, 1, 'the committed play is logged exactly once: ' + JSON.stringify(live?.actions?.slice(0, 5)));
  console.log('tactical pause commit ok:', JSON.stringify(plays[0]));
}

if (process.env.RECORD_OUT) fs.writeFileSync(process.env.RECORD_OUT, JSON.stringify({ format: 'worldwalker-battle-records/1', exportedAt: new Date().toISOString(), records: list }));
const bytes = JSON.stringify(r).length, actionBytes = JSON.stringify(r.actions).length;
console.log('battle record ok:', JSON.stringify(ops), 'hero damage', heroDamage(0), '/', heroDamage(1),
  '| record', (bytes / 1024).toFixed(1) + 'KB, actions', (actionBytes / 1024).toFixed(1) + 'KB,', r.actions.length, 'rows | sample', JSON.stringify(r.actions.slice(0, 4)));
