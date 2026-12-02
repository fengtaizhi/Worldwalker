// Probe: can 破阵魔剑士 ② cover an instant spell on my turn / the opponent's turn?
'use strict';
const J = require('../judgecore.cjs');
const g = new J.Game({ bot: false, startingPlayer: 0, seed: 3 });
Object.assign(g, { active: 0, turn: 2, now: 0, turnEndsAt: 30, running: true, interactiveOrdering: false, interactiveTriggers: false });
for (const p of g.p) { p.board.fill(null); p.deck = []; p.hand = []; p.grave = []; }
const b = g.card(0, 'breaker'); Object.assign(b, { state: 'ready', atk: 3, hp: 6, maxHp: 6, charges: 1, rechargeAt: 0 }); g.p[0].board[0] = b;
for (const k of ['gale', 'sinkline']) { const u = g.card(0, k); u.state = 'deck'; g.p[0].deck.push(u); }
const show = label => console.log(label, 'active', g.active, 'canAbility', g.canAbility(b, 2), 'targets', (g.abilityTargets(b, 2) || []).map(x => g.c.cards[x.key].short + '#' + x.id).join(','));
show('my turn:');
g.active = 1; g.turn = 3;
show('enemy turn:');
const ts = g.abilityTargets(b, 2) || [];
console.log('useAbility on enemy turn ->', ts.length ? g.useAbility(0, b.id, 2, ts[0].id) : 'no targets');
let src = g.canAbility.toString(); console.log('outer canAbility:', src.slice(0, 300));
