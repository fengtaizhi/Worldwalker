const assert=require('node:assert/strict'),path=require('node:path');
for(const folder of ['time-pact-realtime','time-pact-turnbased']){
 const {Game}=require(path.resolve(__dirname,folder,'dist/engine.js'));
 function make(){const g=new Game({bot:false,aiVsAi:false,startHand:1,handLimit:20,responseWindow:.25,drawInterval:30});g.running=true;return g}
 function trigger(g,source,target){const u=g.p[0].deck.find(x=>x.key===source);g.sendGrave(u);const c=g.choices.find(x=>x.sourceId===u.id);const t=g.p[0].deck.find(x=>x.key===target);assert(g.choose(0,c.id,t.id));return t;}
 for(const [source,target]of[['sacrifice','hell'],['rebirth','demon']]){const g=make(),t=trigger(g,source,target);g.tick(.25);assert(g.p[0].hand.some(x=>x.id===t.id));assert.equal(g.searchResults[0].outcome,'hand');assert.equal(g.searchResults[0].key,target)}
 {const g=make(),t=trigger(g,'sacrifice','hell');g.draw(0,'hell');g.tick(.25);assert.equal(g.searchResults[0].outcome,'hand');assert.notEqual(g.searchResults[0].id,t.id);assert.equal(g.p[0].hand.filter(x=>x.key==='hell').length,2)}
 {const g=make();trigger(g,'rebirth','demon');g.p[0].deck=g.p[0].deck.filter(x=>x.key!=='demon');g.tick(.25);assert.equal(g.searchResults[0].outcome,'missing');assert(g.history.some(x=>x.text.includes('检索失败')))}
 {const g=make();trigger(g,'sacrifice','hell');g.c.handLimit=g.p[0].hand.length;g.tick(.25);assert.equal(g.searchResults[0].outcome,'overflow');assert(g.p[0].grave.some(x=>x.key==='hell'))}
 {const g=make();g.search(0,'ember');g.search(0,'echo');assert.deepEqual(g.searchResults.map(x=>x.outcome),['hand','hand']);assert.equal(g.export().searchResults.length,2)}
 console.log('PASS '+folder+': monster/spell searches, drawn-target fallback, missing/overflow feedback and exported history');
}
