// Where does the player's HP go against an enemy? Attack damage vs effect damage, and which enemy cards were played.
//   WW_HTML=<build> node magic/dmgprobe.cjs <harvest.json> <name|encounter> [...]
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const J = require('../judgecore.cjs');
const { Game, C, Relics, CARDS } = J;
const rows = JSON.parse(fs.readFileSync(path.resolve(process.argv[2]), 'utf8')).rows;
for (const who of process.argv.slice(3)) {
  const list = rows.filter(r => r.name === who || r.encounter === who);
  let n = 0, atk = 0, eff = 0; const plays = {}, effBy = {};
  for (const r of list) for (const k of [1, 2]) {
    const s = { ...r.spec, hp: r.spec.maxHp, seed: ((r.spec.seed || 1) * 2654435761 + k * 97) >>> 0 };
    const g = C.enemies.setup(Game, s, true);
    if (Relics?.attach) Relics.attach(g, s.relics || []);
    g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
    const damage = g.damage, battleDamage = g.battleDamage, play = g.play, resolveEffect = g.resolveEffect;
    let inBattle = 0, src = null;
    g.battleDamage = function (...a) { inBattle++; try { return battleDamage.apply(this, a); } finally { inBattle--; } };
    g.resolveEffect = function (e) { const prev = src; src = e?.key; try { return resolveEffect.call(this, e); } finally { src = prev; } };
    g.damage = function (t, x, ...rest) {
      const before = t === this.p[0] ? this.p[0].hp : null;
      const out = damage.call(this, t, x, ...rest);
      if (before !== null) { const d = Math.max(0, before - this.p[0].hp); if (inBattle) atk += d; else { eff += d; const k = src ? CARDS[src]?.short || src : '其他'; effBy[k] = (effBy[k] || 0) + d; } }
      return out;
    };
    g.play = function (o, id, ...rest) { const c = o === 1 && this.p[1].hand.find(h => h.id === id); const out = play.call(this, o, id, ...rest); if (out && c) plays[c.key] = (plays[c.key] || 0) + 1; return out; };
    for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
    n++;
  }
  console.log(`== ${who} games ${n}: per game, attack damage ${(atk / n).toFixed(1)}, effect damage ${(eff / n).toFixed(1)}`);
  console.log('   effect damage by source:', Object.entries(effBy).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(' | '));
  console.log('   enemy plays per game:', Object.entries(plays).sort((a, b) => b[1] - a[1]).slice(0, 12).map(([k, v]) => `${CARDS[k].short} ${(v / n).toFixed(1)}`).join(' | '));
}
