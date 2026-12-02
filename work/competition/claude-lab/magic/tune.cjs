// Enemy tuner (2026-11-29): replay harvested battles (growthcheck HARVEST_ONLY) with a different enemy deck and/or HP.
//   WW_HTML=<build> node magic/tune.cjs <harvest.json> <variants.json> <out.json> [games per battle=4]
// variants.json: [{ "label": "...", "chapter": 1, "type": "boss", "name": "余烬主祭", "hp": 50, "deck": {counts} }, ...]
//   chapter/type/name select the harvested battles (name = node enemy name, or '开局:<faction>'); hp and deck are optional.
// Result per variant: battles, games, win rate, expected HP loss (lost game = full HP).
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { spawn } = require('node:child_process');
const [harvestFile, variantsFile, outFile] = process.argv.slice(process.argv[2] === 'worker' ? 3 : 2);
const GAMES = Number(process.argv[process.argv[2] === 'worker' ? 7 : 5] || 4);
// Select by chapter + (encounter id for chapter two, enemy name otherwise; type is optional for encounters).
const pick = (rows, v) => rows.filter(r => r.chapter === v.chapter && (v.encounter ? r.encounter === v.encounter : r.type === v.type && r.name === v.name));
if (process.argv[2] === 'worker') {
  const J = require('../judgecore.cjs');
  const { Game, C, Relics } = J;
  const rows = JSON.parse(fs.readFileSync(path.resolve(harvestFile), 'utf8')).rows;
  const variants = JSON.parse(fs.readFileSync(path.resolve(variantsFile), 'utf8'));
  const [a, b] = process.argv.slice(6, 7)[0].split(',').map(Number);
  const flat = c => Object.entries(c).flatMap(([k, n]) => Array(n).fill(k));
  for (const v of variants.slice(a, b)) {
    let wins = 0, games = 0, cost = 0;
    const battles = pick(rows, v);
    for (const r of battles) for (let k = 1; k <= GAMES; k++) {
      const s = { ...r.spec, hp: r.spec.maxHp, seed: ((r.spec.seed || 1) * 2654435761 + k * 97) >>> 0 };
      if (v.hp) s.enemyHp = v.hp;
      if (v.deck) s.enemyDeck = flat(v.deck);
      if (v.scout !== undefined) { if (v.scout) s.scout = v.scout; else delete s.scout; }
      const g = C.enemies.setup(Game, s, true);
      if (Relics?.attach) Relics.attach(g, s.relics || []);
      g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
      for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
      const [hp, e] = g.p.map(p => Math.max(0, p.hp));
      const won = hp > 0 && (e === 0 || hp > e);
      games++; if (won) wins++;
      cost += won ? s.maxHp - hp : s.maxHp;
    }
    console.log(JSON.stringify({ ...v, deck: v.deck ? 'custom' : undefined, battles: battles.length, games, win: games ? wins / games : null, cost: games ? cost / games : null }));
  }
} else {
  const variants = JSON.parse(fs.readFileSync(path.resolve(variantsFile), 'utf8'));
  const workers = Math.min(30, variants.length), per = Math.ceil(variants.length / workers), out = []; let left = 0;
  for (let a = 0; a < variants.length; a += per) {
    left++;
    const child = spawn(process.execPath, [__filename, 'worker', harvestFile, variantsFile, outFile, `${a},${Math.min(variants.length, a + per)}`, String(GAMES)], { cwd: path.join(__dirname, '..'), env: process.env });
    let buf = ''; child.stdout.on('data', d => buf += d); child.stderr.on('data', d => process.stderr.write(d));
    child.on('close', () => {
      for (const l of buf.split('\n')) if (l.startsWith('{')) out.push(JSON.parse(l));
      if (--left) return;
      fs.writeFileSync(path.resolve(outFile), JSON.stringify(out, null, 1));
      for (const r of out) console.log(`${r.label.padEnd(34)} battles ${String(r.battles).padStart(3)} win ${String(Math.round(100 * r.win)).padStart(3)}% cost ${r.cost?.toFixed(1)}`);
    });
  }
}
