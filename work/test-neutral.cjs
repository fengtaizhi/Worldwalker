const assert=require('node:assert/strict');
for(const folder of ['time-pact-simple-turnbased','time-pact-simple-turnbased-en']){
 const {Game,CARDS}=require('./'+folder+'/dist/engine.js');
 const fresh=()=>{const g=new Game({bot:false,handLimit:20,turnSeconds:20});g.running=true;g.p.forEach(p=>{p.hand=[];p.deck=[];p.nextBot=999;p.nextDraw=999;});return g;};
 const field=(g,o,key,state='deploying')=>{const u=g.card(o,key),d=g.c.cards[key];Object.assign(u,{state,atk:d.atk,hp:d.hp,maxHp:d.hp,charges:1,rechargeAt:999,readyAt:g.now+d.deploy});g.p[o].board[g.p[o].board.indexOf(null)]=u;return u;};
 const hand=(g,key,o=0)=>{const u=g.card(o,key);g.p[o].hand.push(u);return u;};
 const flush=g=>{g.now+=g.c.responseWindow+.01;g.drain();};
 const choose=(g,code,value)=>{const c=g.choices.find(c=>c.code===code);assert(c,'choice '+code);assert(g.choose(c.owner,c.id,value??g.choiceOptions(c)[0]?.value),'choose '+code);flush(g);};
 assert.equal(Object.keys(CARDS).length,64);
 {const g=fresh(),t=field(g,0,'demon'),u=hand(g,'traveler');assert(g.play(0,u.id));choose(g,'traveler1',t.id);assert.equal(t.readyAt,37);assert.equal(u.readyAt,9);assert(!g.isEmberCard(u));}
 {const g=fresh(),u=field(g,0,'traveler');g.endTurn();assert(g.exiled.some(x=>x.id===u.id));choose(g,'traveler2');assert(g.p[0].hand.some(x=>x.id===u.id));assert.equal(g.p[0].hand[0].noDeployTurn,g.turn);}
 {const g=fresh();g.turn=2;g.active=1;const u=field(g,0,'understudy'),v=field(g,0,'traveler','ready'),a=field(g,1,'traveler','ready');assert(g.attack(1,a.id,g.ref(0,v)));choose(g,'understudy1');assert.equal(g.events[0].target.id,u.id);assert.equal(u.readyAt,6);g.now=2;g.drain();assert.equal(u.hp,3);assert.equal(a.hp,2);u.hp=2;g.resolve(u);flush(g);assert.equal(u.atk,4);}
 {const g=fresh(),u=hand(g,'courier'),cargo=hand(g,'demon');g.p[0].deck.push(g.card(0,'traveler'));assert(g.play(0,u.id));choose(g,'courier1',cargo.id);assert.equal(u.courierCargo[0].id,cargo.id);assert(!g.locate(cargo.id));g.resolve(u);flush(g);assert(g.p[0].hand.includes(cargo));assert.equal(g.p[0].hand.length,2);assert.equal(u.courierCargo.length,0);}
 for(const exit of ['sendGrave','banish','bounce']){const g=fresh(),u=field(g,0,'courier'),cargo=hand(g,'demon');g.neutralOffer(u,'courier1');choose(g,'courier1',cargo.id);g[exit](u);assert(g.p[0].grave.includes(cargo),exit+' sends tucked card to grave');assert.equal(g.graveCount[0],exit==='sendGrave'?2:1);}
 {const g=fresh(),u=field(g,0,'tomorrow');g.resolve(u);choose(g,'tomorrow1');assert.equal(g.turnEndsAt,25);assert.equal(g.p[0].futureTurnDebt,5);g.endTurn();assert.equal(g.turnEndsAt-g.now,20);g.endTurn();assert(Math.abs(g.turnEndsAt-g.now-15)<1e-8);assert.equal(g.p[0].futureTurnDebt,0);}
 {const g=fresh(),u=field(g,0,'contract');g.p[0].deck.push(g.card(0,'traveler'),g.card(0,'understudy'));g.resolve(u);flush(g);assert.equal(g.p[0].hand.length,2);const c=g.choices.find(c=>c.code==='contract3');assert(c?.data.required);assert.equal(c.until,Number.MAX_SAFE_INTEGER);const id=g.p[0].hand[1].id;g.interactiveTriggers=true;g.prepareTriggerChoice();assert(!g.confirmTriggers(0,[]));assert(g.confirmTriggers(0,[{id:c.id,value:id}]));assert.equal(g.p[0].deck.at(-1).id,id);assert(g.p[0].grave.some(x=>x.id===u.id));}
 {const g=fresh(),u=field(g,0,'contract');g.p[0].deck.push(g.card(0,'traveler'));g.endTurn();choose(g,'contract2');assert.equal(g.p[0].hand.length,1);choose(g,'contract3');assert.equal(g.p[0].hand.length,0);assert(g.exiled.some(x=>x.id===u.id));}
 {const g=fresh(),t=field(g,0,'traveler'),u=hand(g,'evacuate');assert(g.play(0,u.id));choose(g,'evacuate1',t.id);assert(g.p[0].hand.includes(t));assert(!g.play(0,t.id));g.resolve(u);flush(g);assert.equal(t.nextDeployDiscount,2);g.endTurn();g.endTurn();assert(g.play(0,t.id));assert(Math.abs(g.remaining(t)-4)<1e-8);assert(!t.nextDeployDiscount);}
 for(const owner of [0,1]){const g=fresh(),t=field(g,owner,'demon'),u=field(g,0,'offbeat');g.resolve(u);choose(g,'offbeat1',t.id);assert.equal(g.remaining(t),3);assert(g.p[0].grave.some(x=>x.id===u.id));}
 {const g=fresh(),u=field(g,0,'monument'),t=field(g,0,'demon');g.banish(t);choose(g,'monument1');assert.equal(u.readyAt,7);g.p[0].hp=20;g.resolve(u);choose(g,'monument2',t.id);assert.equal(g.p[0].hp,25);assert.equal(g.p[0].deck.at(-1).id,t.id);assert(!g.exiled.some(x=>x.id===t.id));}
 {const g=fresh(),u=field(g,0,'monument');field(g,0,'traveler');g.endTurn();assert(g.exiled.some(x=>x.id===u.id));assert(!g.choices.some(c=>c.code==='monument1'));}
 {const g=fresh(),u=field(g,0,'contract');g.p[0].deck.push(g.card(0,'traveler'),g.card(0,'understudy'));g.resolve(u);flush(g);g.endTurn();assert.equal(g.p[0].hand.length,1,'turn boundary must complete mandatory bottom-deck selection');assert.equal(g.p[0].deck.length,1);}
 {const g=new Game({bot:true,aiVsAi:true,matchSeconds:180,deckCounts:Object.fromEntries(Object.keys(CARDS).map(k=>[k,CARDS[k].faction==='neutral'?3:1]))});g.running=true;for(let i=0;i<4000&&!g.ended;i++)g.tick(.05);assert(g.ended,'mixed AI match finishes');}
 console.log('PASS '+folder+': eight neutral cards, mandatory selection, timing, zone movement, combat, discount, and mixed AI match');
}


