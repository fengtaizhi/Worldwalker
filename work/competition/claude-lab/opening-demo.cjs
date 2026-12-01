// Runs the battle page's fixed opening demo ("种子42 · 53伤害演示") in Node and prints its route and damage.
//   node opening-demo.cjs [work/desktop-dev/pages/zh.html]
'use strict';
const fs = require('node:fs'), vm = require('node:vm');
const html = fs.readFileSync(process.argv[2] || 'work/desktop-dev/pages/zh.html', 'utf8');
const engine = [...html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('const CARDS=') && s.includes('class OpeningDemo'));
const c = { module: { exports: {} } };
vm.runInNewContext(engine, c);
const { OpeningDemo } = c.module.exports;
const ACTIONS = JSON.parse(engine.match(/OPENING_DEMO_ACTIONS=(\[[\s\S]*?\]);/)[1]);
const d = new OpeningDemo();
const g = d.game;
const startHand = g.p[0].hand.map(u => g.c.cards[u.key].short);
for (let i = 0; i < 2000 && !d.done; i++) d.advance(0.05);
const C = g.c.cards;
console.log('start hand:', startHand.join('、'));
console.log('actions', ACTIONS.length, '| result:', d.error || 'done', '| damage', d.damage, '| ended at', g.now.toFixed(2) + 's', '| enemy hp', g.p[1].hp, '| turn', g.turn);
for (const t of d.trace) console.log(t.label);
const hist = (g.history || []).map(h => h.text).filter(t => /伤害|烧|生命/.test(t));
console.log('--- damage-related log lines:', hist.length);
for (const t of hist.slice(0, 40)) console.log(t);
