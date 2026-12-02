// AI cast rate of low-cast spells inside their own fixed packs (2026-11-29).
// castprobe.cjs used starter + 4 copies, where combo spells have no partners. Here each spell is tested in
// starter + every fixed pack that contains it, topped up to three packs with other packs of the same pack file.
//   WW_HTML=<build> node magic/packcast.cjs            -> magic/packcast.json
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const FILES = ['ember', 'orbit', 'shadow-arms', 'snowline', 'tide', 'weave-neutral'];
const PACKS = FILES.flatMap(f => require(`../../../fixed-packs-${f}.json`).map(p => ({ ...p, file: f })));
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { Game, C, W, CARDS } = J;
  const key = process.argv[3];
  const own = PACKS.filter(p => p.cards.includes(key));
  const extra = PACKS.filter(p => !own.includes(p) && own.some(o => o.file === p.file)).slice(0, Math.max(0, 3 - own.length));
  const used = [...own, ...extra];
  const deck = [...C.create(1).deck, ...used.flatMap(p => p.cards)].filter(k => CARDS[k]);
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 2) === 0).slice(0, 2));
  }
  let games = 0, drawn = 0, casts = 0, gamesWithCast = 0;
  for (const s of specs) for (const k of [1, 2]) {
    const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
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
  console.log(JSON.stringify({ key, name: CARDS[key].short, packs: used.map(p => p.name), ownPacks: own.length, deck: deck.length, games, drawn, casts, gamesWithCast }));
} else {
  const old = require('../castprobe.json').filter(r => r.casts / Math.max(1, r.drawn) < 0.25).map(r => r.key);
  const out = []; let left = old.length;
  for (const key of old) {
    const child = spawn(process.execPath, [__filename, 'worker', key], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left) return;
      out.sort((a, b) => a.casts / Math.max(1, a.drawn) - b.casts / Math.max(1, b.drawn));
      fs.writeFileSync(path.join(__dirname, 'packcast.json'), JSON.stringify(out, null, 1));
      for (const r of out) console.log(r.name.padEnd(9), 'own packs', r.ownPacks, 'drawn', String(r.drawn).padStart(3), 'cast', String(r.casts).padStart(3), 'rate', (r.casts / Math.max(1, r.drawn)).toFixed(2), '|', r.packs.join(' / '));
    });
  }
}
