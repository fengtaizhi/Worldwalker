const assert=require('node:assert/strict'),path=require('node:path');
for(const folder of ['time-pact-realtime','time-pact-turnbased']){
 const {Game,config}=require(path.resolve(__dirname,folder,'dist/engine.js'));
 assert.equal(config({aiVsAi:true,bot:false}).bot,true);
 const g=new Game({aiVsAi:true,bot:false,matchSeconds:60,startHealth:100,seed:7});g.running=true;g.tick(5);assert(g.metrics.played[0]>0);if(folder.includes('turnbased'))assert.equal(g.metrics.played[1],0);else assert(g.metrics.played[1]>0);
 g.running=false;const snapshot=JSON.stringify(g.export());g.tick(10);assert.equal(JSON.stringify(g.export()),snapshot);g.running=true;g.tick(60);assert(g.ended);assert(g.metrics.played[1]>0);
 const a=new Game({aiVsAi:true,matchSeconds:30,seed:3}),b=new Game({aiVsAi:true,matchSeconds:30,seed:3});a.running=b.running=true;a.tick(30);for(let i=0;i<600;i++)b.tick(.05);assert.deepEqual(a.export(),b.export());
 for(let seed=1;seed<=8;seed++){const x=new Game({aiVsAi:true,seed,matchSeconds:30,turnSeconds:5,deployScale:.5});x.running=true;x.tick(30);assert(x.ended);const cards=[...x.p.flatMap(p=>[...p.hand,...p.deck,...p.grave,...p.board.filter(Boolean)]),...x.exiled];assert.equal(new Set(cards.map(u=>u.id)).size,cards.length)}
 console.log('PASS '+folder+': dual scheduling, turn restriction, pause, complete match, deterministic seed and 8 autonomous matches');
}
