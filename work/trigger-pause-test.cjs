const assert=require('node:assert/strict');
const {Game}=require('./time-pact-turnbased/dist/engine.js');
function game(){const g=new Game({bot:false});g.running=true;g.interactiveOrdering=true;g.interactiveTriggers=true;return g;}
function grave(g,key){const u=g.p[0].hand.find(u=>u.key===key)||g.p[0].deck.find(u=>u.key===key);g.sendGrave(u);return u;}
{
 const g=game();grave(g,'sacrifice');grave(g,'rebirth');g.tick(1);assert(g.triggerRequest);assert.equal(g.now,0);assert.equal(g.running,false);g.tick(10);assert.equal(g.now,0);
 const c=g.choices.find(c=>c.code==='sacrifice2'),value=g.choiceOptions(c)[0].value;assert(g.confirmTriggers(0,[{id:c.id,value}]));assert.equal(g.choices.length,0);assert(g.effects.some(e=>e.code==='sacrifice2'));assert(!g.effects.some(e=>e.code==='rebirth2'));assert.equal(g.exiled.length,1);
 console.log('PASS multi-trigger freeze, selection, skip and payment');
}
{
 const g=game();grave(g,'sacrifice');grave(g,'sacrifice');g.tick(.1);const before=JSON.stringify(g.export());assert.equal(g.confirmTriggers(0,g.choices.map(c=>({id:c.id,value:g.choiceOptions(c)[0].value}))),false);assert.equal(JSON.stringify(g.export()),before);assert.equal(g.exiled.length,0);assert(g.confirmTriggers(0,[]));assert.equal(g.choices.length,0);
 console.log('PASS same-name conflict rolls back all costs; skip all resumes');
}
{
 const g=game();const f=g.p[0].hand.find(u=>u.key==='furnace');g.play(0,f.id);grave(g,'imp');g.tick(.1);assert(g.triggerRequest);const c=g.choices[0];assert(g.confirmTriggers(0,[{id:c.id,value:1}]));assert(g.orderRequest);assert.equal(g.running,false);assert.equal(g.effects.length,2);assert(g.confirmEffectOrder(0,[...g.orderRequest.ids].reverse()));assert.equal(g.now,0);
 console.log('PASS optional plus mandatory effects enter shared order window');
}
{
 const g=game();g.play(0,g.p[0].hand.find(u=>u.key==='imp').id);g.tick(.1);assert(g.orderRequest);assert(!g.triggerRequest);assert.equal(g.now,0);g.confirmEffectOrder(0,g.orderRequest.ids);g.tick(1);assert(g.p[0].hand.some(u=>u.key==='ember'));
 console.log('PASS single mandatory trigger pauses once and then resolves');
}
{
 const g=game();g.interactiveOrdering=false;const imp=g.p[0].hand.find(u=>u.key==='imp');g.play(0,imp.id);g.effects=[];imp.readyAt=.05;g.tick(.1);assert(g.triggerRequest);assert.equal(g.now,.05);assert.equal(imp.state,'ready');
 console.log('PASS deployment trigger pauses in the same step');
}
{
 const g=game();g.c.aiVsAi=true;g.c.bot=true;grave(g,'sacrifice');g.tick(.1);assert(!g.triggerRequest);assert(!g.orderRequest);assert(g.now>0);
 console.log('PASS AI spectator never waits for player confirmation');
}
