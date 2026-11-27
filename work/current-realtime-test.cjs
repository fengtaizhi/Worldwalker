const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {Game}=require('./time-pact-current-realtime/dist/engine.js');
const game=()=>{const g=new Game({bot:false,turnSeconds:20});g.running=true;return g;};
const g=game();for(const o of [0,1])assert(g.play(o,g.p[o].hand.find(u=>u.key==='sacrifice').id));g.tick(6);
for(const o of [0,1]){const u=g.p[o].board.find(Boolean);assert.equal(u.state,'ready');assert(u.charges>0);assert(g.attack(o,u.id,{owner:1-o,id:g.p[1-o].board.find(Boolean).id}));assert(g.p[o].deck.length<24);}
assert.equal(g.turn,1);assert.equal(g.requestEndTurn(0),false);
const e=game();for(const o of [0,1])assert(e.play(o,e.p[o].hand.find(u=>u.key==='hell').id));e.turnEndsAt=.1;e.tick(.15);assert.equal(e.exiled.length,2);assert.equal(e.turn,2);
const a=game();const ids=[];for(const o of [1,0]){const u=a.p[o].hand.find(u=>u.key==='ember')||a.p[o].deck.find(u=>u.key==='ember');ids.push(a.activate(u,'ember2').owner);}a.tick(1);assert.equal(a.p[0].hp,29);assert.equal(a.p[1].hp,29);assert.equal(a.history.filter(x=>x.text.startsWith('结算')).length,2);
const pause=game();pause.running=false;pause.tick(10);assert.equal(pause.now,0);
console.log('PASS simultaneous deployment, draw, recharge, first-round attacks, boundary exile and pause');
// Use the existing lightweight DOM scaffold, with fresh realtime sources.
let harness=fs.readFileSync('work/time-pact-turnbased/ui-smoke.cjs','utf8').split("vm.runInContext('var originalDemoGame=game',context);")[0];
harness=harness.replaceAll("'dist/","'work/time-pact-current-realtime/dist/");
harness+=`elements.get('pause').onclick();elements.get('planResume').onclick();
vm.runInContext("game.c.bot=false;side=1;const h=game.p[1].hand.find(u=>u.key==='sacrifice');select({dataset:{hand:String(h.id),key:h.key}});action({dataset:{owner:'1',slot:'0'}});render();",context);
assert(vm.runInContext("game.p[1].board.some(u=>u?.key==='sacrifice')",context));
assert.equal(vm.runInContext('game.interactiveTriggers',context),false);
elements.get('autoPauseEffects').checked=true;vm.runInContext('render()',context);assert.equal(vm.runInContext('game.interactiveTriggers',context),true);
console.log('PASS realtime UI non-priority-side deployment and optional trigger pause');`;
// Fake DOM does not initialize native checkbox.checked; reproduce its browser default.
harness=harness.replace("vm.runInContext(fs.readFileSync('work/time-pact-current-realtime/dist/app.js','utf8'),context);","elements.get('autoPauseEffects').checked=false;vm.runInContext(fs.readFileSync('work/time-pact-current-realtime/dist/app.js','utf8'),context);");
vm.runInNewContext(harness,{require,console,URL,Blob});
const html=fs.readFileSync('outputs/行走异度-即时对比版.html','utf8');for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
