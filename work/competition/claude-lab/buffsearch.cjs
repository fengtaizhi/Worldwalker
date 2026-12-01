// Full-buff search: for every non-starter card below the target, find the smallest generic buff
// (units: attack/health/deploy, spells: deploy/duration) that lifts its card value to the target.
// Same gauntlet and value definition as cardvalue.cjs (starter + 4 copies vs 184 enemies x 2).
//   node buffsearch.cjs [target=0.03]      -> parallel run, writes buffsearch.json
//   node buffsearch.cjs worker k1,k2,...   -> worker
// Buffs are applied to the shared CARDS table in memory, so enemies holding the card get it too (as in the game).
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const STARTER_KEYS = new Set(['knot', 'spark', 'filament', 'shell', 'pulse', 'mend', 'meshling', 'weaveanchor', 'weaveloom', 'weaveseed']);
const TARGET = Number(process.env.BUFF_TARGET || (process.argv[2] !== 'worker' && process.argv[2]) || 0.03);
const ONLY = process.env.BUFF_ONLY; // 'unit' or 'spell' to limit the run

const UNIT_LADDER = [[0, 1, 0], [1, 0, 0], [1, 1, 0], [1, 2, 0], [2, 2, 0], [2, 3, 0], [2, 3, -1], [3, 3, -1], [3, 4, -2], [4, 4, -2], [4, 5, -3], [5, 5, -3]];
const SPELL_LADDER = [[-1, 1], [-2, 1], [-2, 1.5], [-3, 1.5], [-4, 1.5], [-4, 2], [-5, 2], [-6, 2], [-8, 2.5]];

function ladder(d) {
  if (d.kind === 'unit') return UNIT_LADDER.map(([a, h, dp]) => ({ atk: d.atk + a, hp: d.hp + h, deploy: Math.max(1, d.deploy + dp) }));
  return SPELL_LADDER.map(([dp, m]) => {
    const s = { deploy: Math.max(1, d.deploy + dp) };
    if (d.duration) s.duration = Math.round(d.duration * m);
    return s;
  });
}
const describe = (d, s) => Object.entries(s).filter(([k, v]) => d[k] !== v).map(([k, v]) => `${k} ${d[k]}→${v}`).join(', ');

if (process.argv[2] === 'worker') {
  const J = require('./judgecore.cjs');
  const { Game, C, W, CARDS } = J;
  const STARTER = C.create(1).deck;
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
  const rate = deck => { let w = 0, n = 0; for (const s of specs) for (const k of [1, 2]) { n++; if (play(s, deck, ((s.seed || 1) * 2654435761 + k * 97) >>> 0)) w++; } return w / n; };
  const base = rate(STARTER);
  for (const key of process.argv[3].split(',')) {
    const d = CARDS[key], orig = { ...d };
    const steps = ladder(orig);
    const tried = [];
    const value = i => {
      Object.assign(d, steps[i]);
      const v = rate([...STARTER, ...Array(4).fill(key)]) - base;
      Object.assign(d, orig);
      tried.push({ step: i + 1, delta: +v.toFixed(4) });
      return v;
    };
    let found = -1;
    try {
      // Smallest step reaching the target, assuming value grows with the step (binary search).
      let lo = 0, hi = steps.length - 1;
      if (process.env.BUFF_SCAN) {
        // Linear scan for cards whose value is not monotone in the step: first step reaching the target, else the best.
        let bestV = -Infinity, bestI = 0;
        for (let i = 0; i < steps.length; i++) { const v = value(i); if (v > bestV) { bestV = v; bestI = i; } if (v >= TARGET) { found = i; break; } }
        const pick = found >= 0 ? found : bestI;
        console.log(JSON.stringify({ key, reached: found >= 0, step: pick + 1, of: steps.length, stats: steps[pick], change: describe(orig, steps[pick]), delta: tried[pick].delta, base, tried }));
        continue;
      }
      if (value(hi) >= TARGET) {
        found = hi;
        while (lo < hi) { const mid = (lo + hi) >> 1; if (value(mid) >= TARGET) { hi = mid; found = mid; } else lo = mid + 1; }
        found = lo;
      }
      const best = found >= 0 ? found : steps.length - 1;
      const at = tried.find(t => t.step === best + 1);
      console.log(JSON.stringify({ key, reached: found >= 0, step: best + 1, of: steps.length, stats: steps[best], change: describe(orig, steps[best]), delta: at ? at.delta : null, base, tried }));
    } catch (e) { Object.assign(d, orig); console.log(JSON.stringify({ key, error: String(e.message || e).slice(0, 160) })); }
  }
} else {
  const J = require('./judgecore.cjs');
  const cv = require('./cardvalues.json');
  const keysOnly = process.env.BUFF_KEYS && new Set(process.env.BUFF_KEYS.split(','));
  const rows = cv.rows.filter(r => (!keysOnly || keysOnly.has(r.key)) && !STARTER_KEYS.has(r.key) && r.delta < TARGET && J.CARDS[r.key] && (!ONLY || J.CARDS[r.key].kind === ONLY));
  const workers = 30, buckets = Array.from({ length: workers }, () => []);
  rows.forEach((r, i) => buckets[i % workers].push(r.key));
  console.log('cards to buff', rows.length, 'target', TARGET);
  const out = []; let left = 0; const t = Date.now();
  for (const b of buckets.filter(b => b.length)) {
    left++;
    const child = spawn(process.execPath, [__filename, 'worker', b.join(',')], { cwd: __dirname, env: { ...process.env, BUFF_TARGET: String(TARGET) } });
    let buf = ''; child.stdout.on('data', x => buf += x); child.stderr.on('data', x => process.stderr.write(x));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left === 0) {
        const before = Object.fromEntries(cv.rows.map(r => [r.key, r.delta]));
        for (const r of out) r.before = before[r.key];
        out.sort((a, b) => (a.before ?? 0) - (b.before ?? 0));
        fs.writeFileSync(path.join(__dirname, process.env.BUFF_OUT || 'buffsearch.json'), JSON.stringify({ target: TARGET, at: new Date().toISOString(), rows: out }, null, 1));
        const ok = out.filter(r => r.reached).length;
        console.log('done', out.length, 'reached', ok, 'not reached', out.length - ok, 'errors', out.filter(r => r.error).length, 'sec', Math.round((Date.now() - t) / 1000));
        for (const r of out) console.log(r.key, J.CARDS[r.key]?.short, r.error || `${(r.before * 100).toFixed(1)} -> ${(r.delta * 100).toFixed(1)} step ${r.step}/${r.of} ${r.reached ? '' : 'NOT REACHED '}${r.change}`);
      }
    });
  }
}
