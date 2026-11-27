const assert=require('node:assert/strict');
const {Game}=require(process.argv[2]==='realtime'?'./time-pact-current-realtime/dist/engine.js':'./time-pact-turnbased/dist/engine.js');
const fresh=()=>{const g=new Game({bot:false,deckTypes:['beat','beat'],turnSeconds:120,handLimit:15});g.running=true;g.turn=2;return g;};
function unit(g,o,key,state='ready'){const u=g.p[o].hand.find(x=>x.key===key)||g.p[o].deck.find(x=>x.key===key);g.detach(u);Object.assign(u,{state,atk:g.c.cards[key].atk,hp:g.c.cards[key].hp,maxHp:g.c.cards[key].hp,charges:1,readyAt:g.now+20,rechargeAt:g.now+5,war:0});g.p[o].board[g.p[o].board.indexOf(null)]=u;return u;}
function pick(g,code){const c=g.choices.find(c=>c.code===code);assert(c,code);const opts=g.choiceOptions(c);const opt=(code==='bulwark2'?opts.find(x=>g.p[c.owner].deck.some(u=>u.id===x.value&&u.key==='relief')):null)||opts[0];assert(g.choose(c.owner,c.id,opt.value));g.tick(1.1);return opt;}
{
 const g=fresh(),v=unit(g,0,'vanguard'),enemy=unit(g,1,'bulwark');assert(g.useAbility(0,v.id,3,enemy.id));g.tick(1.1);assert(g.p[1].hand.includes(enemy));assert(g.choices.some(c=>c.code==='bulwark2'));pick(g,'bulwark2');assert(g.searchResults.some(r=>r.key==='relief'));
 g.bounce(v);pick(g,'vanguard2');assert(g.searchResults.some(r=>g.c.cards[r.key].kind==='unit'));
}
{
 const g=fresh(),m=unit(g,0,'medic'),v=unit(g,0,'vanguard');g.p[0].hp=20;g.bounce(m);pick(g,'medic2');assert.equal(g.p[0].hp,23);assert(g.p[0].hand.includes(v));assert(g.choices.some(c=>c.code==='vanguard2'));
}
{
 const g=fresh(),v=unit(g,0,'veteran'),t=unit(g,0,'vanguard');g.warChange(v,3);const old=t.atk;assert(g.useAbility(0,v.id,2,t.id));assert.equal(v.war,0);g.tick(1.1);assert.equal(t.atk,old+3);assert(!g.useAbility(0,v.id,2,t.id));
 g.warChange(v,3);g.battleDamage(v,99,t);g.clean();pick(g,'veteran3');assert.equal(v.hp,1);assert.equal(v.war,1);
 g.warChange(v,1);g.battleDamage(v,99,t);g.clean();pick(g,'veteran3');assert.equal(v.hp,1);assert.equal(v.war,0);
}
{
 const g=fresh(),a=unit(g,0,'vanguard'),b=unit(g,1,'vanguard');const shield=g.p[1].hand.find(x=>x.key==='bulwark');assert(g.attack(0,a.id,{owner:1,id:b.id}));assert(g.handAbility(1,shield.id));g.tick(1.1);assert.equal(g.attackLockTurn,2);assert.equal(g.events.length,1);assert(!g.attack(1,b.id,{owner:0,id:a.id}));g.tick(.5);assert.equal(g.combatHits.length,1);g.endTurn();assert.notEqual(g.attackLockTurn,g.turn);
}
for(const c of Object.values(fresh().c.cards))assert(!c.name.includes('·'));
{
 const g=fresh();g.c.handLimit=6;const own=unit(g,0,'vanguard'),enemy=unit(g,1,'medic');
 while(g.p[1].hand.length<g.c.handLimit)g.p[1].hand.push(g.p[1].deck.shift());
 // Decline legal responses before checking the mandatory bounce resolution.
 const b=g.p[0].hand.find(x=>x.key==='breaker');g.shieldPromptTurn=g.turn;g.interactiveOrdering=true;g.interactiveTriggers=true;
 assert(g.play(0,b.id));g.tick(.05);if(g.triggerRequest)g.confirmTriggers(g.triggerRequest.owner,[]);assert(g.orderRequest,'mandatory entry effect should be visible');
 assert(g.effects.some(e=>e.code==='breaker1'));g.confirmEffectOrder(0,[...g.orderRequest.ids]);
 for(let i=0;i<30&&(g.triggerRequest||g.orderRequest);i++){if(g.triggerRequest)g.confirmTriggers(g.triggerRequest.owner,[]);else g.confirmEffectOrder(g.orderRequest.owner,[...g.orderRequest.ids]);}g.interactiveOrdering=false;g.interactiveTriggers=false;g.running=true;g.tick(1.1);
 assert(g.p[1].hand.some(u=>u.id===enemy.id),'full hand must not prevent forced bounce');assert(g.p[0].hand.some(u=>u.id===own.id));assert(g.sourceOnField(b.id));assert(g.p[1].hand.length>g.c.handLimit);assert(!g.draw(1));
 console.log('PASS breaker mandatory entry confirmation and full-hand forced return, no lost cards');
}
{
 const g=fresh(),own=unit(g,0,'vanguard'),enemy=unit(g,1,'medic');const spell=g.p[1].hand.find(x=>x.key==='relief');g.active=1;assert(g.play(1,spell.id));g.active=0;const b=g.p[0].hand.find(x=>x.key==='breaker');assert(g.play(0,b.id));g.tick(1.1);assert(g.sourceOnField(b.id));assert(g.p[0].hand.includes(own));assert(g.p[1].hand.includes(enemy));assert(g.p[1].hand.includes(spell));assert.equal(b.readyAt,25);
 g.resolve(b);const target=unit(g,1,'bulwark');assert(g.useAbility(0,b.id,2,target.id));g.tick(1.1);assert(g.p[1].grave.includes(target));
 const source=g.p[1].hand[0];const e=g.activate(source,'ember2');assert(g.useAbility(0,b.id,3,e.id));g.tick(1.2);assert.equal(g.p[0].hp,30);assert(b.negationUsed);assert(!g.canAbility(b,3));g.bounce(b);assert(g.play(0,b.id));g.resolve(b);assert.equal(b.negationUsed,false);
 const late=g.activate(source,'ember2');g.tick(.9);assert(g.useAbility(0,b.id,3,late.id));g.tick(1.2);assert.equal(g.p[0].hp,30);
}
{
 const g=fresh(),v=unit(g,0,'vanguard'),enemy=unit(g,1,'bulwark');const r=g.p[0].hand.find(x=>x.key==='relief');g.sendGrave(r);g.battleDamage(v,99,enemy);g.clean();pick(g,'relief2');assert(g.p[0].hand.includes(v));assert(g.play(0,v.id));
}
console.log('PASS revised scout search/bounce, shield search/hand lock, medic chain/heal, veteran transfer/repeated replacement and short display names');
