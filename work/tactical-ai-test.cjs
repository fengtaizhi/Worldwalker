const assert=require('node:assert/strict'),path=require('node:path');
for(const folder of ['time-pact-realtime','time-pact-turnbased']){
 const {Game}=require(path.resolve(__dirname,folder,'dist/engine.js'));let passed=0;
 function make(c={}){const g=new Game({bot:false,startHand:1,handLimit:20,turnSeconds:60,drawInterval:30,responseWindow:.25,...c});g.running=true;g.p[0].hand=[];return g}
 function get(g,key){assert(g.draw(0,key));return g.p[0].hand.find(x=>x.key===key)}
 function play(g,key){const u=get(g,key);assert(g.play(0,u.id));return u}
 function test(f){f();passed++}
 test(()=>{for(const key of ['furnace','amulet']){const g=make(),u=play(g,key),time=u.readyAt;g.bot(0);assert.equal(u.state,'deploying');assert.equal(u.readyAt,time);assert(!g.effects.some(e=>e.code===key+'1'))}});
 test(()=>{const g=make();g.turnEndsAt=1;get(g,'demon');get(g,'sacrifice');g.bot(0);assert.equal(g.metrics.played[0],0)});
 test(()=>{const g=make({turnSeconds:5}),f=play(g,'furnace'),d=play(g,'demon');g.bot(0);assert(g.effects.some(e=>e.code==='furnace1'&&e.data.target.id===d.id));assert(!g.effects.some(e=>e.code==='furnace1'&&e.data.target.id===f.id))});
 test(()=>{const g=make({cards:{demon:{deploy:1}}}),d=play(g,'demon');g.tick(2);g.bot(0);assert.equal(d.state,'ready');assert(!g.effects.some(e=>e.code==='demon1'));assert(g.events.some(e=>e.source.id===d.id))});
 test(()=>{const g=make({cards:{demon:{deploy:1}}}),d=play(g,'demon');g.tick(2);g.p[1].hp=9;g.bot(0);assert.equal(d.state,'grave');assert(g.effects.some(e=>e.code==='demon1'));g.tick(.25);assert.equal(g.result,'我方获胜')});
 test(()=>{const g=make({turnSeconds:10});const s=g.p[0].deck.find(x=>x.key==='rebirth');g.sendGrave(s);g.bot(0);const e=g.effects.find(e=>e.code==='rebirth2');assert(e);assert.equal(e.data.deckKey,'imp')});
 test(()=>{const g=make();const s=g.p[0].deck.find(x=>x.key==='sacrifice');g.sendGrave(s);g.c.handLimit=0;g.bot(0);assert(!g.effects.some(e=>e.code==='sacrifice2'))});
 test(()=>{const g=make();const a=play(g,'sacrifice'),b=play(g,'rebirth');g.tick(6);const target=g.card(1,'imp');Object.assign(target,{state:'ready',atk:1,hp:1,maxHp:1,charges:0});g.p[1].board[0]=target;g.bot(0);assert.equal(g.events.filter(e=>e.target.id===target.id).length,1)});
 test(()=>{const g=make({cards:{demon:{deploy:1}}});const d=play(g,'demon');g.tick(2);if(folder.includes('turnbased')){g.requestEndTurn(0);g.bot(0);assert.equal(g.events.length,0);assert.equal(d.state,'ready')}});
 console.log('PASS '+folder+': '+passed+' tactical policy checks');
}
