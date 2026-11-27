'use strict';
const assert=require('node:assert/strict');
const {Session}=require('../rules/bridge.cjs');
const {Game}=require('../rules/engine');
const C=require('../rules/campaign');
const s=new Session();
assert.equal(Object.keys(s.action({op:'hello'}).cards).length,64);
s.action({op:'duel',decks:['weave','time']});
const u=s.game.p[0].hand.find(c=>s.game.c.cards[c.key].kind==='unit');
s.action({op:'inspect',id:u.id});
const deploy=s.snapshot().battle.options.find(a=>a.method==='play');
deploy.args[3]=2;s.action({op:'issue',...deploy});
assert.equal(s.plan.live.p[0].board[2],null,'preview must not mutate live board');
assert.equal(s.game.p[0].board[2].id,u.id);
s.action({op:'poll',dt:.2});assert.equal(s.game.now,0,'planning freezes clock');
s.action({op:'undo'});assert.equal(s.game.p[0].board[2],null);
s.action({op:'issue',...deploy});s.action({op:'pause'});
assert.equal(s.game.p[0].board[2].id,u.id);
s.action({op:'poll',dt:.2});assert.equal(s.game.now,.2);
assert.deepEqual(s.game.attackTargets(0),[],'opening turn has no attacks');
// Both sides lose incomplete deployments when the turn ends, then pause.
const opponent=s.game.card(1,'demon');Object.assign(opponent,{state:'deploying',readyAt:200,hp:5,atk:5});s.game.p[1].board[0]=opponent;
s.game.p[0].board[2].readyAt=200;s.game.running=true;s.game.effects=[];s.game.events=[];s.game.choices=[];
s.game.endTurn();s.sync();assert(s.plan);assert.equal(s.game.p[0].board[2],null);assert.equal(s.game.p[1].board[0],null);
assert(s.game.exiled.some(c=>c.id===u.id));assert(s.game.exiled.some(c=>c.id===opponent.id));
s.action({op:'inspect',id:u.id});assert.equal(s.snapshot().battle.selected.key,u.key);
// Bridge AI simulation must match the unmodified rules exactly.
for(const decks of [['weave','time'],['beat','weave'],['spellcontrol','beat']]){
 const a=new Session();a.action({op:'duel',decks,ai:true,rules:{seed:42}});
 const b=new Game({...a.rules,bot:true,aiVsAi:true});b.running=true;b.interactiveTriggers=true;b.interactiveOrdering=true;b.autoRoundPause=true;
 let steps=0;
 while(!b.ended&&steps++<4000){a.action({op:'poll',dt:.2});b.tick(.2);}
 assert(b.ended);assert.equal(a.game.result,b.result);assert.equal(a.game.now,b.now);assert.deepEqual(a.game.metrics,b.metrics);
 assert.deepEqual(a.game.p.map(p=>p.hp),b.p.map(p=>p.hp));
 console.log('PASS rules parity:',decks.join(' vs '),b.result,b.now);
}
// Interactive decisions and effect ordering are wired to the existing engine.
const interactive=new Session();interactive.action({op:'duel',decks:['time','time'],rules:{fixedOpening:true}});
const imp=interactive.game.p[0].hand.find(c=>c.key==='imp');interactive.action({op:'issue',method:'play',args:[0,imp.id,null,0]});interactive.action({op:'pause'});
for(let i=0;i<160&&!interactive.game.triggerRequest;i++){
 const g=interactive.game;if(g.orderRequest)interactive.action({op:'order',ids:g.orderRequest.ids});else interactive.action({op:'poll',dt:.2});
}
assert(interactive.game.triggerRequest,'arrival should prompt optional deck-to-grave choice');
const request=interactive.snapshot().battle.trigger;assert(request.choices.some(c=>c.code==='imp2'));
interactive.action({op:'triggers',selections:[]});assert.equal(interactive.game.triggerRequest,null);
// Full campaign UI transition, rewards, overflow, rest, shop, and camp.
const campaign=new Session();campaign.action({op:'campaign',seed:42});assert.equal(campaign.mode,'campaign');assert.equal(campaign.run.phase,'map');
campaign.action({op:'enter',id:campaign.run.frontier[0]});assert.equal(campaign.mode,'battle');assert(campaign.game.campaignId);
campaign.action({op:'pause'});campaign.game.p[1].hp=0;campaign.game.finish();campaign.action({op:'settle'});assert.equal(campaign.run.phase,'reward');
campaign.run.settings.deckMax=31;campaign.action({op:'claim',index:0});assert.equal(campaign.run.deck.length,31);assert.equal(campaign.run.collection.length,5);
for(const type of ['rest','shop','camp']){
 const n=campaign.run.nodes.find(n=>n.type===type);assert(n);campaign.run.frontier=[n.id];campaign.run.phase='map';campaign.action({op:'enter',id:n.id});
 if(type==='rest'){campaign.run.hp=1;campaign.action({op:'rest'});assert(campaign.run.hp>1);}
 if(type==='shop'){campaign.run.gold=1000;campaign.action({op:'buy',index:0});campaign.action({op:'leave'});}
 if(type==='camp'){const deck=[...campaign.run.deck],collection=[...campaign.run.collection];[deck[0],collection[0]]=[collection[0],deck[0]];campaign.action({op:'edit',deck,collection});}
 assert.equal(campaign.run.phase,'map');
}
s.action({op:'save_deck',id:'saved:test',name:'Test',counts:{spark:6,pulse:6,knot:6,shell:6,mend:6}});
s.action({op:'duel',decks:['saved:test','weave']});assert.equal(s.game.p[0].deck.length+s.game.p[0].hand.length,30);
console.log('PASS: 64 cards, tactical preview/undo/commit, first-turn restriction, bilateral banishment, turn pause, trigger choice, custom deck, campaign transitions and inventory');
