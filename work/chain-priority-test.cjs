const assert=require('node:assert/strict');
for(const mode of ['turnbased','current-realtime']){
const {Game}=require('./time-pact-'+mode+'/dist/engine.js');
function fresh(){const g=new Game({bot:false,deckTypes:['beat','beat'],turnSeconds:60,handLimit:20});g.running=true;g.turn=2;g.interactiveTriggers=true;g.interactiveOrdering=true;return g;}
function settle(g){for(let i=0;i<50&&(g.triggerRequest||g.orderRequest||g.chainWindow);i++){if(g.triggerRequest)assert(g.confirmTriggers(g.triggerRequest.owner,[]));else if(g.orderRequest)assert(g.confirmEffectOrder(g.orderRequest.owner,[...g.orderRequest.ids]));else g.prepareEffectOrder();}assert(!g.chainWindow);}
{
 const g=fresh();assert(!g.prepareEffectOrder(),'idle shield must not prompt');const scout=g.p[0].hand.find(x=>x.key==='vanguard');assert(g.play(0,scout.id));g.prepareEffectOrder();assert.equal(g.triggerRequest.owner,0);const c=g.choices.find(c=>c.code==='vanguard1');assert(g.confirmTriggers(0,[{id:c.id,value:g.choiceOptions(c)[0].value}]));assert(g.orderRequest);assert.equal(g.orderRequest.owner,0);assert(!g.triggerRequest,'opponent waits until priority owner orders');assert(g.confirmEffectOrder(0,g.orderRequest.ids));assert.equal(g.triggerRequest.owner,1);const shield=g.choices.find(c=>c.code==='bulwark1');assert(shield?.freeResponse);assert(g.confirmTriggers(1,[{id:shield.id,value:g.choiceOptions(shield)[0].value}]));assert.equal(g.orderRequest.owner,1);assert(g.confirmEffectOrder(1,g.orderRequest.ids));settle(g);const seq=g.effects.filter(e=>['vanguard1','bulwark1'].includes(e.code)).sort((a,b)=>a.chainRank-b.chainRank);assert.deepEqual(seq.map(e=>e.code),['bulwark1','vanguard1']);g.tick(1.1);assert.equal(g.attackLockTurn,2);const logs=g.history.filter(x=>x.text.startsWith('结算')).map(x=>x.text);assert(logs[0].includes('持盾卫士'));assert(g.searchResults.some(x=>x.key==='relief'));assert(!g.triggerRequest&&!g.orderRequest);
}
{
 const g=fresh();const a=g.card(0,'guard'),b=g.card(1,'guard');g.activate(a,'guard2');g.activate(a,'guard2');g.activate(b,'guard2');g.prepareEffectOrder();assert.equal(g.orderRequest.owner,0);assert(g.confirmEffectOrder(0,[...g.orderRequest.ids].reverse()));assert.equal(g.triggerRequest.owner,1);assert(g.confirmTriggers(1,[]));assert.equal(g.orderRequest.owner,1);assert(g.confirmEffectOrder(1,g.orderRequest.ids));settle(g);assert.equal(g.effects.filter(e=>e.owner===1)[0].chainRank,0);g.tick(1.1);assert(!g.prepareEffectOrder(),'declining response does not repeat');
}
{
 const g=fresh();g.activate(g.card(0,'guard'),'guard2');g.prepareEffectOrder();assert(g.confirmEffectOrder(0,g.orderRequest.ids));const shield=g.choices.find(c=>c.code==='bulwark1');const hand=g.p[1].hand.length;assert(!g.confirmTriggers(1,[{id:shield.id,value:-1}]));assert.equal(g.p[1].hand.length,hand);assert(g.triggerRequest);assert(g.confirmTriggers(1,[]));settle(g);g.tick(1.1);assert(!g.triggerRequest);g.activate(g.card(0,'guard'),'guard2');g.prepareEffectOrder();assert(g.confirmEffectOrder(0,g.orderRequest.ids));assert(g.triggerRequest&&g.choices.some(c=>c.code==='bulwark1'),'new activation offers shield again');
}
{
 const g=fresh();g.active=1;g.activate(g.card(0,'guard'),'guard2');g.activate(g.card(1,'guard'),'guard2');g.prepareEffectOrder();assert.equal(g.orderRequest.owner,1);assert(g.confirmEffectOrder(1,g.orderRequest.ids));assert.equal(g.triggerRequest.owner,0);settle(g);
}
{
 const g=fresh();g.c.bot=true;const u=g.p[0].hand.find(x=>x.key==='vanguard');g.play(0,u.id);g.prepareEffectOrder();const c=g.choices.find(c=>c.code==='vanguard1');g.confirmTriggers(0,[{id:c.id,value:g.choiceOptions(c)[0].value}]);settle(g);assert(!g.triggerRequest,'AI response handled without showing its hand to player');
}
{
 const g=fresh();const h=g.card(0,'hell');g.p[0].hand.push(h);g.play(0,h.id);h.readyAt=8;g.activate(g.card(0,'guard'),'guard2');g.prepareEffectOrder();assert(g.confirmEffectOrder(0,g.orderRequest.ids));const shield=g.choices.find(c=>c.code==='bulwark1');g.confirmTriggers(1,[{id:shield.id,value:shield.sourceId}]);g.confirmEffectOrder(1,g.orderRequest.ids);assert.equal(g.triggerRequest.owner,0,'opponent addition returns response priority');const response=g.choices.find(c=>c.code==='hell3');assert(response);assert(g.confirmTriggers(0,[{id:response.id,value:0}]));settle(g);g.tick(1.1);assert.equal(g.sourceOnField(h.id).readyAt,13);
}
{
 const g=fresh();const r=g.card(0,'reignite');r.state='grave';g.p[0].grave.push(r);for(const key of ['ember','echo','hell','amulet']){const c=g.card(0,key);g.p[0].hand.push(c);g.banish(c);}g.activate(g.card(0,'guard'),'guard2');g.prepareEffectOrder();const choice=g.choices.find(c=>c.code==='reignite2');assert(choice?.multiSelect===5);const ids=g.choiceOptions(choice).map(x=>x.value);assert(!g.confirmTriggers(0,[{id:choice.id,value:ids.slice(0,4)}]));assert(g.confirmTriggers(0,[{id:choice.id,value:ids}]));settle(g);g.tick(1.1);assert(!g.exiled.some(c=>ids.includes(c.id)));
}
console.log('PASS '+mode+': scout → shield chain, priority selection/order, global reverse resolution, passing, renewed response, multi-card cost, atomic failure and AI');
}
