const assert=require('node:assert/strict');
for(const mode of ['turnbased','current-realtime']){
 const {Game}=require('./time-pact-'+mode+'/dist/engine.js');
 for(const seed of [42,126,501]){
 const g=new Game({aiVsAi:true,bot:true,deckTypes:['time','beat'],seed,matchSeconds:180});g.running=true;g.autoRoundPause=true;g.interactiveTriggers=true;g.interactiveOrdering=true;
 for(let i=0;i<4000&&!g.ended;i++){g.tick(.05);const cards=g.p.flatMap(p=>[...p.hand,...p.deck,...p.grave,...p.board.filter(Boolean)]).concat(g.exiled);assert.equal(new Set(cards.map(c=>c.id)).size,cards.length);for(const p of g.p)assert(p.board.filter(c=>c?.key==='command').length<=1);}
 assert(g.ended);assert(!g.roundPausePending);
 }
 console.log('PASS '+mode+': 3 full AI matches, zones unique, center unique, no automatic spectator pause');
}
