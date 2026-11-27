const fs=require('node:fs');const rows=[];
for(const decks of [['time','time'],['beat','time'],['spellcontrol','beat']])for(const mode of ['turnbased','current-realtime']){
 const {Game}=require('./time-pact-'+mode+'/dist/engine.js');const runs=[];
 for(let seed=1;seed<=10;seed++){const g=new Game({seed,deckTypes:decks,aiVsAi:true,bot:true});g.running=true;let limit=10000;while(!g.ended&&limit-->0)g.tick(.05);if(!g.ended)throw Error('match did not finish');runs.push({seed,time:g.now,turn:g.turn,result:g.result,played:g.metrics.played.reduce((a,b)=>a+b),hits:g.metrics.hits.reduce((a,b)=>a+b),exiled:g.exiled.length});}
 const avg=k=>+(runs.reduce((n,r)=>n+r[k],0)/runs.length).toFixed(1);rows.push({decks,mode,seconds:avg('time'),played:avg('played'),hits:avg('hits'),exiled:avg('exiled'),p0wins:runs.filter(r=>r.result.includes('我方获胜')).length,runs});
}
fs.writeFileSync('outputs/即时与回合-AI对比数据.json',JSON.stringify(rows,null,2));console.log(JSON.stringify(rows.map(({runs,...r})=>r),null,2));
