// Pack value experiment: measures reward packs as whole units instead of single cards.
//   node packvalue.cjs                 -> harvest real reward packs, evaluate, write packvalues.json
//   node packvalue.cjs harvest a b     -> worker: play campaigns for seeds [a,b) and print offered reward packs
//   node packvalue.cjs eval a b        -> worker: evaluate jobs[a..b) from packjobs.json
// Packs come from the judge's own campaign flow (engine-AI play, v2d routing), so they match what the game offers.
// Each deck plays the cardvalue.cjs gauntlet (184 enemies x 2). Additive prediction = sum of single-card deltas / 4.
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const JOBS = path.join(__dirname, 'packjobs.json');
const mode = process.argv[2];

if (mode === 'harvest') {
  const J = require('./judgecore.cjs');
  const entry = J.loadContestant(path.join(__dirname, 'entry-v2d-base.cjs'));
  const inner = entry.packValue;
  // Harvest only: every battle counts as a win at full HP so the whole route (and chapter two) yields its packs.
  const result = J.C.result;
  J.C.result = (run, win, hp) => result(run, true, run.maxHp);
  for (let seed = Number(process.argv[3]); seed < Number(process.argv[4]); seed++) {
    let cur = null;
    entry.packValue = (cards, pack, run, max) => {
      if (run.phase === 'reward' && cur !== run.current) {
        cur = run.current;
        const n = J.C.node(run.current, run);
        run.packs.forEach((p, slot) => console.log(JSON.stringify({ seed, node: run.current, slot, chapter: n.chapter || 1, faction: n.faction, type: n.type, name: p.name, cards: p.cards })));
      }
      return inner(cards, pack, run, max);
    };
    try { J.campaign(entry, seed); } catch (e) { console.error('seed', seed, e.message); }
  }
} else if (mode === 'eval') {
  const J = require('./judgecore.cjs');
  const { Game, C, W } = J;
  // Same gauntlet and match rules as cardvalue.cjs.
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
  }
  const play = (spec, deck, seed) => {
    const g = C.enemies.setup(Game, { ...spec, deck, seed, hp: spec.maxHp }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    const [hp, e] = g.p.map(p => Math.max(0, p.hp));
    return hp > 0 && (e === 0 || hp > e);
  };
  const jobs = JSON.parse(fs.readFileSync(JOBS, 'utf8')).slice(Number(process.argv[3]), Number(process.argv[4]));
  for (const job of jobs) {
    let w = 0, n = 0;
    try {
      for (const s of specs) for (const k of [1, 2]) { n++; if (play(s, job.deck, ((s.seed || 1) * 2654435761 + k * 97) >>> 0)) w++; }
      console.log(JSON.stringify({ id: job.id, rate: w / n, n }));
    } catch (e) { console.log(JSON.stringify({ id: job.id, error: String(e.message || e).slice(0, 120) })); }
  }
} else {
  const J = require('./judgecore.cjs');
  const CARDS = J.CARDS;
  const cv = require('./' + (process.env.CV_IN || 'cardvalues.json'));
  const single = Object.fromEntries(cv.rows.map(r => [r.key, r.delta / 4]));
  const STARTER = J.C.create(1).deck;
  const t0 = Date.now();
  const runWorkers = (kind, ranges) => new Promise(done => {
    const lines = []; let left = ranges.length;
    for (const [a, b] of ranges) {
      const child = spawn(process.execPath, [__filename, kind, String(a), String(b)], { cwd: __dirname });
      let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
      child.on('close', () => { lines.push(...buf.split('\n').filter(l => l.startsWith('{')).map(l => JSON.parse(l))); if (--left === 0) done(lines); });
    }
  });
  const split = (from, to, parts) => { const r = [], per = Math.ceil((to - from) / parts); for (let a = from; a < to; a += per) r.push([a, Math.min(to, a + per)]); return r; };
  (async () => {
    // 1. Harvest offered reward packs from 60 campaigns.
    const offered = await runWorkers('harvest', split(301, 361, 30));
    console.log('harvested', offered.length, 'offered packs', Math.round((Date.now() - t0) / 1000) + 's');
    // 2. Every distinct designed pack (name + card list), with where it was offered.
    const distinct = {};
    for (const p of offered) {
      const k = p.name + '|' + p.cards.slice().sort().join(',');
      const d = (distinct[k] ??= { name: p.name, cards: p.cards, offers: 0, chapters: new Set(), factions: new Set() });
      d.offers++; d.chapters.add(p.chapter); d.factions.add(p.faction);
    }
    const jobs = [{ id: 'starter', kind: 'starter', deck: STARTER }];
    let rng = 12345; const rand = () => (rng = (rng * 1103515245 + 12345) >>> 0) / 4294967296;
    Object.values(distinct).forEach((d, i) => jobs.push({ id: 'pack:' + i, kind: 'pack', name: d.name, offers: d.offers, chapter: [...d.chapters].join('/'), faction: [...d.factions].join('/'), cards: d.cards, deck: [...STARTER, ...d.cards] }));
    console.log('distinct packs', Object.keys(distinct).length, 'names', new Set(Object.values(distinct).map(d => d.name)).size);
    // 3. Control: 6 cards drawn uniformly from every measured card (no faction pool).
    const all = Object.keys(single);
    for (let i = 0; i < 24; i++) { const cards = Array.from({ length: 6 }, () => all[Math.floor(rand() * all.length)]); jobs.push({ id: 'random:' + i, kind: 'random', cards, deck: [...STARTER, ...cards] }); }
    // 4. Accumulation: starter + the packs of the first k reward nodes along a real route (k = 1..5).
    //    Always the same offer slot (0, 1 or 2), chapter one only.
    const bySeed = {};
    for (const p of offered) (bySeed[p.seed] ??= []).push(p);
    const accumSeeds = Object.keys(bySeed).slice(0, 10);
    for (const seed of accumSeeds) for (const slot of [0, 1, 2]) {
      const nodes = bySeed[seed].filter(p => p.slot === slot && p.chapter === 1);
      let cards = [];
      for (let k = 1; k <= Math.min(5, nodes.length); k++) { cards = [...cards, ...nodes[k - 1].cards]; jobs.push({ id: `accum:${seed}:${slot}:${k}`, kind: 'accum', slot, k, cards, deck: [...STARTER, ...cards] }); }
    }
    for (const j of jobs) j.predicted = (j.cards || []).reduce((a, k) => a + (single[k] ?? 0), 0), j.unmeasured = (j.cards || []).filter(k => single[k] === undefined).length;
    fs.writeFileSync(JOBS, JSON.stringify(jobs));
    console.log('jobs', jobs.length);
    // 5. Evaluate.
    const res = await runWorkers('eval', split(0, jobs.length, 30));
    const byId = Object.fromEntries(res.map(r => [r.id, r]));
    const base = byId.starter.rate;
    const rows = jobs.map(j => ({ ...j, deck: undefined, rate: byId[j.id]?.rate, error: byId[j.id]?.error, delta: byId[j.id]?.rate - base })).filter(r => r.rate !== undefined);
    for (const r of rows) r.synergy = r.delta - r.predicted;
    fs.writeFileSync(path.join(__dirname, process.env.PV_OUT || 'packvalues.json'), JSON.stringify({ starter: base, n: byId.starter.n, offered: offered.length, rows }, null, 1));
    const avg = (xs, f) => xs.length ? xs.reduce((a, x) => a + f(x), 0) / xs.length : NaN;
    const pp = x => (x >= 0 ? '+' : '') + (x * 100).toFixed(1);
    console.log('starter', base, 'sec', Math.round((Date.now() - t0) / 1000));
    for (const kind of ['pack', 'random']) { const xs = rows.filter(r => r.kind === kind); console.log(kind, xs.length, 'delta', pp(avg(xs, r => r.delta)), 'pred', pp(avg(xs, r => r.predicted)), 'syn', pp(avg(xs, r => r.synergy)), 'pos', xs.filter(r => r.delta > 0).length); }
    const g2 = {}; for (const r of rows.filter(r => r.kind === 'pack')) (g2[r.chapter + '|' + r.faction] ??= []).push(r);
    for (const [g, xs] of Object.entries(g2).sort()) console.log(g, xs.length, 'delta', pp(avg(xs, r => r.delta)), 'pred', pp(avg(xs, r => r.predicted)), 'syn', pp(avg(xs, r => r.synergy)));
    for (const slot of [0, 1, 2]) console.log('accum slot', slot, [1, 2, 3, 4, 5].map(k => { const xs = rows.filter(r => r.kind === 'accum' && r.slot === slot && r.k === k); return k + ':' + pp(avg(xs, r => r.delta)) + '(' + xs.length + ')'; }).join(' '));
    const packs = rows.filter(r => r.kind === 'pack').sort((a, b) => b.delta - a.delta);
    console.log('top', packs.slice(0, 10).map(r => r.name + ' ' + pp(r.delta)).join(' | '));
    console.log('bottom', packs.slice(-10).map(r => r.name + ' ' + pp(r.delta)).join(' | '));
  })();
}
