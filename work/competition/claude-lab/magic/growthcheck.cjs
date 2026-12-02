// Enemy difficulty against a GROWN player deck (2026-11-29).
// 1. Harvest: play the judge's campaign flow with Claude's own entry (entry-v2d-base: routing, pack choice, relics,
//    camps); every battle counts as a full-HP win so the run reaches the end of chapter two. At each battle the
//    battle spec (player deck, relics, HP, enemy deck) is captured.
// 2. Evaluate: replay every captured battle at full HP, two battle seeds, engine AI on both sides.
// Output rows per battle: chapter, node depth, battle index, node type, enemy name, player deck size, wins.
//   WW_HTML=<build> node magic/growthcheck.cjs <out.json> [seeds=20]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { Game, C, Relics } = J;
  const seed = Number(process.argv[3]);
  const entry = J.loadContestant(path.join(__dirname, '..', 'entry-v2d-base.cjs'));
  // ENEMY_OVERRIDE=<json>: { "profiles": { "<faction>": { "<enemy name>": {counts} } }, "opening": { "<faction>": {counts} } }
  // Same effect as editing work/adventure/enemies.js: profile counts replace the named deck; opening counts replace the
  // depth-0 opening deck of that faction.
  if (process.env.ENEMY_OVERRIDE) {
    const o = JSON.parse(fs.readFileSync(path.resolve(process.env.ENEMY_OVERRIDE), 'utf8').replace(/^﻿/, ''));
    for (const [faction, decks] of Object.entries(o.profiles || {})) for (const [name, counts] of Object.entries(decks)) {
      const p = C.enemies.profiles[faction].find(p => p[0] === name);
      if (!p) throw Error('no enemy ' + faction + ' ' + name);
      p[3] = counts;
    }
    const get0 = C.enemies.get, flat = c => Object.entries(c).flatMap(([k, n]) => Array(n).fill(k));
    C.enemies.get = n => {
      const d = get0(n);
      if ((n.depth === 0 || n.id === 'ash') && n.type === 'battle' && o.opening?.[n.faction]) return { ...d, deck: flat(o.opening[n.faction]) };
      return d;
    };
    for (const deck of [...Object.values(o.opening || {}), ...Object.values(o.profiles || {}).flatMap(Object.values)]) {
      const size = Object.values(deck).reduce((a, b) => a + b, 0);
      if (size !== 30) throw Error('override deck must have 30 cards, got ' + size);
      for (const k of Object.keys(deck)) if (!J.CARDS[k]) throw Error('unknown card ' + k);
    }
  }
  const captured = [];
  const spec0 = C.battleSpec, result0 = C.result;
  let index = 0;
  const openingHp = process.env.ENEMY_OVERRIDE ? JSON.parse(fs.readFileSync(path.resolve(process.env.ENEMY_OVERRIDE), 'utf8').replace(/^﻿/, '')).openingHp : null;
  C.battleSpec = function (run, ...rest) {
    const s = spec0.call(this, run, ...rest);
    const n = C.node(run.current, run);
    const opening = (n.depth === 0 || n.id === 'ash') && n.type === 'battle';
    if (opening && openingHp) s.enemyHp = openingHp; // "openingHp": enemy hero HP of the depth-0 battle
    captured.push({ chapter: run.chapter || n.chapter || 1, depth: n.depth, index: ++index, type: n.type, name: opening ? '开局:' + n.faction : n.name, faction: n.faction, encounter: n.encounterId || n.id, deckSize: run.deck.length, relics: (run.relics || []).length, spec: JSON.parse(JSON.stringify(s)) });
    return s;
  };
  C.result = (run, win, hp) => result0(run, true, run.maxHp);
  try { J.campaign(entry, seed); } catch (e) { console.error('seed', seed, e.message); }
  C.battleSpec = spec0; C.result = result0;
  // HARVEST_ONLY=1: print the captured battles (with specs) instead of evaluating them; used by magic/tune.cjs.
  if (process.env.HARVEST_ONLY) {
    console.log(JSON.stringify(captured.map(c => ({ seed, ...c }))));
    process.exit(0);
  }
  const out = [];
  for (const c of captured) {
    // cost = expected HP loss: a won game costs maxHp - hp left, a lost game costs maxHp (the run ends).
    let wins = 0, hpLeft = 0, cost = 0;
    const seeds = c.name.startsWith('开局:') ? [1, 2, 3, 4, 5, 6] : [1, 2];
    for (const k of seeds) {
      const s = { ...c.spec, hp: c.spec.maxHp, seed: ((c.spec.seed || 1) * 2654435761 + k * 97) >>> 0 };
      const g = C.enemies.setup(Game, s, true);
      if (Relics?.attach) Relics.attach(g, s.relics || []);
      g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
      for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
      const [hp, e] = g.p.map(p => Math.max(0, p.hp));
      const won = hp > 0 && (e === 0 || hp > e);
      if (won) wins++;
      hpLeft += hp;
      cost += won ? s.maxHp - hp : s.maxHp;
    }
    const { spec, ...meta } = c;
    out.push({ seed, ...meta, wins, games: seeds.length, hpLeft, cost, maxHp: c.spec.maxHp });
  }
  console.log(JSON.stringify(out));
} else {
  const seeds = Number(process.argv[3] || 20), rows = []; let left = seeds;
  for (let s = 1; s <= seeds; s++) {
    const child = spawn(process.execPath, [__filename, 'worker', String(s)], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('[')) rows.push(...JSON.parse(l));
      if (--left) return;
      fs.writeFileSync(path.resolve(process.argv[2]), JSON.stringify({ build: process.env.WW_HTML, rows }, null, process.env.HARVEST_ONLY ? 0 : 1));
      if (process.env.HARVEST_ONLY) { console.log('harvested battles', rows.length); return; }
      const by = {};
      for (const r of rows) { const k = r.chapter + '章 第' + String(r.index).padStart(2, '0') + '战'; const g = (by[k] ??= [0, 0, 0]); g[0] += r.wins; g[1] += r.games; g[2] += r.deckSize; }
      console.log('battles', rows.length);
      for (const [k, [w, n, d]] of Object.entries(by).sort()) console.log(k, 'win', (100 * w / n).toFixed(0).padStart(3) + '%', 'n', n, 'avg deck', (d / (n / 2)).toFixed(0));
    });
  }
}
