// Card value experiment: starter deck + 4 copies of one card vs a gauntlet of chapter-one and chapter-two
// enemies (engine AI on both sides). The win-rate change against the plain starter deck is the card's value.
//   node cardvalue.cjs            -> runs all cards in parallel, writes cardvalues.json
//   node cardvalue.cjs worker a b -> evaluates cards[a..b) and prints JSON lines
'use strict';
const path = require('node:path');
const fs = require('node:fs');
const { spawn } = require('node:child_process');
const J = require('./judgecore.cjs');
const { Game, C, W, CARDS } = J;

const STARTER = C.create(1).deck;
const COPIES = 4;

function gauntlet() {
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
  }
  return specs;
}
function play(spec, deck, seed) {
  const g = C.enemies.setup(Game, { ...spec, deck, seed, hp: spec.maxHp }, true);
  g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
  for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
  const [hp, e] = g.p.map(p => Math.max(0, p.hp));
  return hp > 0 && (e === 0 || hp > e);
}
function rate(specs, deck) {
  let w = 0, n = 0;
  for (const s of specs) for (const k of [1, 2]) { n++; if (play(s, deck, ((s.seed || 1) * 2654435761 + k * 97) >>> 0)) w++; }
  return w / n;
}

if (process.argv[2] === 'worker') {
  const specs = gauntlet();
  const keys = ['__starter__', ...Object.keys(CARDS)].slice(Number(process.argv[3]), Number(process.argv[4]));
  for (const key of keys) {
    let deck = STARTER;
    if (key !== '__starter__') {
      if (!CARDS[key] || CARDS[key].unique) { console.log(JSON.stringify({ key, skip: true })); continue; }
      deck = [...STARTER, ...Array(COPIES).fill(key)];
    }
    try { console.log(JSON.stringify({ key, rate: rate(specs, deck), n: specs.length * 2 })); }
    catch (e) { console.log(JSON.stringify({ key, error: String(e.message || e).slice(0, 120) })); }
  }
} else {
  const total = Object.keys(CARDS).length + 1, workers = 30, per = Math.ceil(total / workers);
  const out = {}; let running = 0;
  const t = Date.now();
  for (let a = 0; a < total; a += per) {
    running++;
    const child = spawn(process.execPath, [__filename, 'worker', String(a), String(Math.min(total, a + per))], { cwd: __dirname });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const line of buf.split('\n')) if (line.startsWith('{')) { const r = JSON.parse(line); out[r.key] = r; }
      if (--running === 0) {
        const base = out.__starter__?.rate;
        const rows = Object.values(out).filter(r => r.rate !== undefined && r.key !== '__starter__').map(r => ({ key: r.key, name: CARDS[r.key]?.short, rate: r.rate, delta: +(r.rate - base).toFixed(4) })).sort((x, y) => y.delta - x.delta);
        fs.writeFileSync(path.join(__dirname, process.env.CV_OUT || 'cardvalues.json'), JSON.stringify({ starter: base, n: out.__starter__?.n, rows, skipped: Object.values(out).filter(r => r.skip || r.error) }, null, 1));
        console.log('starter', base, 'cards', rows.length, 'sec', Math.round((Date.now() - t) / 1000));
        console.log('top', rows.slice(0, 15).map(r => r.name + ' ' + r.delta).join(' | '));
        console.log('bottom', rows.slice(-10).map(r => r.name + ' ' + r.delta).join(' | '));
      }
    });
  }
}
