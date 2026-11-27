const assert=require('node:assert/strict');
for(const folder of ['time-pact-simple-turnbased','time-pact-simple-turnbased-en']){
 const {Game}=require('./'+folder+'/dist/engine.js');
 const fresh=()=>{const g=new Game({bot:true,handLimit:20,deckTypes:['beat','beat'],turnSeconds:60});g.running=true;g.turn=2;g.active=1;g.interactiveTriggers=true;g.interactiveOrdering=true;g.p.forEach(p=>{p.hand=[];p.nextBot=999;});return g;};
 const field=(g,o,key,state='ready')=>{const u=g.card(o,key),d=g.c.cards[key];Object.assign(u,{state,atk:d.atk,hp:d.hp,maxHp:d.hp,charges:1,rechargeAt:999,readyAt:30});g.p[o].board[g.p[o].board.indexOf(null)]=u;return u;};
 for(const state of ['ready','deploying']){
  const g=fresh(),scout=field(g,0,'vanguard',state),shield=field(g,0,'bulwark',state),medic=field(g,0,'medic'),enemy=field(g,1,'breaker','deploying');
  g.activate(enemy,'breaker1');g.tick(1.1);
  assert(g.triggerRequest&&g.triggerRequest.owner===0,'enemy mass bounce must prompt the friendly player');
  const cs=g.choices.filter(c=>g.triggerRequest.ids.includes(c.id));assert(cs.some(c=>c.sourceId===scout.id&&c.code==='vanguard2'));assert(cs.some(c=>c.sourceId===shield.id&&c.code==='bulwark2'));
  assert(!cs.some(c=>c.sourceId===medic.id),'medic has no remaining deployed ally to return');
  const selections=cs.map(c=>({id:c.id,value:g.choiceOptions(c)[0].value}));assert(g.confirmTriggers(0,selections));if(g.orderRequest)assert(g.confirmEffectOrder(0,[...g.orderRequest.ids]));g.tick(1.1);
  assert.equal(g.searchResults.filter(x=>x.owner===0&&x.outcome==='hand').length,2,'both searches must actually resolve on the enemy turn');
 }
 {const g=fresh(),u=field(g,0,'vanguard'),b=field(g,1,'breaker','deploying');g.spend(u,2,'name');g.activate(b,'breaker1');g.tick(1.1);assert(!g.choices.some(c=>c.code==='vanguard2'),'shared once-per-turn limit remains valid');}
 for(const protect of [false,true]){
  const g=fresh();g.interactiveOrdering=false;g.interactiveTriggers=false;
  const u=field(g,1,'imp');if(protect)g.p[0].guardUntilTurn=3;
  g.bot(1);assert.equal(g.events.some(e=>e.source.id===u.id),!protect,'AI attacks open hero unless damage is prevented');
  if(protect){assert.equal(g.p[1].aiGuardWaitTurn,2,'record why attacks are held');const logs=g.history.length;g.bot(1);assert.equal(g.history.length,logs,'do not repeat the same waiting log');g.turn=3;g.active=1;g.bot(1);assert(g.events.some(e=>e.source.id===u.id),'expired protection must not suppress attacks');}
 }
 {const g=fresh();g.interactiveTriggers=false;g.interactiveOrdering=false;g.p[0].guardUntilTurn=3;field(g,0,'imp');const u=field(g,1,'guard');u.atk=3;g.bot(1);assert(g.events.some(e=>e.source.id===u.id&&e.target.id!=='hero'),'hero protection does not prevent attacking monsters');}
 console.log('PASS '+folder+': opposing mass bounce searches, deployment states, once-per-turn, medic targets, AI direct attacks and protection expiry');
}
