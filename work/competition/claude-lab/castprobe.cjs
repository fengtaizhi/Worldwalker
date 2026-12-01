// How often does the engine AI actually play each spell? Starter + 4 copies, 48 gauntlet games per card.
//   node castprobe.cjs               -> all spells in parallel, writes castprobe.json
//   node castprobe.cjs worker k,k    -> worker
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
if (process.argv[2] === 'worker') {
  const J = require('./judgecore.cjs');
  const { Game, C, W } = J;
  const STARTER = C.create(1).deck;
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
  }
  for (const key of process.argv[3].split(',')) {
    let games = 0, casts = 0, drawn = 0, gamesWithCast = 0;
    for (const s of specs) {
      const g = C.enemies.setup(Game, { ...s, deck: [...STARTER, ...Array(4).fill(key)], seed: (s.seed || 1) * 2654435761 >>> 0, hp: s.maxHp }, true);
      g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
      const play = g.play; let mine = 0;
      g.play = function (o, id, ...rest) {
        const card = o === 0 && this.p[0].hand.find(h => h.id === id);
        const r = play.call(this, o, id, ...rest);
        if (card && card.key === key && !this.p[0].hand.some(h => h.id === id)) mine++;
        return r;
      };
      const seen = new Set();
      for (let t = 0; t < 6400 && !g.ended; t++) { g.tick(.05); for (const h of g.p[0].hand) if (h.key === key) seen.add(h.id); }
      games++; casts += mine; drawn += seen.size; if (mine) gamesWithCast++;
    }
    console.log(JSON.stringify({ key, games, drawn, casts, gamesWithCast }));
  }
} else {
  const J = require('./judgecore.cjs');
  const cv = require('./cardvalues.json');
  const keys = cv.rows.map(r => r.key).filter(k => J.CARDS[k]?.kind !== 'unit');
  const workers = 30, buckets = Array.from({ length: workers }, () => []);
  keys.forEach((k, i) => buckets[i % workers].push(k));
  const out = []; let left = 0;
  for (const b of buckets.filter(b => b.length)) {
    left++;
    const child = spawn(process.execPath, [__filename, 'worker', b.join(',')], { cwd: __dirname });
    let buf = ''; child.stdout.on('data', x => buf += x); child.stderr.on('data', x => process.stderr.write(x));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left === 0) {
        const val = Object.fromEntries(cv.rows.map(r => [r.key, r.delta]));
        out.sort((a, b) => a.casts / Math.max(1, a.drawn) - b.casts / Math.max(1, b.drawn));
        fs.writeFileSync(path.join(__dirname, 'castprobe.json'), JSON.stringify(out, null, 1));
        for (const r of out) console.log(r.key, J.CARDS[r.key].short, 'value', (val[r.key] * 100).toFixed(1), 'drawn', r.drawn, 'cast', r.casts, 'rate', (r.casts / Math.max(1, r.drawn)).toFixed(2));
      }
    });
  }
}
