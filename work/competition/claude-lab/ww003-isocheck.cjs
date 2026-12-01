// Checks the WW-003 isolation hook on the full-buff build: which side's buffed units get original stats.
//   WW_HTML=<new build> ISO=<enemy|player|none> node ww003-isocheck.cjs
'use strict';
const J = require('./judgecore.cjs');
const { isolate } = require('./ww003.cjs');
const { Game, C } = J;
const BUFF = require('../../desktop-dev/full-buff-20261128.json').cards;
const keys = ['tidepicker', 'imp', 'companionstar', 'guard', 'bulwark'];
const run = C.create(3);
const rc = JSON.parse(JSON.stringify(run)); rc.current = run.nodes.find(n => n.type === 'battle').id; rc.phase = 'battle';
const spec = C.battleSpec(rc);
const deck = [...C.create(1).deck.slice(0, 10), ...keys.flatMap(k => [k, k, k, k])];
const g = C.enemies.setup(Game, { ...spec, deck, enemyDeck: deck, seed: 9, hp: spec.maxHp }, true);
g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
const iso = isolate(g), seen = new Set(), rows = [];
for (let t = 0; t < 4000 && !g.ended; t++) {
  iso(); g.tick(.05);
  for (const o of [0, 1]) for (const u of g.p[o].board) if (u?.kind === 'unit' && BUFF[u.key] && !seen.has(u.id)) {
    // Read after the next iso() pass so the patch has been applied.
    seen.add(u.id); rows.push({ o, u });
  }
}
for (const { o, u } of rows.slice(0, 12)) console.log('owner', o, u.key, 'atk', u.atk, 'maxHp', u.maxHp, 'buffed', JSON.stringify(BUFF[u.key]));
console.log('ISO', process.env.ISO, 'html', J.env.htmlHash.slice(0, 8));
