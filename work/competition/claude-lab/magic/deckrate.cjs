// Win rate of whole decks on the cardvalue gauntlet (184 enemies x 2 seeds), one process per deck (2026-11-29).
//   WW_HTML=<build> [WW_SRC_PATCH=...] node magic/deckrate.cjs <decks.json> [out.json]
// decks.json: { "<label>": { "packs": [[6 keys], ...], "extra": [keys] } }  -- each deck is starter + packs + extra.
// Also reports average effect damage to the enemy hero per game and per-card casts per game for tide cards.
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { Game, C, W, CARDS } = J;
  const spec = JSON.parse(process.argv[4]);
  const deck = [...C.create(1).deck, ...spec.packs.flat(), ...(spec.extra || [])];
  for (const k of deck) if (!CARDS[k]) throw Error('unknown card ' + k);
  const specs = [];
  for (let seed = 1; seed <= 12; seed++) {
    const run = C.create(seed);
    const pick = (r, list) => { for (const n of list) { const rc = JSON.parse(JSON.stringify(r)); rc.current = n.id; rc.phase = 'battle'; try { specs.push(C.battleSpec(rc)); } catch {} } };
    pick(run, run.nodes.filter(n => ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 6) === 0).slice(0, 6));
    const rc = JSON.parse(JSON.stringify(run)); rc.phase = 'won';
    if (W.start(C, rc)) pick(rc, rc.nodes.filter(n => (n.chapter || 1) === 2 && ['battle', 'elite', 'boss'].includes(n.type)).filter((_, i, a) => i % Math.ceil(a.length / 10) === 0).slice(0, 10));
  }
  let w = 0, n = 0, burn = 0, hpLeft = 0; const casts = {};
  for (const s of specs) for (const k of [1, 2]) {
    const g = C.enemies.setup(Game, { ...s, deck, seed: ((s.seed || 1) * 2654435761 + k * 97) >>> 0, hp: s.maxHp }, true);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    const play = g.play, damage = g.damage;
    g.play = function (o, id, ...rest) {
      const card = o === 0 && this.p[0].hand.find(h => h.id === id);
      const r = play.call(this, o, id, ...rest);
      if (card && !this.p[0].hand.some(h => h.id === id)) casts[card.key] = (casts[card.key] || 0) + 1;
      return r;
    };
    g.damage = function (t, x, ...rest) {
      const before = t === this.p[1] ? this.p[1].hp : null;
      const r = damage.call(this, t, x, ...rest);
      if (before !== null) burn += Math.max(0, before - this.p[1].hp);
      return r;
    };
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    const [hp, e] = g.p.map(p => Math.max(0, p.hp));
    n++; if (hp > 0 && (e === 0 || hp > e)) { w++; hpLeft += hp; }
  }
  const tideCasts = Object.fromEntries(Object.entries(casts).filter(([k]) => CARDS[k].faction === 'tide').map(([k, v]) => [CARDS[k].short, +(v / n).toFixed(2)]));
  console.log(JSON.stringify({ label: process.argv[3], deck: deck.length, n, rate: w / n, burnPerGame: +(burn / n).toFixed(2), hpLeftOnWin: +(hpLeft / Math.max(1, w)).toFixed(1), tideCasts }));
} else {
  const decks = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8').replace(/^﻿/, ''));
  const out = []; let left = Object.keys(decks).length;
  for (const [label, spec] of Object.entries(decks)) {
    const child = spawn(process.execPath, [__filename, 'worker', label, JSON.stringify(spec)], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left) return;
      const order = Object.keys(decks); out.sort((a, b) => order.indexOf(a.label) - order.indexOf(b.label));
      if (process.argv[3]) fs.writeFileSync(path.resolve(process.argv[3]), JSON.stringify({ build: process.env.WW_HTML, patch: process.env.WW_SRC_PATCH || null, rows: out }, null, 1));
      for (const r of out) console.log(r.label.padEnd(22), 'cards', r.deck, 'win', (100 * r.rate).toFixed(1).padStart(5) + '%', 'burn/game', String(r.burnPerGame).padStart(5), 'hp on win', r.hpLeftOnWin);
    });
  }
}
