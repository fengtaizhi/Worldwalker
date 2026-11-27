const assert=require('node:assert/strict'),{Game}=require('./time-pact-simple-turnbased/dist/engine'),UX=require('./time-pact-simple-turnbased/dist/card-ux');
const g=new Game({bot:false});g.running=true;g.p[0].hand=[];g.p[0].board.fill(null);g.p[1].board.fill(null);
function field(owner,key,state='ready'){const u=g.card(owner,key),d=g.c.cards[key];Object.assign(u,{state,atk:d.atk,hp:d.hp,maxHp:d.hp,readyAt:g.now+d.deploy,charges:1});g.p[owner].board[g.p[owner].board.indexOf(null)]=u;return u;}
const relief=field(0,'relief','resolving'),v=field(0,'vanguard'),b=field(0,'bulwark');g.p[0].hand.push(g.card(0,'medic'),g.card(0,'veteran'));
const c={id:999,sourceId:relief.id,owner:0,key:'relief',code:'relief1',turn:g.turn,until:100,data:{}};
const options=g.choiceOptions(c);assert.equal(options.length,4);
const fields=UX.stages(c.code,options);assert.equal(fields.length,2);
assert.equal(UX.resolve(options,fields,[String(v.id)]),null,'no partial activation');
const hand=g.p[0].hand[1],pick=UX.resolve(options,fields,[String(v.id),String(hand.id)]);assert(pick);assert.equal(pick.targetId,v.id);assert.equal(pick.handId,hand.id);
assert.equal(new Set(UX.candidates(options,fields,[String(v.id)],1).map(o=>o.targetId)).size,1);
assert.deepEqual(UX.normalize(options.filter(o=>o.targetId!==v.id),fields,[String(v.id),String(hand.id)]),[],'invalid first stage clears following stages');
const pairs=[{value:1,targetId:1},{value:2,targetId:2},{value:1000002,targetId:1,secondId:2}];
const both=UX.symmetric(pairs),pf=UX.stages('arbiter1',both);assert.equal(UX.resolve(both,pf,['2','1']).value,1000002);assert.equal(UX.resolve(both,pf,['2','none']).value,2);assert.equal(UX.resolve(both,pf,['2','2']),null);
const combinations=[{value:10,costId:1,deckId:5},{value:11,costId:1,deckId:6},{value:12,costId:2,deckId:6}];
const cf=UX.stages('search',combinations);assert.equal(UX.resolve(combinations,cf,['2','5']),null);assert.equal(UX.resolve(combinations,cf,['1','6']).value,11);
// Live tuning preserves buffs, damage taken, and elapsed deployment.
v.atk+=3;v.hp-=1;v.state='deploying';v.readyAt=7;g.now=2;const before={...g.c.cards.vanguard};UX.applyStats(g,{vanguard:{deploy:before.deploy+4,atk:before.atk+2,hp:before.hp+3}});
assert.equal(v.readyAt,11);assert.equal(v.atk,before.atk+5);assert.equal(v.hp,before.hp+2);assert.equal(v.maxHp,before.hp+3);assert.equal(new Game().c.cards.vanguard.deploy,before.deploy);
UX.applyStats(g,{vanguard:{deploy:.1,atk:0,hp:1}});assert(v.readyAt>=g.now);assert(v.hp>=1);
// Recall accepts a chosen cost instead of always consuming the first inscription.
const r=new Game({bot:false});r.running=true;r.p[0].hand=[];r.p[0].grave=[];
const recall=r.card(0,'recall'),first=r.card(0,'ember'),chosen=r.card(0,'echo'),target=r.card(0,'guard');r.p[0].hand.push(recall,first,chosen);target.state='grave';r.p[0].grave.push(target);
assert(r.play(0,recall.id,{zone:'grave',id:target.id,costIds:[chosen.id]},0));assert(r.p[0].hand.includes(first));assert(r.p[0].grave.includes(chosen));
console.log('PASS staged choices: dependent roles, no partial activation, stale reset, optional/symmetric second targets, cost/search separation, live stats, chosen recall costs');
