const fs=require('node:fs');const rec=JSON.parse(fs.readFileSync('C:/Users/30639/Downloads/时契-实验记录.json','utf8').replace(/^\uFEFF/,''));
for(const [name,file] of [['old','./ai-before/realtime-engine.js'],['new','./time-pact-realtime/dist/engine.js']]){
 const {Game}=require(file);const g=new Game(rec.config);let selfCore=0;const use=g.useAbility.bind(g);g.useAbility=function(o,id,n,target){const u=this.sourceOnField(id);const key=u?.key;const ok=use(o,id,n,target);if(ok&&['furnace','amulet'].includes(key)&&id===target)selfCore++;return ok};const emptyAt=[null,null];g.running=true;while(!g.ended){g.tick(.05);for(let i=0;i<2;i++)if(!g.p[i].deck.length&&emptyAt[i]===null)emptyAt[i]=g.now;}
 console.log(JSON.stringify({name,time:g.now,result:g.result,selfCore,played:g.metrics.played,deck:g.p.map(p=>p.deck.length),emptyAt,drawInterval:g.c.drawInterval}));
}
