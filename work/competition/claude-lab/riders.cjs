// Generic spell rider experiment (in memory, both sides): every non-starter spell gets an extra effect on resolution.
//   RIDER=draw   -> its owner draws a card
//   RIDER=shield -> its owner's hero gains 2 shield (if supported) / heals 2
// Measures card value (starter + 4 copies vs gauntlet) for the given spells.
//   node riders.cjs <rider> [keys|castable]   (parallel)
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const STARTER_KEYS = new Set(['knot', 'spark', 'filament', 'shell', 'pulse', 'mend', 'meshling', 'weaveanchor', 'weaveloom', 'weaveseed']);
if (process.argv[2] === 'worker') {
  const J = require('./judgecore.cjs');
  const { Game, C, W } = J;
  const rider = process.env.RIDER;
  const resolve = Game.prototype.resolve;
  Game.prototype.resolve = function (u, ...rest) {
    const spell = u && u.kind === 'spell' && !STARTER_KEYS.has(u.key) ? { owner: u.owner } : null;
    const r = resolve.call(this, u, ...rest);
    if (spell && this.running && !this.ended) {
      if (rider === 'draw' && this.p[spell.owner].hand.length < this.c.handLimit) this.draw(spell.owner);
      if (rider === 'heal') this.p[spell.owner].hp = Math.min(this.p[spell.owner].maxHp ?? Infinity, this.p[spell.owner].hp + 2);
    }
    return r;
  };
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
  for (const key of process.argv[3].split(',')) console.log(JSON.stringify({ key, base, delta: rate([...STARTER, ...Array(4).fill(key)]) - base }));
} else {
  const cv = require('./cardvalues.json');
  const cast = require('./castprobe.json');
  const rate = Object.fromEntries(cast.map(r => [r.key, r.casts / Math.max(1, r.drawn)]));
  const keys = process.argv[3] && process.argv[3] !== 'castable' ? process.argv[3].split(',') :
    cast.filter(r => !STARTER_KEYS.has(r.key) && rate[r.key] >= 0.5).map(r => r.key);
  const workers = Math.min(30, keys.length), buckets = Array.from({ length: workers }, () => []);
  keys.forEach((k, i) => buckets[i % workers].push(k));
  const out = []; let left = 0;
  for (const b of buckets) {
    left++;
    const child = spawn(process.execPath, [__filename, 'worker', b.join(',')], { cwd: __dirname, env: { ...process.env, RIDER: process.argv[2] } });
    let buf = ''; child.stdout.on('data', x => buf += x); child.stderr.on('data', x => process.stderr.write(x));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left === 0) {
        const before = Object.fromEntries(cv.rows.map(r => [r.key, r.delta]));
        out.sort((a, b) => b.delta - a.delta);
        fs.writeFileSync(path.join(__dirname, 'riders-' + process.argv[2] + '.json'), JSON.stringify(out, null, 1));
        const avg = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
        console.log('rider', process.argv[2], 'cards', out.length, 'base', out[0]?.base, 'avg before', (avg(out.map(r => before[r.key])) * 100).toFixed(1), 'avg after', (avg(out.map(r => r.delta)) * 100).toFixed(1));
        for (const r of out) console.log(r.key, ((before[r.key]) * 100).toFixed(1), '->', (r.delta * 100).toFixed(1));
      }
    });
  }
}
