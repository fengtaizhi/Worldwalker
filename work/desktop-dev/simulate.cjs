const fs=require('fs'),R=require('./relics'),C=require('../adventure/campaign'),{Game}=require('../time-pact-simple-turnbased/dist/engine');
R.install(Game);R.installCampaign(C);
const results=[];
for(const relics of [[],Object.keys(R.DATA)])for(const faction of ['time','beat','spellcontrol'])for(const type of ['battle','elite','boss']){
 const r=C.create(42);const n=r.nodes[0];Object.assign(n,{faction,type,name:'simulation'});C.enter(r,n.id);
 const spec=C.battleSpec(r,{turnSeconds:30,matchSeconds:300,cards:{breaker:{deploy:30}}});const g=R.attach(C.enemies.setup(Game,spec,true),relics);g.running=true;
 for(let step=0;step<6200&&!g.ended;step++)g.tick(.05);
 if(!g.ended||g.p.some(p=>!Number.isFinite(p.hp)))throw Error('Invalid battle / stalled');
 results.push({relics:relics.length,faction,type,time:g.now,hp:g.p.map(p=>p.hp),win:g.p[0].hp>0&&(g.p[1].hp<=0||g.p[0].hp>g.p[1].hp),attacks:g.metrics.attacks});
}
fs.writeFileSync('work/desktop-dev/simulation.json',JSON.stringify(results,null,2));console.log('PASS',results.length,'AI battles completed; exploratory stress test, not a player difficulty estimate.');
