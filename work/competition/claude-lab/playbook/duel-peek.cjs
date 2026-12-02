// Print the start of one duel's engine log (diagnostics).  node duel-peek.cjs <comma deck mine> <comma deck theirs> [seed]
'use strict';
const J = require('../judgecore.cjs');
const [mineS, theirsS, seedS] = process.argv.slice(2);
const seed = Number(seedS || 1);
const { Game } = J;
const g = new Game({ bot: true, aiVsAi: true, startingPlayer: seed % 2, seed, fixedOpening: false, deckTypes: ['custom', 'custom'] });
g.running = false; g.ended = false; g.turn = 1; g.now = 0;
for (const [o, deck] of [[0, mineS.split(',')], [1, theirsS.split(',')]]) { const p = g.p[o]; p.deck = deck.map(k => g.card(o, k)); p.hand = []; p.grave = []; p.board.fill(null); p.hp = p.maxHp = 30; p.nextDraw = 10; }
g.relics = []; g.campaignId = null;
g.running = true; g.interactiveOrdering = true; g.interactiveTriggers = true; g.autoRoundPause = false;
for (let i = 0; i < 6; i++) { g.draw(0); g.draw(1); }
console.log('hand0', g.p[0].hand.map(u => u.key).join(','), '| deck0', g.p[0].deck.length);
for (let t = 0; t < 6400 && !g.ended; t++) g.tick(.05);
console.log('end', g.now.toFixed(1), 'turn', g.turn, 'hp', g.p.map(p => p.hp));
for (const h of g.history.slice(0, 60)) console.log(h.time, h.text);
